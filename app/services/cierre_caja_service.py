from app.repositories.cierre_caja_repository import CierreCajaRepository
from flask import session
from app.database import get_redis


class CierreCajaService:
    def __init__(self):
        self.repo = CierreCajaRepository()

    def crear_cierre(self, monto_inicial, monto_final, ordenes):
        codigo = session.get("empleado_codigo")
        empleado = session.get("empleado_nombre", "Desconocido")
        if not codigo:
            return {"success": False, "message": "Sesión no válida"}, 401
        try:
            cierre = self.repo.create_cierre(
                empleado, monto_inicial, monto_final, ordenes
            )
            return {"success": True, "cierre_id": cierre.id}, 200
        except Exception as e:
            return {
                "success": False,
                "message": f"Error al guardar cierre: {str(e)}",
            }, 500

    def obtener_cierre_actual(self):
        empleado = session.get("empleado_codigo")
        if not empleado:
            return {"success": False, "message": "Sesión no válida"}, 401

        redis = get_redis()
        monto_inicial = float(redis.get(f"caja_inicio:{empleado}") or 0)
        ordenes = []
        monto_final = monto_inicial

        if redis:
            ordenes_data = redis.get(f"ordenes:{empleado}")
            if ordenes_data:
                import json

                ordenes = json.loads(ordenes_data)
                for o in ordenes:
                    # Calcula el total si no existe
                    if "total" not in o or not o["total"]:
                        o["total"] = sum(
                            p["precio"] * p["cantidad"] for p in o.get("productos", [])
                        )
                    monto_final += o["total"]

        return {
            "success": True,
            "monto_inicial": monto_inicial,
            "monto_final": monto_final,
            "ordenes": ordenes,
        }, 200
