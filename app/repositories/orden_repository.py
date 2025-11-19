from app.repositories.base_repository import BaseRepository
from app.database import db
from app.models.producto import Producto
from typing import List
from sqlalchemy import text
import json


class OrdenRepository(BaseRepository):
    def __init__(self):
        # No hay modelo ORM para ordenes aún, se asume tabla raw
        super().__init__(None)

    def crear_orden(
        self,
        total,
        pago,
        cambio,
        empleado,
        fecha,
        productos: List[dict],
        session_id: str,
        cliente_id: int = None,
        puntos_utilizados: int = 0,
        descuentos_aplicados: list = None,
        impuestos_aplicados: list = None,
    ):
        # Inserta la orden y los productos asociados

        # Convertir descuentos_aplicados a JSON string si existe
        descuentos_json = None
        if descuentos_aplicados:
            descuentos_json = json.dumps(descuentos_aplicados)
        
        # Convertir impuestos_aplicados a JSON string si existe
        impuestos_json = None
        if impuestos_aplicados:
            impuestos_json = json.dumps(impuestos_aplicados)

        result = db.session.execute(
            text(
                """
            INSERT INTO ordenes (total, pago, cambio, empleado, fecha, session_id, cliente_id, pagada, puntos_utilizados, descuentos_aplicados, impuestos_aplicados)
            VALUES (:total, :pago, :cambio, :empleado, :fecha, :session_id, :cliente_id, :pagada, :puntos_utilizados, CAST(:descuentos_aplicados AS jsonb), CAST(:impuestos_aplicados AS jsonb))
            RETURNING id
            """
            ),
            {
                "total": total,
                "pago": pago,
                "cambio": cambio,
                "empleado": empleado,
                "fecha": fecha,
                "session_id": session_id,
                "cliente_id": cliente_id,
                "pagada": True,
                "puntos_utilizados": puntos_utilizados,
                "descuentos_aplicados": descuentos_json,
                "impuestos_aplicados": impuestos_json,
            },
        )
        orden_id = result.fetchone()[0]
        for p in productos:
            db.session.execute(
                text(
                    """
                INSERT INTO orden_producto (orden_id, producto_id, cantidad, precio_unitario)
                VALUES (:orden_id, :producto_id, :cantidad, :precio_unitario)
                """
                ),
                {
                    "orden_id": orden_id,
                    "producto_id": p["producto_id"],
                    "cantidad": p["cantidad"],
                    "precio_unitario": p["precio_unitario"],
                },
            )
        db.session.commit()
        return orden_id

    def get_by_id(self, orden_id):
        """Obtener orden por ID usando modelo ORM"""
        from app.models.orden import Orden
        return db.session.query(Orden).filter(Orden.id == orden_id).first()

    def get_all(self):
        """Obtener todas las órdenes usando modelo ORM"""
        from app.models.orden import Orden
        return db.session.query(Orden).all()

    # Para crear cierre de caja, usar CierreCajaRepository
