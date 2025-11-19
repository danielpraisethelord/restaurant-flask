from app.models.base import BaseModel
from app.database import db
import enum


class AplicacionEnum(enum.Enum):
    """Enum para tipo de aplicación del impuesto"""
    GLOBAL = "global"
    PRODUCTO = "producto"
    CATEGORIA = "categoria"


class Impuesto(BaseModel):
    """
    Modelo para configuración de impuestos (IVA, IEPS).
    
    Permite configurar impuestos que se aplican:
    - Globalmente a todos los productos
    - A una categoría específica
    - A un producto específico
    """
    __tablename__ = "impuesto"

    id = db.Column(db.Integer, primary_key=True)
    nombre = db.Column(db.String(100), nullable=False)  # "IVA", "IEPS Bebidas"
    porcentaje = db.Column(db.Float, nullable=False)  # 16.0 = 16%
    aplicacion = db.Column(
        db.Enum(AplicacionEnum, values_callable=lambda obj: [e.value for e in obj]),
        nullable=False
    )
    producto_id = db.Column(
        db.Integer, 
        db.ForeignKey('producto.id', ondelete='CASCADE'),
        nullable=True
    )
    categoria = db.Column(db.String(100), nullable=True)  # Nombre de categoría
    activo = db.Column(db.Boolean, default=True, nullable=False)

    def to_dict(self):
        """Convierte el modelo a diccionario"""
        return {
            "id": self.id,
            "nombre": self.nombre,
            "porcentaje": float(self.porcentaje) if self.porcentaje else 0.0,
            "aplicacion": self.aplicacion.value if hasattr(self.aplicacion, 'value') else str(self.aplicacion),
            "producto_id": self.producto_id,
            "categoria": self.categoria,
            "activo": self.activo
        }

    def __repr__(self):
        return f"<Impuesto {self.nombre} {self.porcentaje}% ({self.aplicacion.value})>"
