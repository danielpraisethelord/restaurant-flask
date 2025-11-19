from app.repositories.base_repository import BaseRepository
from app.models.empleado import Empleado


class EmpleadoRepository(BaseRepository[Empleado]):
    def __init__(self):
        super().__init__(Empleado)

    def get_by_codigo(self, codigo: str):
        return self.session.query(self.model).filter_by(codigo=codigo).first()

    def get_all(self):
        return self.session.query(self.model).all()
