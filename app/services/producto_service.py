from app.repositories.producto_repository import ProductoRepository
from app.models.producto import Producto
from app.database import db


class ProductoService:
    def __init__(self):
        self.repo = ProductoRepository()

    def listar(self, categoria=None):
        if categoria and categoria != "Todos":
            productos = self.repo.get_by_categoria(categoria)
        else:
            productos = self.repo.get_all()
        return {
            "success": True,
            "productos": [p.to_dict() for p in productos],
            "total": len(productos),
        }, 200

    def categorias(self):
        categorias_result = db.session.query(Producto.categoria).distinct().all()
        categorias_list = [cat[0] for cat in categorias_result]
        return {"success": True, "categorias": categorias_list}, 200

    def crear(self, data):
        try:
            producto = Producto(
                categoria=data["categoria"],
                nombre=data["nombre"],
                costo=data["costo"],
                precio=data["precio"],
                descripcion=data.get("descripcion"),
                img=data.get("img"),
                status=data["status"],
            )
            db.session.add(producto)
            db.session.commit()
            return {"success": True, "producto": producto.to_dict()}, 201
        except Exception as e:
            db.session.rollback()
            return {"success": False, "message": str(e)}, 500
