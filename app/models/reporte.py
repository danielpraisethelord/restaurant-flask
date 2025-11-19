from app.database import db
from .base import BaseModel
from datetime import datetime


class Reporte(BaseModel):
    """
    Modelo para guardar historial de reportes generados.
    Opcional: usado solo si se quiere mantener registro de reportes exportados.
    """

    __tablename__ = "reporte"

    tipo = db.Column(
        db.String(50), nullable=False
    )  # ventas, ganancias, productos, general
    fecha_inicio = db.Column(db.Date, nullable=False)
    fecha_fin = db.Column(db.Date, nullable=False)
    empleado_generador = db.Column(
        db.String(100), nullable=False
    )  # Quien generó el reporte
    empleado_filtro = db.Column(
        db.String(100), nullable=True
    )  # Filtro de empleado (si aplica)
    datos_json = db.Column(db.JSON, nullable=True)  # Snapshot de los datos
    fecha_generacion = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    def __repr__(self):
        return f"<Reporte {self.tipo} - {self.fecha_inicio} a {self.fecha_fin}>"

    def to_dict(self):
        return {
            "id": self.id,
            "tipo": self.tipo,
            "fecha_inicio": (
                self.fecha_inicio.isoformat() if self.fecha_inicio else None
            ),
            "fecha_fin": self.fecha_fin.isoformat() if self.fecha_fin else None,
            "empleado_generador": self.empleado_generador,
            "empleado_filtro": self.empleado_filtro,
            "datos_json": self.datos_json,
            "fecha_generacion": (
                self.fecha_generacion.isoformat() if self.fecha_generacion else None
            ),
        }
