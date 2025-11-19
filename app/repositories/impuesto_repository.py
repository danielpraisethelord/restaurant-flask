from app.repositories.base_repository import BaseRepository
from app.models.impuesto import Impuesto, AplicacionEnum
from app.database import db


class ImpuestoRepository(BaseRepository):
    """Repositorio para operaciones CRUD de impuestos"""

    def __init__(self):
        super().__init__(Impuesto)

    def get_activos(self):
        """
        Obtiene todos los impuestos activos.
        
        Returns:
            list: Lista de impuestos activos
        """
        try:
            return db.session.query(Impuesto).filter(Impuesto.activo == True).all()
        except Exception as e:
            print(f"Error obteniendo impuestos activos: {str(e)}")
            return []

    def get_by_aplicacion(self, aplicacion, referencia=None):
        """
        Obtiene impuestos por tipo de aplicación.
        
        Args:
            aplicacion (str): Tipo de aplicación ('global', 'producto', 'categoria')
            referencia (int|str): ID del producto o nombre de categoría según aplicación
            
        Returns:
            list: Lista de impuestos que coinciden
        """
        try:
            query = db.session.query(Impuesto).filter(
                Impuesto.activo == True,
                Impuesto.aplicacion == AplicacionEnum(aplicacion)
            )
            
            if aplicacion == 'producto' and referencia:
                query = query.filter(Impuesto.producto_id == referencia)
            elif aplicacion == 'categoria' and referencia:
                query = query.filter(Impuesto.categoria == referencia)
            
            return query.all()
        except Exception as e:
            print(f"Error obteniendo impuestos por aplicación: {str(e)}")
            return []

    def get_globales_activos(self):
        """
        Obtiene todos los impuestos globales activos.
        
        Returns:
            list: Lista de impuestos globales activos
        """
        return self.get_by_aplicacion('global')

    def get_por_categoria(self, categoria):
        """
        Obtiene impuestos activos para una categoría específica.
        
        Args:
            categoria (str): Nombre de la categoría
            
        Returns:
            list: Lista de impuestos para la categoría
        """
        return self.get_by_aplicacion('categoria', categoria)

    def get_por_producto(self, producto_id):
        """
        Obtiene impuestos activos para un producto específico.
        
        Args:
            producto_id (int): ID del producto
            
        Returns:
            list: Lista de impuestos para el producto
        """
        return self.get_by_aplicacion('producto', producto_id)

    def activar(self, impuesto_id):
        """
        Activa un impuesto.
        
        Args:
            impuesto_id (int): ID del impuesto
            
        Returns:
            Impuesto: Impuesto actualizado o None si hay error
        """
        try:
            impuesto = self.get_by_id(impuesto_id)
            if impuesto:
                impuesto.activo = True
                db.session.commit()
                return impuesto
            return None
        except Exception as e:
            print(f"Error activando impuesto: {str(e)}")
            db.session.rollback()
            return None

    def desactivar(self, impuesto_id):
        """
        Desactiva un impuesto.
        
        Args:
            impuesto_id (int): ID del impuesto
            
        Returns:
            Impuesto: Impuesto actualizado o None si hay error
        """
        try:
            impuesto = self.get_by_id(impuesto_id)
            if impuesto:
                impuesto.activo = False
                db.session.commit()
                return impuesto
            return None
        except Exception as e:
            print(f"Error desactivando impuesto: {str(e)}")
            db.session.rollback()
            return None
