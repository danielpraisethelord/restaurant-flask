from app.repositories.orden_repository import OrdenRepository
from app.repositories.producto_repository import ProductoRepository
from app.repositories.cierre_caja_repository import CierreCajaRepository
from app.repositories.cliente_repository import ClienteRepository
from app.database import get_redis, db
from flask import session

from datetime import datetime
import json
import uuid


class OrdenService:
    def __init__(self):
        self.repo = OrdenRepository()
        self.producto_repo = ProductoRepository()
        self.cierre_repo = CierreCajaRepository()
        self.cliente_repo = ClienteRepository()

    def crear_orden(self, productos, cliente_id=None):
        codigo = session.get("empleado_codigo")
        if not codigo:
            return {"success": False, "message": "Sesión no válida"}, 401
        if not productos:
            return {"success": False, "message": "No hay productos en la orden"}, 400
        redis = get_redis()
        if not redis:
            return {"success": False, "message": "Redis no disponible"}, 500

        # Obtener session_id de caja actual
        caja_session_id = session.get("caja_session_id") or redis.get(
            f"caja_session:{codigo}"
        )
        if isinstance(caja_session_id, bytes):
            caja_session_id = caja_session_id.decode("utf-8")

        # Detectar todos los descuentos aplicados en los productos
        descuentos_aplicados = []
        try:
            from app.repositories.descuento_repository import DescuentoRepository

            descuento_repo = DescuentoRepository()

            # Diccionario para rastrear descuentos únicos y sus montos totales
            descuentos_map = {}

            # Revisar cada producto en la orden
            for item in productos:
                descuento_id = item.get("descuento_id")
                print(
                    f"Producto ID: {item.get('producto_id')}, descuento_id recibido: {descuento_id}"
                )

                if descuento_id:
                    # Si el producto tiene un descuento_id, buscarlo y agregarlo al map
                    if descuento_id not in descuentos_map:
                        descuento = descuento_repo.get_by_id(descuento_id)
                        if descuento:
                            descuentos_map[descuento_id] = {
                                "id": descuento.id,
                                "nombre": descuento.nombre,
                                "tipo": (
                                    descuento.tipo.value
                                    if hasattr(descuento.tipo, "value")
                                    else str(descuento.tipo)
                                ),
                                "valor": float(descuento.valor),
                                "monto_total_aplicado": 0,
                            }

                    # Calcular monto del descuento aplicado
                    if descuento_id in descuentos_map:
                        cantidad = item.get("cantidad", 1)
                        precio_original = item.get("precio_original", 0)
                        precio_con_descuento = item.get("precio_unitario", 0)
                        monto_descuento = (
                            precio_original - precio_con_descuento
                        ) * cantidad
                        descuentos_map[descuento_id][
                            "monto_total_aplicado"
                        ] += monto_descuento

            # Convertir map a lista
            descuentos_aplicados = list(descuentos_map.values())

        except Exception as e:
            print(f"Error detectando descuentos: {str(e)}")
            # Continuar sin descuentos_aplicados

        print(f"Descuentos aplicados detectados: {descuentos_aplicados}")

        # ⭐ NUEVO: Calcular impuestos sobre precios con descuento
        impuestos_aplicados = []
        total_impuestos = 0
        try:
            from app.services.impuesto_service import ImpuestoService
            
            impuesto_service = ImpuestoService()
            
            # Preparar productos con precios ya descontados para cálculo de impuestos
            productos_para_impuestos = []
            for item in productos:
                producto_info = self.producto_repo.get_by_id(item.get('producto_id'))
                if producto_info:
                    productos_para_impuestos.append({
                        'producto_id': item.get('producto_id'),
                        'cantidad': item.get('cantidad'),
                        'precio_con_descuento': item.get('precio_unitario', 0),  # Ya tiene descuento aplicado
                        'categoria': producto_info.categoria
                    })
            
            # Calcular impuestos
            resultado_impuestos = impuesto_service.calcular_impuestos(productos_para_impuestos)
            impuestos_aplicados = resultado_impuestos.get("impuestos", [])
            total_impuestos = resultado_impuestos.get("total_impuestos", 0)
            
            print(f"Impuestos calculados: {impuestos_aplicados}, Total: {total_impuestos}")
            
        except Exception as e:
            print(f"Error calculando impuestos: {str(e)}")
            import traceback
            traceback.print_exc()
            # Continuar sin impuestos

        orden = {
            "id": str(uuid.uuid4()),
            "productos": productos,
            "pagada": False,
            "caja_session_id": caja_session_id,
            "cliente_id": cliente_id,
            "descuentos_aplicados": descuentos_aplicados,  # Array de descuentos
            "impuestos_aplicados": impuestos_aplicados,  # Array de impuestos
            "total_impuestos": total_impuestos,  # Total de impuestos
        }
        key = f"ordenes:{codigo}"
        ordenes = []
        try:
            raw = redis.get(key)
            if raw:
                ordenes = json.loads(raw)
        except Exception:
            pass
        ordenes.append(orden)
        redis.setex(key, 60 * 60, json.dumps(ordenes))
        return {"success": True, "orden": orden}, 200

    def listar_ordenes(self):
        codigo = session.get("empleado_codigo")
        if not codigo:
            return {"success": False, "message": "Sesión no válida"}, 401
        redis = get_redis()
        if not redis:
            return {"success": False, "message": "Redis no disponible"}, 500

        # Obtener session_id de caja actual
        caja_session_id = session.get("caja_session_id") or redis.get(
            f"caja_session:{codigo}"
        )
        if isinstance(caja_session_id, bytes):
            caja_session_id = caja_session_id.decode("utf-8")

        key = f"ordenes:{codigo}"
        ordenes = []
        try:
            raw = redis.get(key)
            if raw:
                todas_ordenes = json.loads(raw)
                # Filtrar solo las órdenes de la sesión actual
                ordenes = [
                    o
                    for o in todas_ordenes
                    if o.get("caja_session_id") == caja_session_id
                ]
        except Exception:
            pass
        return {"success": True, "ordenes": ordenes}, 200

    def pagar_orden(self, idx, pago, cliente_id=None, puntos_a_usar=0):
        codigo = session.get("empleado_codigo")
        empleado_nombre = session.get("empleado_nombre", "Desconocido")

        if not codigo:
            print("Sesión no válida")
            return {"success": False, "message": "Sesión no válida"}, 401

        redis = get_redis()
        if not redis:
            print("Redis no disponible")
            return {"success": False, "message": "Redis no disponible"}, 500

        key = f"ordenes:{codigo}"

        # Obtener session_id de caja actual
        caja_session_id = session.get("caja_session_id") or redis.get(
            f"caja_session:{codigo}"
        )
        if isinstance(caja_session_id, bytes):
            caja_session_id = caja_session_id.decode("utf-8")

        # Obtener todas las órdenes desde Redis
        ordenes = []
        try:
            raw = redis.get(key)
            if raw:
                ordenes = json.loads(raw)
        except Exception as e:
            print("Error cargando ordenes de Redis:", e)

        # Filtrar solo las órdenes de la sesión actual
        ordenes_sesion = [
            o for o in ordenes if o.get("caja_session_id") == caja_session_id
        ]

        # Validar índice en las órdenes de la sesión
        if idx < 0 or idx >= len(ordenes_sesion):
            print("Índice de orden inválido")
            return {"success": False, "message": "Índice de orden inválido"}, 400

        # Obtener la orden a pagar
        orden_a_pagar = ordenes_sesion[idx]

        # Verificar si ya está pagada
        if orden_a_pagar.get("pagada"):
            print("Esta orden ya fue pagada")
            return {"success": False, "message": "Esta orden ya fue pagada"}, 400

        productos = orden_a_pagar["productos"]

        # Calcular subtotal (precio con descuentos de productos)
        subtotal = sum(
            (p.get("precio_unitario") or p.get("precio") or 0) * p["cantidad"]
            for p in productos
        )
        
        # Obtener impuestos de la orden
        total_impuestos = orden_a_pagar.get("total_impuestos", 0)

        print("Productos de la orden:", productos)
        print("Subtotal calculado:", subtotal)
        print("Impuestos de la orden:", total_impuestos)

        # Validar y aplicar descuento por puntos si se solicita
        descuento_puntos = 0
        if puntos_a_usar > 0 and cliente_id:
            from app.services.cliente_service import ClienteService

            cliente_service = ClienteService()
            # Los puntos se descuentan del subtotal (antes de impuestos)
            success, message, descuento_puntos = cliente_service.validar_canje_puntos(
                cliente_id, puntos_a_usar, subtotal
            )
            if not success:
                print("Error en canje de puntos:", message)
                return {"success": False, "message": message}, 400

        # Calcular total: Subtotal - Descuento puntos + Impuestos
        subtotal_con_descuento_puntos = subtotal - descuento_puntos
        total = subtotal_con_descuento_puntos + total_impuestos

        print(f"Subtotal: {subtotal}, Descuento puntos: {descuento_puntos}, Impuestos: {total_impuestos}, Total final: {total}")

        if pago < total:
            print(f"Pago insuficiente. Total a pagar: {total}")
            return {
                "success": False,
                "message": f"Pago insuficiente. Total a pagar: ${total:.2f}",
            }, 400

        cambio = pago - total

        # Validar que hay suficiente efectivo en caja para dar el cambio
        caja_actual_key = f"caja_actual:{codigo}"
        try:
            caja_actual = float(redis.get(caja_actual_key) or 0)
        except Exception:
            caja_actual = 0

        if cambio > caja_actual:
            print("No hay suficiente efectivo en caja para dar cambio")
            return {
                "success": False,
                "message": f"No hay suficiente efectivo en caja para dar cambio. Disponible: ${caja_actual:.2f}, Cambio requerido: ${cambio:.2f}",
            }, 400

        # Actualizar la orden en la lista completa (no solo en la filtrada)
        orden_id = orden_a_pagar.get("id")
        for i, o in enumerate(ordenes):
            if o.get("id") == orden_id:
                ordenes[i]["pagada"] = True
                ordenes[i]["pago"] = pago
                ordenes[i]["cambio"] = cambio
                ordenes[i]["total_original"] = total
                ordenes[i]["descuento_puntos"] = descuento_puntos
                ordenes[i]["puntos_usados"] = puntos_a_usar
                ordenes[i]["fecha"] = datetime.now().isoformat()
                ordenes[i]["empleado"] = empleado_nombre
                print("Orden actualizada en Redis:", ordenes[i])
                break

        redis.setex(key, 60 * 60, json.dumps(ordenes))

        # Actualizar caja actual: suma el pago recibido, resta el cambio entregado
        nueva_caja = caja_actual + pago - cambio
        redis.set(caja_actual_key, nueva_caja)
        caja_key = f"caja:{codigo}"
        redis.set(caja_key, nueva_caja)

        # Gestionar puntos del cliente
        puntos_ganados = 0
        if cliente_id:
            try:
                if puntos_a_usar > 0:
                    self.cliente_repo.canjear_puntos(cliente_id, puntos_a_usar)
                # Los puntos se ganan sobre el subtotal con descuento de puntos (antes de impuestos)
                puntos_ganados = int(subtotal_con_descuento_puntos * 0.05)
                if puntos_ganados > 0:
                    self.cliente_repo.actualizar_puntos(cliente_id, puntos_ganados)
            except Exception as e:
                print(f"Error al gestionar puntos del cliente: {str(e)}")

        # Guardar en Postgres
        try:
            print(
                "Descuentos a guardar en Postgres:",
                orden_a_pagar.get("descuentos_aplicados"),
            )
            print(
                "Impuestos a guardar en Postgres:",
                orden_a_pagar.get("impuestos_aplicados"),
            )
            orden_id = self.repo.crear_orden(
                total,
                pago,
                cambio,
                empleado_nombre,
                datetime.now(),
                productos,
                caja_session_id,
                cliente_id,
                puntos_a_usar,
                orden_a_pagar.get("descuentos_aplicados"),
                orden_a_pagar.get("impuestos_aplicados"),
            )
            print("Orden guardada en Postgres con ID:", orden_id)
            
            # ⭐ Emitir evento WebSocket para cocina
            try:
                from flask import current_app
                socketio = current_app.extensions.get('socketio')
                if socketio:
                    print(f"SocketIO encontrado, obteniendo orden {orden_id}...")
                    # Obtener la orden completa con productos
                    orden_bd = self.repo.get_by_id(orden_id)
                    if orden_bd:
                        print(f"Orden {orden_id} obtenida, convirtiendo a dict...")
                        orden_dict = orden_bd.to_dict(include_producto_info=True)
                        print(f"Orden dict creada, emitiendo WebSocket...")
                        socketio.emit('nueva_orden', {
                            'orden': orden_dict,
                            'timestamp': datetime.utcnow().isoformat()
                        })
                        print(f"✅ Evento WebSocket 'nueva_orden' emitido para orden #{orden_id}")
                    else:
                        print(f"⚠️ Orden {orden_id} no encontrada en BD")
                else:
                    print("⚠️ SocketIO no encontrado en extensions")
            except Exception as ws_error:
                import traceback
                print(f"❌ Error emitiendo WebSocket: {str(ws_error)}")
                print(f"Traceback completo:")
                traceback.print_exc()
                # No fallar el pago por error de WebSocket
            
        except Exception as e:
            print("Error al guardar en Postgres:", e)
            return {
                "success": False,
                "message": f"Error al guardar en Postgres: {str(e)}",
            }, 500

        return {
            "success": True,
            "cambio": cambio,
            "orden": orden_a_pagar,
            "puntos_usados": puntos_a_usar if cliente_id else 0,
            "descuento_aplicado": descuento_puntos if cliente_id else 0,
            "puntos_ganados": puntos_ganados if cliente_id else 0,
        }, 200

    def cierre_caja(self, monto_inicial, monto_final, ordenes):
        codigo = session.get("empleado_codigo")
        empleado = session.get("empleado_nombre", "Desconocido")
        if not codigo:
            return {"success": False, "message": "Sesión no válida"}, 401
        try:
            # Obtener session_id de caja actual
            redis = get_redis()
            caja_session_id = session.get("caja_session_id") or (
                redis.get(f"caja_session:{codigo}") if redis else None
            )
            if isinstance(caja_session_id, bytes):
                caja_session_id = caja_session_id.decode("utf-8")

            cierre = self.cierre_repo.create_cierre(
                empleado,
                monto_inicial,
                monto_final,
                len(ordenes),  # total_ordenes
                caja_session_id,  # session_id
            )
            
            print("=" * 80)
            print("🔵 COMMIT DE CIERRE DE CAJA desde orden_service")
            print(f"Cierre ID: {cierre.id}, Empleado: {empleado}")
            print(f"Monto inicial: {monto_inicial}, Monto final: {monto_final}")
            
            from app.database import db
            db.session.commit()
            
            print("✅ COMMIT EXITOSO")
            print("=" * 80)
            
            return {"success": True, "cierre_id": cierre.id}, 200
        except Exception as e:
            print("=" * 80)
            print(f"❌ ERROR en cierre_caja: {str(e)}")
            import traceback
            traceback.print_exc()
            print("=" * 80)
            
            from app.database import db
            db.session.rollback()
            
            return {
                "success": False,
                "message": f"Error al guardar cierre: {str(e)}",
            }, 500

    def obtener_pendientes(self):
        """
        Obtiene órdenes con estado diferente de entregada.
        Para dashboard de cocina.
        """
        from app.models.orden import EstadoCocinaEnum
        
        try:
            # Obtener todas las órdenes del día actual
            hoy = datetime.now().date()
            ordenes = self.repo.get_all()
            
            # Filtrar por estado y fecha
            pendientes = [
                o for o in ordenes 
                if o.estado_cocina != EstadoCocinaEnum.ENTREGADA
                and o.fecha.date() == hoy
            ]
            
            return [o.to_dict(include_producto_info=True) for o in pendientes]
        except Exception as e:
            print(f"Error obteniendo órdenes pendientes: {str(e)}")
            return []

    def actualizar_estado_cocina(self, orden_id, nuevo_estado):
        """
        Actualiza el estado de cocina de una orden y emite evento WebSocket.
        """
        try:
            orden = self.repo.get_by_id(orden_id)
            if not orden:
                return None
            
            from flask import current_app
            from app.models.orden import EstadoCocinaEnum
            orden.estado_cocina = EstadoCocinaEnum(nuevo_estado)
            db.session.commit()
            
            # Emitir evento WebSocket
            socketio = current_app.extensions.get('socketio')
            if socketio:
                socketio.emit('estado_orden_actualizado', {
                    'orden_id': orden.id,
                    'estado': nuevo_estado,
                    'timestamp': datetime.utcnow().isoformat()
                })
            
            return orden
        except Exception as e:
            print(f"Error actualizando estado: {str(e)}")
            db.session.rollback()
            return None
