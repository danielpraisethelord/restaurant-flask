from app.database import save_caja_amount, get_redis
from flask import session
import uuid
from datetime import datetime


class CajaService:
    def init_caja(self, amount):
        codigo = session.get("empleado_codigo")
        if not codigo:
            return {"success": False, "message": "Sesión no válida"}, 401
        try:
            amount = float(amount)
            if amount < 0:
                return {
                    "success": False,
                    "message": "El monto debe ser mayor o igual a 0",
                }, 400
            save_caja_amount(codigo, amount)
            redis = get_redis()
            if redis:
                # Generar session_id único para esta sesión de caja
                session_id = f"{codigo}_{datetime.now().strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:8]}"
                redis.set(f"caja_inicio:{codigo}", amount)
                redis.set(f"caja_actual:{codigo}", amount)  # Monto actual disponible
                redis.set(f"caja_session:{codigo}", session_id)  # ID de sesión
                session["caja_session_id"] = session_id
            return {
                "success": True,
                "message": "Caja inicializada correctamente",
                "amount": amount,
            }, 200
        except ValueError:
            return {"success": False, "message": "Monto inválido"}, 400

    def get_caja_actual(self):
        codigo = session.get("empleado_codigo")
        if not codigo:
            return {"success": False, "message": "Sesión no válida"}, 401

        redis = get_redis()
        if not redis:
            return {"success": False, "message": "Redis no disponible"}, 500

        try:
            caja_actual = float(redis.get(f"caja_actual:{codigo}") or 0)
            caja_inicial = float(redis.get(f"caja_inicio:{codigo}") or 0)
            return {
                "success": True,
                "caja_actual": caja_actual,
                "caja_inicial": caja_inicial,
            }, 200
        except Exception as e:
            return {
                "success": False,
                "message": f"Error al obtener caja actual: {str(e)}",
            }, 500
