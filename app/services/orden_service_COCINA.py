from app.repositories.orden_repository import OrdenRepository
from app.repositories.producto_repository import ProductoRepository
from app.repositories.cierre_caja_repository import CierreCajaRepository
from app.repositories.cliente_repository import ClienteRepository
from app.database import get_redis, db
from flask import session, current_app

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
        # ... código existente hasta la línea 110 ...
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
            descuentos_map = {}

            for item in productos:
                descuento_id = item.get("descuento_id")
                print(
                    f"Producto ID: {item.get('producto_id')}, descuento_id recibido: {descuento_id}"
                )

                if descuento_id:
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

            descuentos_aplicados = list(descuentos_map.values())

        except Exception as e:
            print(f"Error detectando descuentos: {str(e)}")

        print(f"Descuentos aplicados detectados: {descuentos_aplicados}")

        orden = {
            "id": str(uuid.uuid4()),
            "productos": productos,
            "pagada": False,
            "caja_session_id": caja_session_id,
            "cliente_id": cliente_id,
            "descuentos_aplicados": descuentos_aplicados,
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

    # Resto de métodos existentes (listar_ordenes, pagar_orden, cierre_caja)...
    # [No los incluyo aquí para mantener el archivo conciso]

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
