from app.repositories.cierre_caja_repository import CierreCajaRepository
from app.repositories.orden_repository import OrdenRepository
from flask import session
from app.database import get_redis, db
from sqlalchemy import text
import logging


class CierreCajaService:

    def __init__(self):
        self.repo = CierreCajaRepository()
        self.orden_repo = OrdenRepository()

    def crear_cierre(self, monto_inicial, monto_final, ordenes):
        codigo = session.get("empleado_codigo")
        empleado = session.get("empleado_nombre", "Desconocido")
        if not codigo:
            return {"success": False, "message": "Sesión no válida"}, 401

        redis = get_redis()
        caja_session_id = session.get("caja_session_id") or redis.get(
            f"caja_session:{codigo}"
        )
        if isinstance(caja_session_id, bytes):
            caja_session_id = caja_session_id.decode("utf-8")

        if redis:
            keys = [
                f"session:{codigo}",
                f"caja_actual:{codigo}",
                f"caja_session:{codigo}",
                f"caja:{codigo}",
                f"caja_inicio:{codigo}",
            ]
            for key in keys:
                redis.delete(key)

        try:
            # Crear el cierre de caja
            cierre = self.repo.create_cierre(
                empleado, monto_inicial, monto_final, len(ordenes), caja_session_id
            )

            # Actualizar las órdenes en la BD para asociarlas con este cierre
            # Solo las órdenes pagadas
            ordenes_pagadas = [o for o in ordenes if o.get("pagada")]
            for orden_data in ordenes_pagadas:
                # Buscar orden en BD por empleado, total y fecha
                total = orden_data.get("total") or sum(
                    p["precio"] * p["cantidad"] for p in orden_data.get("productos", [])
                )
                fecha = orden_data.get("fecha")
                if fecha:
                    # Actualizar cierre_caja_id en la orden
                    db.session.execute(
                        text(
                            """
                            UPDATE ordenes 
                            SET cierre_caja_id = :cierre_id 
                            WHERE empleado = :empleado 
                            AND total = :total 
                            AND fecha::text LIKE :fecha
                            AND cierre_caja_id IS NULL
                            LIMIT 1
                        """
                        ),
                        {
                            "cierre_id": cierre.id,
                            "empleado": empleado,
                            "total": total,
                            "fecha": fecha[:19] + "%",  # Match sin microsegundos
                        },
                    )

            db.session.commit()

            return {"success": True, "cierre_id": cierre.id}, 200
        except Exception as e:
            db.session.rollback()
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

        # Usar el monto actual que ya refleja todos los pagos y cambios
        monto_final = float(redis.get(f"caja_actual:{empleado}") or monto_inicial)

        # Obtener session_id de caja actual para filtrar órdenes
        caja_session_id = session.get("caja_session_id") or redis.get(
            f"caja_session:{empleado}"
        )
        if isinstance(caja_session_id, bytes):
            caja_session_id = caja_session_id.decode("utf-8")

        ordenes = []

        if redis:
            ordenes_data = redis.get(f"ordenes:{empleado}")
            if ordenes_data:
                import json

                todas_ordenes = json.loads(ordenes_data)
                # Filtrar solo las órdenes de la sesión actual
                ordenes = [
                    o
                    for o in todas_ordenes
                    if o.get("caja_session_id") == caja_session_id
                ]

                for o in ordenes:
                    # Calcula el total si no existe
                    if "total" not in o or not o["total"]:
                        o["total"] = sum(
                            p["precio"] * p["cantidad"] for p in o.get("productos", [])
                        )

        return {
            "success": True,
            "monto_inicial": monto_inicial,
            "monto_final": monto_final,
            "ordenes": ordenes,
        }, 200
