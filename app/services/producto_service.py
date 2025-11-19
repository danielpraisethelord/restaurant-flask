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

    def obtener_por_id(self, producto_id):
        producto = self.repo.get_by_id(producto_id)
        if not producto:
            return {"success": False, "message": "Producto no encontrado"}, 404
        return {"success": True, "producto": producto.to_dict()}, 200

    def actualizar(self, producto_id, data):
        try:
            producto = self.repo.get_by_id(producto_id)
            if not producto:
                return {"success": False, "message": "Producto no encontrado"}, 404

            # Actualizar solo los campos proporcionados
            if "categoria" in data:
                producto.categoria = data["categoria"]
            if "nombre" in data:
                producto.nombre = data["nombre"]
            if "costo" in data:
                producto.costo = data["costo"]
            if "precio" in data:
                producto.precio = data["precio"]
            if "descripcion" in data:
                producto.descripcion = data["descripcion"]
            if "img" in data:
                producto.img = data["img"]
            if "status" in data:
                producto.status = data["status"]

            db.session.commit()
            return {"success": True, "producto": producto.to_dict()}, 200
        except Exception as e:
            db.session.rollback()
            return {"success": False, "message": str(e)}, 500

    def eliminar(self, producto_id):
        try:
            producto = self.repo.get_by_id(producto_id)
            if not producto:
                return {"success": False, "message": "Producto no encontrado"}, 404

            db.session.delete(producto)
            db.session.commit()
            return {"success": True, "message": "Producto eliminado correctamente"}, 200
        except Exception as e:
            db.session.rollback()
            return {"success": False, "message": str(e)}, 500

    def duplicar(self, producto_id):
        try:
            producto_original = self.repo.get_by_id(producto_id)
            if not producto_original:
                return {"success": False, "message": "Producto no encontrado"}, 404

            # Crear copia con nombre modificado
            producto_nuevo = Producto(
                categoria=producto_original.categoria,
                nombre=f"Copia de {producto_original.nombre}",
                costo=producto_original.costo,
                precio=producto_original.precio,
                descripcion=producto_original.descripcion,
                img=producto_original.img,
                status=producto_original.status,
            )

            db.session.add(producto_nuevo)
            db.session.commit()
            return {"success": True, "producto": producto_nuevo.to_dict()}, 201
        except Exception as e:
            db.session.rollback()
            return {"success": False, "message": str(e)}, 500
