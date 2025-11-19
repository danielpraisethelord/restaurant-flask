from app.models.base import BaseModel
from app.database import db
from datetime import datetime
from sqlalchemy.dialects.postgresql import JSONB
import enum


class EstadoCocinaEnum(enum.Enum):
    PENDIENTE = "pendiente"
    EN_PREPARACION = "en_preparacion"
    LISTA = "lista"
    ENTREGADA = "entregada"


class Orden(BaseModel):
    __tablename__ = "ordenes"

    id = db.Column(db.Integer, primary_key=True)
    total = db.Column(db.Float, nullable=False)
    pago = db.Column(db.Float, nullable=False)
    cambio = db.Column(db.Float, nullable=False)
    empleado = db.Column(db.String(100), nullable=False)
    fecha = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    cliente_id = db.Column(db.Integer, db.ForeignKey("cliente.id"), nullable=True)
    puntos_utilizados = db.Column(db.Integer, default=0, nullable=True)
    descuentos_aplicados = db.Column(
        JSONB, nullable=True
    )  # Array de {id, nombre, tipo, valor}
    impuestos_aplicados = db.Column(
        JSONB, nullable=True
    )  # Array de {id, nombre, porcentaje, monto}
    estado_cocina = db.Column(
        db.Enum(EstadoCocinaEnum, values_callable=lambda obj: [e.value for e in obj]),
        default=EstadoCocinaEnum.PENDIENTE,
        nullable=False
    )
    productos = db.relationship(
        "OrdenProducto", back_populates="orden", cascade="all, delete-orphan"
    )

    def to_dict(self, include_producto_info=False):
        return {
            "id": self.id,
            "total": float(self.total) if self.total else 0.0,
            "pago": float(self.pago) if self.pago else 0.0,
            "cambio": float(self.cambio) if self.cambio else 0.0,
            "empleado": self.empleado,
            "fecha": self.fecha.isoformat() if self.fecha else None,
            "cliente_id": self.cliente_id,
            "puntos_utilizados": self.puntos_utilizados,
            "descuentos_aplicados": self.descuentos_aplicados,
            "impuestos_aplicados": self.impuestos_aplicados,
            "estado_cocina": self.estado_cocina.value if self.estado_cocina else "pendiente",
            "productos": [
                p.to_dict(include_producto_info=include_producto_info)
                for p in self.productos
            ],
        }


class OrdenProducto(BaseModel):
    __tablename__ = "orden_producto"

    id = db.Column(db.Integer, primary_key=True)
    orden_id = db.Column(db.Integer, db.ForeignKey("ordenes.id"), nullable=False)
    producto_id = db.Column(db.Integer, nullable=False)
    cantidad = db.Column(db.Integer, nullable=False)
    precio_unitario = db.Column(db.Float, nullable=False)

    orden = db.relationship("Orden", back_populates="productos")

    def to_dict(self, include_producto_info=False):
        base_dict = {
            "id": self.id,
            "producto_id": self.producto_id,
            "cantidad": self.cantidad,
            "precio_unitario": float(self.precio_unitario) if self.precio_unitario else 0.0,
            "subtotal": float(self.cantidad * self.precio_unitario) if self.precio_unitario else 0.0,
        }

        # Incluir información del producto si se solicita
        if include_producto_info:
            from app.repositories.producto_repository import ProductoRepository

            repo = ProductoRepository()
            producto = repo.get_by_id(self.producto_id)
            if producto:
                base_dict["producto_nombre"] = producto.nombre
                base_dict["producto_categoria"] = producto.categoria
                base_dict["producto_precio_original"] = float(producto.precio) if producto.precio else 0.0

        return base_dict
