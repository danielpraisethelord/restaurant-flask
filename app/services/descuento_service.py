from app.repositories.descuento_repository import DescuentoRepository
from app.models.descuento import Descuento, TipoDescuentoEnum, AplicableAEnum
from datetime import datetime
from typing import List, Dict, Optional


class DescuentoService:
    def __init__(self):
        self.descuento_repository = DescuentoRepository()

    def obtener_descuentos_activos(self):
        """
        Obtiene todos los descuentos activos y vigentes.
        """
        descuentos = self.descuento_repository.obtener_descuentos_activos()
        return [d.to_dict() for d in descuentos]

    def obtener_todos_descuentos(self):
        """
        Obtiene todos los descuentos (activos e inactivos).
        """
        descuentos = self.descuento_repository.get_all()
        return [d.to_dict() for d in descuentos]

    def obtener_descuento_por_id(self, descuento_id):
        """
        Obtiene un descuento por su ID.
        """
        descuento = self.descuento_repository.get_by_id(descuento_id)
        return descuento.to_dict() if descuento else None

    def calcular_descuentos_aplicables(self, productos: List[Dict]) -> Dict:
        """
        Calcula los descuentos aplicables a una lista de productos.
        Retorna un diccionario con el total de descuento y detalles por producto.

        Args:
            productos: Lista de dicts con estructura: {
                'id': int,
                'nombre': str,
                'precio': float,
                'cantidad': int,
                'categoria': str
            }

        Returns:
            {
                'total_descuento': float,
                'descuentos_aplicados': [
                    {
                        'producto_id': int,
                        'producto_nombre': str,
                        'descuento_nombre': str,
                        'monto_descuento': float,
                        'tipo': str
                    }
                ]
            }
        """
        # Obtener descuentos globales activos
        descuentos_globales = (
            self.descuento_repository.obtener_descuentos_globales_activos()
        )

        total_descuento = 0
        descuentos_aplicados = []

        for producto in productos:
            producto_id = producto["id"]
            precio_unitario = float(producto["precio"])
            cantidad = int(producto["cantidad"])
            categoria = producto.get("categoria")

            # Buscar descuentos específicos del producto
            descuentos_producto = (
                self.descuento_repository.obtener_descuentos_por_producto(producto_id)
            )

            # Buscar descuentos por categoría
            descuentos_categoria = []
            if categoria:
                descuentos_categoria = (
                    self.descuento_repository.obtener_descuentos_por_categoria(
                        categoria
                    )
                )

            # Prioridad: Producto > Categoría > Global
            descuento_a_aplicar = None

            if descuentos_producto:
                # Tomar el descuento con mayor valor
                descuento_a_aplicar = max(
                    descuentos_producto,
                    key=lambda d: d.calcular_monto_descuento(precio_unitario),
                )
            elif descuentos_categoria:
                descuento_a_aplicar = max(
                    descuentos_categoria,
                    key=lambda d: d.calcular_monto_descuento(precio_unitario),
                )
            elif descuentos_globales:
                descuento_a_aplicar = max(
                    descuentos_globales,
                    key=lambda d: d.calcular_monto_descuento(precio_unitario),
                )

            # Aplicar el descuento
            if descuento_a_aplicar:
                monto_descuento_unitario = descuento_a_aplicar.calcular_monto_descuento(
                    precio_unitario
                )
                monto_descuento_total = monto_descuento_unitario * cantidad

                total_descuento += monto_descuento_total

                descuentos_aplicados.append(
                    {
                        "producto_id": producto_id,
                        "producto_nombre": producto["nombre"],
                        "descuento_id": descuento_a_aplicar.id,
                        "descuento_nombre": descuento_a_aplicar.nombre,
                        "monto_descuento_unitario": round(monto_descuento_unitario, 2),
                        "monto_descuento_total": round(monto_descuento_total, 2),
                        "cantidad": cantidad,
                        "tipo": descuento_a_aplicar.tipo.value,
                        "valor": float(descuento_a_aplicar.valor),
                    }
                )

        return {
            "total_descuento": round(total_descuento, 2),
            "descuentos_aplicados": descuentos_aplicados,
        }

    def crear_descuento(self, datos: Dict) -> Optional[Dict]:
        """
        Crea un nuevo descuento con validaciones.
        """
        # Validar fechas
        try:
            fecha_inicio = datetime.fromisoformat(datos["fecha_inicio"])
            fecha_fin = datetime.fromisoformat(datos["fecha_fin"])

            if fecha_fin < fecha_inicio:
                raise ValueError(
                    "La fecha de fin debe ser posterior a la fecha de inicio"
                )
        except (KeyError, ValueError) as e:
            raise ValueError(f"Error en las fechas: {str(e)}")

        # Validar tipo y valor
        tipo = TipoDescuentoEnum(datos["tipo"])
        valor = float(datos["valor"])

        if tipo == TipoDescuentoEnum.PORCENTAJE and (valor < 0 or valor > 100):
            raise ValueError("El porcentaje debe estar entre 0 y 100")

        if tipo == TipoDescuentoEnum.MONTO_FIJO and valor < 0:
            raise ValueError("El monto fijo debe ser mayor o igual a 0")

        # Validar aplicable_a y campos relacionados
        aplicable_a = AplicableAEnum(datos["aplicable_a"])
        categoria = datos.get("categoria")
        producto_id = datos.get("producto_id")

        if aplicable_a == AplicableAEnum.CATEGORIA and not categoria:
            raise ValueError(
                "Debe especificar una categoría para descuentos de tipo CATEGORIA"
            )

        if aplicable_a == AplicableAEnum.PRODUCTO and not producto_id:
            raise ValueError(
                "Debe especificar un producto para descuentos de tipo PRODUCTO"
            )

        # Crear el descuento
        descuento = self.descuento_repository.crear_descuento(
            nombre=datos["nombre"],
            descripcion=datos.get("descripcion"),
            tipo=tipo,
            valor=valor,
            aplicable_a=aplicable_a,
            categoria=categoria,
            producto_id=producto_id,
            fecha_inicio=fecha_inicio,
            fecha_fin=fecha_fin,
            activo=datos.get("activo", True),
        )

        return descuento.to_dict() if descuento else None

    def actualizar_descuento(self, descuento_id: int, datos: Dict) -> Optional[Dict]:
        """
        Actualiza un descuento existente.
        """
        # Validar fechas si se proporcionan
        if "fecha_inicio" in datos or "fecha_fin" in datos:
            descuento_actual = self.descuento_repository.get_by_id(descuento_id)
            if not descuento_actual:
                return None

            fecha_inicio = (
                datetime.fromisoformat(datos["fecha_inicio"])
                if "fecha_inicio" in datos
                else descuento_actual.fecha_inicio
            )
            fecha_fin = (
                datetime.fromisoformat(datos["fecha_fin"])
                if "fecha_fin" in datos
                else descuento_actual.fecha_fin
            )

            if fecha_fin < fecha_inicio:
                raise ValueError(
                    "La fecha de fin debe ser posterior a la fecha de inicio"
                )

            datos["fecha_inicio"] = fecha_inicio
            datos["fecha_fin"] = fecha_fin

        # Validar tipo y valor si se proporcionan
        if "tipo" in datos and "valor" in datos:
            tipo = TipoDescuentoEnum(datos["tipo"])
            valor = float(datos["valor"])

            if tipo == TipoDescuentoEnum.PORCENTAJE and (valor < 0 or valor > 100):
                raise ValueError("El porcentaje debe estar entre 0 y 100")

            if tipo == TipoDescuentoEnum.MONTO_FIJO and valor < 0:
                raise ValueError("El monto fijo debe ser mayor o igual a 0")

            datos["tipo"] = tipo

        # Actualizar
        descuento = self.descuento_repository.actualizar_descuento(
            descuento_id, **datos
        )
        return descuento.to_dict() if descuento else None

    def activar_descuento(self, descuento_id: int) -> Optional[Dict]:
        """
        Activa un descuento.
        """
        descuento = self.descuento_repository.activar_descuento(descuento_id)
        return descuento.to_dict() if descuento else None

    def desactivar_descuento(self, descuento_id: int) -> Optional[Dict]:
        """
        Desactiva un descuento.
        """
        descuento = self.descuento_repository.desactivar_descuento(descuento_id)
        return descuento.to_dict() if descuento else None

    def eliminar_descuento(self, descuento_id: int) -> bool:
        """
        Elimina un descuento (soft delete desactivándolo).
        """
        return self.desactivar_descuento(descuento_id) is not None

    # def obtener_todos_descuentos(self) -> List[Dict]:
    #     """
    #     Obtiene todos los descuentos (activos e inactivos).
    #     """
    #     descuentos = self.descuento_repository.obtener_todos_descuentos()
    #     return [d.to_dict() for d in descuentos]

    # def obtener_descuento_por_id(self, descuento_id: int) -> Optional[Dict]:
    #     """
    #     Obtiene un descuento por su ID.
    #     """
    #     descuento = self.descuento_repository.obtener_descuento_por_id(descuento_id)
    #     return descuento.to_dict() if descuento else None

    def cambiar_estado(self, descuento_id: int, activo: bool) -> Optional[Dict]:
        """
        Cambia el estado activo/inactivo de un descuento.
        """
        if activo:
            return self.activar_descuento(descuento_id)
        else:
            return self.desactivar_descuento(descuento_id)
