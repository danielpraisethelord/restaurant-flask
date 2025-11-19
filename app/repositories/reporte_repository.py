from app.repositories.base_repository import BaseRepository
from app.models.reporte import Reporte


class ReporteRepository(BaseRepository[Reporte]):
    def __init__(self):
        super().__init__(Reporte)

    def crear_reporte(
        self,
        tipo,
        fecha_inicio,
        fecha_fin,
        empleado_generador,
        empleado_filtro=None,
        datos_json=None,
    ):
        """
        Crea un registro de reporte generado (opcional, para historial).
        """
        reporte = Reporte(
            tipo=tipo,
            fecha_inicio=fecha_inicio,
            fecha_fin=fecha_fin,
            empleado_generador=empleado_generador,
            empleado_filtro=empleado_filtro,
            datos_json=datos_json,
        )
        self.session.add(reporte)
        self.session.commit()
        return reporte

    def obtener_historial_reportes(self, limite=50):
        """
        Obtiene el historial de reportes generados.
        """
        return (
            self.session.query(Reporte)
            .order_by(Reporte.fecha_generacion.desc())
            .limit(limite)
            .all()
        )
