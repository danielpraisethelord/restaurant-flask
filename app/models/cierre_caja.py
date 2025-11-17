from app.database import db
from .base import BaseModel
from datetime import datetime


class CierreCaja(BaseModel):
    __tablename__ = "cierre_caja"

    empleado = db.Column(db.String(100), nullable=False)
    fecha = db.Column(db.DateTime, default=datetime.utcnow)
    monto_inicial = db.Column(db.Numeric(10, 2), nullable=False)
    monto_final = db.Column(db.Numeric(10, 2), nullable=False)
    total_ordenes = db.Column(db.Integer, default=0)  # Cantidad de órdenes
    session_id = db.Column(db.String(200), nullable=True)  # ID de sesión de caja

    def __repr__(self):
        return f"<CierreCaja {self.id} - {self.empleado} - {self.fecha}>"

    def to_dict(self):
        return {
            "id": self.id,
            "empleado": self.empleado,
            "fecha": self.fecha.isoformat() if self.fecha else None,
            "monto_inicial": float(self.monto_inicial),
            "monto_final": float(self.monto_final),
            "total_ordenes": self.total_ordenes,
            "session_id": self.session_id,
        }
