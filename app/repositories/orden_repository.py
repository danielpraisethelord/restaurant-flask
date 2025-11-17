from app.repositories.base_repository import BaseRepository
from app.database import db
from app.models.producto import Producto
from typing import List
from sqlalchemy import text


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
    ):
        # Inserta la orden y los productos asociados
        result = db.session.execute(
            text(
                """
            INSERT INTO ordenes (total, pago, cambio, empleado, fecha, session_id, cliente_id, pagada)
            VALUES (:total, :pago, :cambio, :empleado, :fecha, :session_id, :cliente_id, :pagada)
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
                    "precio_unitario": p["precio"],
                },
            )
        db.session.commit()
        return orden_id

    # Para crear cierre de caja, usar CierreCajaRepository
