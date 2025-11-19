from app.repositories.impuesto_repository import ImpuestoRepository
from app.repositories.producto_repository import ProductoRepository


class ImpuestoService:
    """
    Servicio para gestión de impuestos y cálculo en órdenes.
    
    Implementa la lógica de negocio para:
    - Calcular impuestos aplicables a productos
    - Gestionar configuración de impuestos
    - Aplicar impuestos según reglas de negocio
    """

    def __init__(self):
        self.repo = ImpuestoRepository()
        self.producto_repo = ProductoRepository()

    def calcular_impuestos(self, productos):
        """
        Calcula impuestos para una lista de productos.
        
        Orden de prioridad:
        1. Impuestos globales (aplican a todos)
        2. Impuestos por categoría
        3. Impuestos por producto específico
        
        Args:
            productos (list): Lista de diccionarios con:
                - producto_id: ID del producto
                - cantidad: Cantidad
                - precio_con_descuento: Precio unitario ya con descuentos aplicados
                - categoria: Categoría del producto
        
        Returns:
            dict: {
                "impuestos": [{"id": 1, "nombre": "IVA", "porcentaje": 16.0, "monto": 45.50}],
                "total_impuestos": 45.50,
                "desglose": {...}  # Desglose detallado por producto
            }
        """
        try:
            # Obtener todos los impuestos activos
            impuestos_globales = self.repo.get_globales_activos()
            
            # Diccionario para acumular impuestos por tipo
            impuestos_map = {}
            desglose_productos = []
            
            for item in productos:
                producto_id = item.get('producto_id')
                cantidad = item.get('cantidad', 1)
                precio_con_descuento = item.get('precio_con_descuento', 0)
                categoria = item.get('categoria', '')
                
                # Base imponible: precio con descuento * cantidad
                base_imponible = precio_con_descuento * cantidad
                
                # Obtener impuestos aplicables a este producto
                impuestos_aplicables = []
                
                # 1. Impuestos globales
                impuestos_aplicables.extend(impuestos_globales)
                
                # 2. Impuestos por categoría
                if categoria:
                    impuestos_categoria = self.repo.get_por_categoria(categoria)
                    impuestos_aplicables.extend(impuestos_categoria)
                
                # 3. Impuestos por producto específico
                impuestos_producto = self.repo.get_por_producto(producto_id)
                impuestos_aplicables.extend(impuestos_producto)
                
                # Calcular monto de cada impuesto
                impuestos_producto_detalle = []
                for impuesto in impuestos_aplicables:
                    monto = base_imponible * (impuesto.porcentaje / 100)
                    
                    # Acumular en el map general
                    key = f"{impuesto.id}_{impuesto.nombre}"
                    if key not in impuestos_map:
                        impuestos_map[key] = {
                            "id": impuesto.id,
                            "nombre": impuesto.nombre,
                            "porcentaje": float(impuesto.porcentaje),
                            "monto": 0
                        }
                    impuestos_map[key]["monto"] += monto
                    
                    impuestos_producto_detalle.append({
                        "nombre": impuesto.nombre,
                        "porcentaje": float(impuesto.porcentaje),
                        "monto": monto
                    })
                
                desglose_productos.append({
                    "producto_id": producto_id,
                    "base_imponible": base_imponible,
                    "impuestos": impuestos_producto_detalle
                })
            
            # Convertir map a lista
            impuestos_lista = list(impuestos_map.values())
            
            # Calcular total de impuestos
            total_impuestos = sum(imp["monto"] for imp in impuestos_lista)
            
            return {
                "impuestos": impuestos_lista,
                "total_impuestos": total_impuestos,
                "desglose": desglose_productos
            }
            
        except Exception as e:
            print(f"Error calculando impuestos: {str(e)}")
            import traceback
            traceback.print_exc()
            return {
                "impuestos": [],
                "total_impuestos": 0,
                "desglose": []
            }

    def obtener_impuestos_producto(self, producto_id, categoria):
        """
        Obtiene todos los impuestos aplicables a un producto.
        
        Args:
            producto_id (int): ID del producto
            categoria (str): Categoría del producto
            
        Returns:
            list: Lista de impuestos aplicables
        """
        try:
            impuestos = []
            
            # Globales
            impuestos.extend(self.repo.get_globales_activos())
            
            # Por categoría
            if categoria:
                impuestos.extend(self.repo.get_por_categoria(categoria))
            
            # Por producto
            impuestos.extend(self.repo.get_por_producto(producto_id))
            
            return impuestos
        except Exception as e:
            print(f"Error obteniendo impuestos de producto: {str(e)}")
            return []

    def crear_impuesto(self, nombre, porcentaje, aplicacion, producto_id=None, categoria=None, activo=True):
        """
        Crea un nuevo impuesto.
        
        Args:
            nombre (str): Nombre del impuesto
            porcentaje (float): Porcentaje (0-100)
            aplicacion (str): Tipo de aplicación ('global', 'producto', 'categoria')
            producto_id (int, optional): ID del producto si aplicacion='producto'
            categoria (str, optional): Nombre de categoría si aplicacion='categoria'
            activo (bool): Si el impuesto está activo
            
        Returns:
            Impuesto: Impuesto creado o None si hay error
        """
        try:
            from app.models.impuesto import AplicacionEnum
            
            # Validaciones
            if porcentaje < 0 or porcentaje > 100:
                raise ValueError("El porcentaje debe estar entre 0 y 100")
            
            if aplicacion == 'producto' and not producto_id:
                raise ValueError("Se requiere producto_id para aplicación por producto")
            
            if aplicacion == 'categoria' and not categoria:
                raise ValueError("Se requiere categoria para aplicación por categoría")
            
            # Crear impuesto usando kwargs (BaseRepository.create espera **kwargs)
            return self.repo.create(
                nombre=nombre,
                porcentaje=porcentaje,
                aplicacion=AplicacionEnum(aplicacion),
                producto_id=producto_id,
                categoria=categoria,
                activo=activo
            )
        except Exception as e:
            print(f"Error creando impuesto: {str(e)}")
            import traceback
            traceback.print_exc()
            return None

    def actualizar_impuesto(self, impuesto_id, **kwargs):
        """
        Actualiza un impuesto existente.
        
        Args:
            impuesto_id (int): ID del impuesto
            **kwargs: Campos a actualizar
            
        Returns:
            Impuesto: Impuesto actualizado o None si hay error
        """
        try:
            impuesto = self.repo.get_by_id(impuesto_id)
            if not impuesto:
                return None
            
            # Validar porcentaje si se actualiza
            if 'porcentaje' in kwargs:
                porcentaje = kwargs['porcentaje']
                if porcentaje < 0 or porcentaje > 100:
                    raise ValueError("El porcentaje debe estar entre 0 y 100")
            
            return self.repo.update(impuesto_id, **kwargs)
        except Exception as e:
            print(f"Error actualizando impuesto: {str(e)}")
            return None

    def eliminar_impuesto(self, impuesto_id):
        """
        Elimina un impuesto.
        
        Args:
            impuesto_id (int): ID del impuesto
            
        Returns:
            bool: True si se eliminó correctamente
        """
        try:
            return self.repo.delete(impuesto_id)
        except Exception as e:
            print(f"Error eliminando impuesto: {str(e)}")
            return False

    def listar_todos(self):
        """
        Lista todos los impuestos.
        
        Returns:
            list: Lista de todos los impuestos
        """
        return self.repo.get_all()

    def listar_activos(self):
        """
        Lista solo los impuestos activos.
        
        Returns:
            list: Lista de impuestos activos
        """
        return self.repo.get_activos()

    def activar(self, impuesto_id):
        """
        Activa un impuesto.
        
        Args:
            impuesto_id (int): ID del impuesto
            
        Returns:
            Impuesto: Impuesto actualizado
        """
        return self.repo.activar(impuesto_id)

    def desactivar(self, impuesto_id):
        """
        Desactiva un impuesto.
        
        Args:
            impuesto_id (int): ID del impuesto
            
        Returns:
            Impuesto: Impuesto actualizado
        """
        return self.repo.desactivar(impuesto_id)
