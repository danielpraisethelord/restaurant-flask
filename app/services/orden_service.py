from app.repositories.orden_repository import OrdenRepository
from app.repositories.producto_repository import ProductoRepository
from app.repositories.cierre_caja_repository import CierreCajaRepository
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

    def crear_orden(self, productos):
        codigo = session.get("empleado_codigo")
        if not codigo:
            return {"success": False, "message": "Sesión no válida"}, 401
        if not productos:
            return {"success": False, "message": "No hay productos en la orden"}, 400
        redis = get_redis()
        if not redis:
            return {"success": False, "message": "Redis no disponible"}, 500
        orden = {"id": str(uuid.uuid4()), "productos": productos, "pagada": False}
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
        key = f"ordenes:{codigo}"
        ordenes = []
        try:
            raw = redis.get(key)
            if raw:
                ordenes = json.loads(raw)
        except Exception:
            pass
        return {"success": True, "ordenes": ordenes}, 200

    def pagar_orden(self, idx, pago):
        codigo = session.get("empleado_codigo")
        empleado_nombre = session.get("empleado_nombre", "Desconocido")
        if not codigo:
            return {"success": False, "message": "Sesión no válida"}, 401
        redis = get_redis()
        if not redis:
            return {"success": False, "message": "Redis no disponible"}, 500
        key = f"ordenes:{codigo}"
        ordenes = []
        try:
            raw = redis.get(key)
            if raw:
                ordenes = json.loads(raw)
        except Exception:
            pass
        if idx < 0 or idx >= len(ordenes):
            return {"success": False, "message": "Índice de orden inválido"}, 400
        productos = ordenes[idx]["productos"]
        total = sum(p["precio"] * p["cantidad"] for p in productos)
        if pago < total:
            return {"success": False, "message": "Pago insuficiente"}, 400
        cambio = pago - total
        ordenes[idx]["pagada"] = True
        ordenes[idx]["pago"] = pago
        ordenes[idx]["cambio"] = cambio
        ordenes[idx]["fecha"] = datetime.now().isoformat()
        ordenes[idx]["empleado"] = empleado_nombre
        redis.setex(key, 60 * 60, json.dumps(ordenes))
        caja_key = f"caja:{codigo}"
        try:
            current_caja = float(redis.get(caja_key) or 0)
        except Exception:
            current_caja = 0
        redis.set(caja_key, current_caja + total)
        # Guardar en Postgres
        try:
            orden_id = self.repo.crear_orden(
                total, pago, cambio, empleado_nombre, datetime.now(), productos
            )
        except Exception as e:
            return {
                "success": False,
                "message": f"Error al guardar en Postgres: {str(e)}",
            }, 500
        return {"success": True, "cambio": cambio, "orden": ordenes[idx]}, 200

    def cierre_caja(self, monto_inicial, monto_final, ordenes):
        codigo = session.get("empleado_codigo")
        empleado = session.get("empleado_nombre", "Desconocido")
        if not codigo:
            return {"success": False, "message": "Sesión no válida"}, 401
        try:
            cierre = self.cierre_repo.create_cierre(
                empleado, monto_inicial, monto_final, json.dumps(ordenes)
            )
            return {"success": True, "cierre_id": cierre.id}, 200
        except Exception as e:
            return {
                "success": False,
                "message": f"Error al guardar cierre: {str(e)}",
            }, 500
