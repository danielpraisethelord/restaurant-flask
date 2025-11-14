from database import db
import enum


class RolEnum(enum.Enum):
    GERENTE = "gerente"
    CAJERO = "cajero"
    ADMINISTRADOR = "administrador"


class StatusEnum(enum.Enum):
    DISPONIBLE = "disponible"
    FUERA_DE_SERVICIO = "fuera de servicio"


class Empleado(db.Model):
    __tablename__ = "empleado"

    id = db.Column(db.Integer, primary_key=True)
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


class Producto(db.Model):
    __tablename__ = "producto"

    id = db.Column(db.Integer, primary_key=True)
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
