from app.repositories.base_repository import BaseRepository
from app.database import db
from app.models.producto import Producto
from typing import List
from sqlalchemy import text


class OrdenRepository(BaseRepository):
    def __init__(self):
        # No hay modelo ORM para ordenes aún, se asume tabla raw
        super().__init__(None)

    def crear_orden(self, total, pago, cambio, empleado, fecha, productos: List[dict]):
        # Inserta la orden y los productos asociados
        result = db.session.execute(
            text(
                """
            INSERT INTO ordenes (total, pago, cambio, empleado, fecha)
            VALUES (:total, :pago, :cambio, :empleado, :fecha)
            RETURNING id
            """
            ),
            {
                "total": total,
                "pago": pago,
                "cambio": cambio,
                "empleado": empleado,
                "fecha": fecha,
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
                    "producto_id": p["id"],
                    "cantidad": p["cantidad"],
                    "precio_unitario": p["precio"],
                },
            )
        db.session.commit()
        return orden_id

    # Para crear cierre de caja, usar CierreCajaRepository
