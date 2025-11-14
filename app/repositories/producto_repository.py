from app.repositories.base_repository import BaseRepository
from app.models.producto import Producto


class ProductoRepository(BaseRepository[Producto]):
    def __init__(self):
        super().__init__(Producto)

    def get_by_categoria(self, categoria: str):
        return self.session.query(self.model).filter_by(categoria=categoria).all()
