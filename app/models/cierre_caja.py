from app.database import db
from .base import BaseModel
from datetime import datetime


class CierreCaja(BaseModel):
    __tablename__ = "cierre_caja"

    empleado = db.Column(db.String(100), nullable=False)
    fecha = db.Column(db.DateTime, default=datetime.utcnow)
    monto_inicial = db.Column(db.Numeric(10, 2), nullable=False)
    monto_final = db.Column(db.Numeric(10, 2), nullable=False)
    ordenes = db.Column(db.Text, nullable=True)  # JSON string

    def __repr__(self):
        return f"<CierreCaja {self.id} - {self.empleado} - {self.fecha}>"

    def to_dict(self):
        return {
            "id": self.id,
            "empleado": self.empleado,
            "fecha": self.fecha.isoformat() if self.fecha else None,
            "monto_inicial": float(self.monto_inicial),
            "monto_final": float(self.monto_final),
            "ordenes": self.ordenes,
        }
