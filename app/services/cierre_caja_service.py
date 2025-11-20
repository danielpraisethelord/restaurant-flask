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
            print("=" * 80)
            print(f"🔵 INICIANDO CIERRE DE CAJA")
            print(f"Empleado: {empleado}")
            print(f"Monto inicial: {monto_inicial}")
            print(f"Monto final: {monto_final}")
            print(f"Total órdenes: {len(ordenes)}")
            print(f"Session ID: {caja_session_id}")
            print("=" * 80)
            
            cierre = self.repo.create_cierre(
                empleado, monto_inicial, monto_final, len(ordenes), caja_session_id
            )
            print(f"✅ Cierre creado en memoria con ID: {cierre.id}")
            print(f"   - empleado: {cierre.empleado}")
            print(f"   - monto_inicial: {cierre.monto_inicial}")
            print(f"   - monto_final: {cierre.monto_final}")
            print(f"   - total_ordenes: {cierre.total_ordenes}")
            print(f"   - session_id: {cierre.session_id}")

            print("🔵 Haciendo commit a la base de datos...")
            db.session.commit()
            print(f"✅ COMMIT EXITOSO - Cierre de caja {cierre.id} guardado en BD")
            print("=" * 80)

            return {"success": True, "cierre_id": cierre.id}, 200
        except Exception as e:
            print("=" * 80)
            print(f"❌ ERROR AL GUARDAR CIERRE DE CAJA")
            print(f"Error: {str(e)}")
            print(f"Tipo: {type(e).__name__}")
            import traceback
            traceback.print_exc()
            print("=" * 80)
            db.session.rollback()
            logging.error(f"Error al guardar cierre: {str(e)}", exc_info=True)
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
                        try:
                            o["total"] = sum(
                                p.get("precio", 0) * p.get("cantidad", 0)
                                for p in o.get("productos", [])
                            )
                        except (TypeError, KeyError) as e:
                            logging.warning(
                                f"Error calculando total de orden: {e}, orden: {o}"
                            )
                            o["total"] = 0

        return {
            "success": True,
            "monto_inicial": monto_inicial,
            "monto_final": monto_final,
            "ordenes": ordenes,
        }, 200
