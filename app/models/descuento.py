from app.database import db
from .base import BaseModel
from datetime import datetime
import enum


class TipoDescuentoEnum(enum.Enum):
    PORCENTAJE = "porcentaje"
    MONTO_FIJO = "monto_fijo"


class AplicableAEnum(enum.Enum):
    GLOBAL = "global"
    CATEGORIA = "categoria"
    PRODUCTO = "producto"


class Descuento(BaseModel):
    """
    Modelo de Descuento para gestión de promociones.
    Puede ser aplicado globalmente, por categoría o por producto específico.
    """

    __tablename__ = "descuento"

    nombre = db.Column(db.String(200), nullable=False)
    descripcion = db.Column(db.Text, nullable=True)
    tipo = db.Column(
        db.Enum(TipoDescuentoEnum, values_callable=lambda obj: [e.value for e in obj]),
        nullable=False,
    )
    valor = db.Column(
        db.Numeric(10, 2), nullable=False
    )  # Porcentaje (0-100) o monto fijo
    aplicable_a = db.Column(
        db.Enum(AplicableAEnum, values_callable=lambda obj: [e.value for e in obj]),
        nullable=False,
    )
    categoria = db.Column(db.String(100), nullable=True)  # Si aplicable_a = categoria
    producto_id = db.Column(
        db.Integer, db.ForeignKey("producto.id"), nullable=True
    )  # Si aplicable_a = producto
    fecha_inicio = db.Column(db.DateTime, nullable=False)
    fecha_fin = db.Column(db.DateTime, nullable=False)
    activo = db.Column(db.Boolean, default=True, nullable=False)

    # Relación con producto
    producto = db.relationship("Producto", backref="descuentos")

    def __repr__(self):
        return f"<Descuento {self.nombre} - {self.tipo.value}>"

    def to_dict(self):
        return {
            "id": self.id,
            "nombre": self.nombre,
            "descripcion": self.descripcion,
            "tipo": self.tipo.value,
            "valor": float(self.valor),
            "aplicable_a": self.aplicable_a.value,
            "categoria": self.categoria,
            "producto_id": self.producto_id,
            "fecha_inicio": (
                self.fecha_inicio.isoformat() if self.fecha_inicio else None
            ),
            "fecha_fin": self.fecha_fin.isoformat() if self.fecha_fin else None,
            "activo": self.activo,
        }

    def esta_vigente(self):
        """
        Verifica si el descuento está vigente según las fechas.
        """
        ahora = datetime.now()
        return self.activo and self.fecha_inicio <= ahora <= self.fecha_fin

    def calcular_monto_descuento(self, precio):
        """
        Calcula el monto de descuento para un precio dado.

        Args:
            precio (float): Precio sobre el cual calcular el descuento

        Returns:
            float: Monto de descuento
        """
        if self.tipo == TipoDescuentoEnum.PORCENTAJE:
            return precio * (float(self.valor) / 100)
        else:  # MONTO_FIJO
            return min(float(self.valor), precio)  # No puede ser mayor al precio
