from app.database import db
import enum
from .base import BaseModel


class RolEnum(enum.Enum):
    GERENTE = "gerente"
    CAJERO = "cajero"
    ADMINISTRADOR = "administrador"
    COCINERO = "cocinero"


class Empleado(BaseModel):

    __tablename__ = "empleado"

    nombre = db.Column(db.String(100), nullable=False)
    rol = db.Column(
        db.Enum(RolEnum, values_callable=lambda obj: [e.value for e in obj]),
        nullable=False,
    )
    codigo = db.Column(db.String(4), unique=True, nullable=False)

    def __repr__(self):
        return f"<Empleado {self.nombre}>"

    def to_dict(self):
        return {
            "id": self.id,
            "nombre": self.nombre,
            "rol": self.rol.value,
            "codigo": self.codigo,
        }
