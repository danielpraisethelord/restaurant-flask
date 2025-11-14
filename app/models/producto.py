from app.database import db
import enum
from .base import BaseModel


class StatusEnum(enum.Enum):
    DISPONIBLE = "disponible"
    FUERA_DE_SERVICIO = "fuera de servicio"


class Producto(BaseModel):
    __tablename__ = "producto"

    categoria = db.Column(db.String(100), nullable=False)
    nombre = db.Column(db.String(200), nullable=False)
    costo = db.Column(db.Numeric(10, 2), nullable=False)
    precio = db.Column(db.Numeric(10, 2), nullable=False)
    descripcion = db.Column(db.Text, nullable=True)
    img = db.Column(db.String(500), nullable=True)
    status = db.Column(
        db.Enum(StatusEnum, values_callable=lambda obj: [e.value for e in obj]),
        nullable=False,
        default=StatusEnum.DISPONIBLE,
    )

    def __repr__(self):
        return f"<Producto {self.nombre}>"

    def to_dict(self):
        return {
            "id": self.id,
            "categoria": self.categoria,
            "nombre": self.nombre,
            "costo": float(self.costo),
            "precio": float(self.precio),
            "descripcion": self.descripcion,
            "img": self.img,
            "status": self.status.value,
        }
