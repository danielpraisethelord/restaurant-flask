from app.models.base import BaseModel
from app.database import db
from datetime import datetime


class Orden(db.Model, BaseModel):
    __tablename__ = "ordenes"

    id = db.Column(db.Integer, primary_key=True)
    total = db.Column(db.Float, nullable=False)
    pago = db.Column(db.Float, nullable=False)
    cambio = db.Column(db.Float, nullable=False)
    empleado = db.Column(db.String(100), nullable=False)
    fecha = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    cierre_caja_id = db.Column(
        db.Integer, db.ForeignKey("cierre_caja.id"), nullable=True
    )
    cliente_id = db.Column(db.Integer, db.ForeignKey("cliente.id"), nullable=True)
    productos = db.relationship(
        "OrdenProducto", back_populates="orden", cascade="all, delete-orphan"
    )

    def to_dict(self):
        return {
            "id": self.id,
            "total": self.total,
            "pago": self.pago,
            "cambio": self.cambio,
            "empleado": self.empleado,
            "fecha": self.fecha.isoformat() if self.fecha else None,
            "cierre_caja_id": self.cierre_caja_id,
            "cliente_id": self.cliente_id,
            "productos": [p.to_dict() for p in self.productos],
        }


class OrdenProducto(db.Model, BaseModel):
    __tablename__ = "orden_producto"

    id = db.Column(db.Integer, primary_key=True)
    orden_id = db.Column(db.Integer, db.ForeignKey("ordenes.id"), nullable=False)
    producto_id = db.Column(db.Integer, nullable=False)
    cantidad = db.Column(db.Integer, nullable=False)
    precio_unitario = db.Column(db.Float, nullable=False)

    orden = db.relationship("Orden", back_populates="productos")

    def to_dict(self):
        return {
            "id": self.id,
            "producto_id": self.producto_id,
            "cantidad": self.cantidad,
            "precio_unitario": self.precio_unitario,
        }
