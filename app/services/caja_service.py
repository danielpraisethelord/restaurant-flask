from app.database import save_caja_amount, get_redis
from flask import session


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
                redis.set(f"caja_inicio:{codigo}", amount)
            return {
                "success": True,
                "message": "Caja inicializada correctamente",
                "amount": amount,
            }, 200
        except ValueError:
            return {"success": False, "message": "Monto inválido"}, 400
