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

        orden = {
            "id": str(uuid.uuid4()),
            "productos": productos,
            "pagada": False,
            "caja_session_id": caja_session_id,
            "cliente_id": cliente_id,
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
            return {"success": False, "message": "Sesión no válida"}, 401

        redis = get_redis()
        if not redis:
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
        except Exception:
            pass

        # Filtrar solo las órdenes de la sesión actual
        ordenes_sesion = [
            o for o in ordenes if o.get("caja_session_id") == caja_session_id
        ]

        # Validar índice en las órdenes de la sesión
        if idx < 0 or idx >= len(ordenes_sesion):
            return {"success": False, "message": "Índice de orden inválido"}, 400

        # Obtener la orden a pagar
        orden_a_pagar = ordenes_sesion[idx]

        # Verificar si ya está pagada
        if orden_a_pagar.get("pagada"):
            return {"success": False, "message": "Esta orden ya fue pagada"}, 400

        productos = orden_a_pagar["productos"]

        # ✔ Cálculo correcto usando "precio" tal como existe en Redis
        total = sum(p["precio"] * p["cantidad"] for p in productos)

        # Validar y aplicar descuento por puntos si se solicita
        descuento_puntos = 0
        if puntos_a_usar > 0 and cliente_id:
            from app.services.cliente_service import ClienteService

            cliente_service = ClienteService()
            success, message, descuento_puntos = cliente_service.validar_canje_puntos(
                cliente_id, puntos_a_usar, total
            )
            if not success:
                return {"success": False, "message": message}, 400

        # Total a pagar después del descuento por puntos
        total_con_descuento = total - descuento_puntos

        if pago < total_con_descuento:
            return {
                "success": False,
                "message": f"Pago insuficiente. Total a pagar: ${total_con_descuento:.2f}",
            }, 400

        cambio = pago - total_con_descuento

        # Validar que hay suficiente efectivo en caja para dar el cambio
        caja_actual_key = f"caja_actual:{codigo}"
        try:
            caja_actual = float(redis.get(caja_actual_key) or 0)
        except Exception:
            caja_actual = 0

        if cambio > caja_actual:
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
                break

        redis.setex(key, 60 * 60, json.dumps(ordenes))

        # Actualizar caja actual: suma el pago recibido, resta el cambio entregado
        nueva_caja = caja_actual + pago - cambio
        redis.set(caja_actual_key, nueva_caja)

        # También actualizar caja legacy (para compatibilidad)
        caja_key = f"caja:{codigo}"
        redis.set(caja_key, nueva_caja)

        # Gestionar puntos del cliente
        puntos_ganados = 0
        if cliente_id:
            try:
                # Primero canjear puntos si se usaron
                if puntos_a_usar > 0:
                    self.cliente_repo.canjear_puntos(cliente_id, puntos_a_usar)

                # Luego calcular y agregar puntos ganados (5% del total después de descuento)
                puntos_ganados = int(total_con_descuento * 0.05)
                if puntos_ganados > 0:
                    self.cliente_repo.actualizar_puntos(cliente_id, puntos_ganados)
            except Exception as e:
                print(f"Error al gestionar puntos del cliente: {str(e)}")
                # No fallar la orden si hay error en puntos

        # Guardar en Postgres
        try:
            orden_id = self.repo.crear_orden(
                total,
                pago,
                cambio,
                empleado_nombre,
                datetime.now(),
                productos,  # ⚠ Redis usa "producto_id", "precio", "cantidad"
                caja_session_id,  # Agregar session_id
                cliente_id,  # Agregar cliente_id
            )
        except Exception as e:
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
            return {"success": True, "cierre_id": cierre.id}, 200
        except Exception as e:
            return {
                "success": False,
                "message": f"Error al guardar cierre: {str(e)}",
            }, 500
