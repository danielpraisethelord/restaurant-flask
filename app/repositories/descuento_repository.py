from app.repositories.base_repository import BaseRepository
from app.models.descuento import Descuento
from datetime import datetime
from sqlalchemy import and_
from datetime import timezone


class DescuentoRepository(BaseRepository[Descuento]):
    def __init__(self):
        super().__init__(Descuento)

    def obtener_descuentos_activos(self):
        """
        Obtiene todos los descuentos activos y vigentes.
        """
        ahora = datetime.now(timezone.utc)
        return (
            self.session.query(Descuento)
            .filter(
                and_(
                    Descuento.activo == True,
                    Descuento.fecha_inicio <= ahora,
                    Descuento.fecha_fin >= ahora,
                )
            )
            .all()
        )

    def obtener_descuentos_globales_activos(self):
        """
        Obtiene descuentos globales activos y vigentes.
        """
        from app.models.descuento import AplicableAEnum

        ahora = datetime.now()
        return (
            self.session.query(Descuento)
            .filter(
                and_(
                    Descuento.activo == True,
                    Descuento.aplicable_a == AplicableAEnum.GLOBAL,
                    Descuento.fecha_inicio <= ahora,
                    Descuento.fecha_fin >= ahora,
                )
            )
            .all()
        )

    def obtener_descuentos_por_categoria(self, categoria):
        """
        Obtiene descuentos activos para una categoría específica.
        """
        from app.models.descuento import AplicableAEnum

        ahora = datetime.now()
        return (
            self.session.query(Descuento)
            .filter(
                and_(
                    Descuento.activo == True,
                    Descuento.aplicable_a == AplicableAEnum.CATEGORIA,
                    Descuento.categoria == categoria,
                    Descuento.fecha_inicio <= ahora,
                    Descuento.fecha_fin >= ahora,
                )
            )
            .all()
        )

    def obtener_descuentos_por_producto(self, producto_id):
        """
        Obtiene descuentos activos para un producto específico.
        """
        from app.models.descuento import AplicableAEnum

        ahora = datetime.now()
        return (
            self.session.query(Descuento)
            .filter(
                and_(
                    Descuento.activo == True,
                    Descuento.aplicable_a == AplicableAEnum.PRODUCTO,
                    Descuento.producto_id == producto_id,
                    Descuento.fecha_inicio <= ahora,
                    Descuento.fecha_fin >= ahora,
                )
            )
            .all()
        )

    def crear_descuento(
        self,
        nombre,
        tipo,
        valor,
        aplicable_a,
        fecha_inicio,
        fecha_fin,
        descripcion=None,
        categoria=None,
        producto_id=None,
        activo=True,
    ):
        """
        Crea un nuevo descuento.
        """
        descuento = Descuento(
            nombre=nombre,
            descripcion=descripcion,
            tipo=tipo,
            valor=valor,
            aplicable_a=aplicable_a,
            categoria=categoria,
            producto_id=producto_id,
            fecha_inicio=fecha_inicio,
            fecha_fin=fecha_fin,
            activo=activo,
        )
        self.session.add(descuento)
        self.session.commit()
        return descuento

    def actualizar_descuento(self, descuento_id, **kwargs):
        """
        Actualiza un descuento existente.
        """
        descuento = self.get_by_id(descuento_id)
        if not descuento:
            return None

        for key, value in kwargs.items():
            if hasattr(descuento, key):
                setattr(descuento, key, value)

        self.session.commit()
        return descuento

    def activar_descuento(self, descuento_id):
        """
        Activa un descuento.
        """
        descuento = self.get_by_id(descuento_id)
        if descuento:
            descuento.activo = True
            self.session.commit()
        return descuento

    def desactivar_descuento(self, descuento_id):
        """
        Desactiva un descuento.
        """
        descuento = self.get_by_id(descuento_id)
        if descuento:
            descuento.activo = False
            self.session.commit()
        return descuento

    def obtener_todos_descuentos(self):
        """
        Obtiene todos los descuentos (activos e inactivos).
        """
        return self.session.query(Descuento).order_by(Descuento.id.desc()).all()

    def obtener_descuento_por_id(self, descuento_id):
        """
        Obtiene un descuento por su ID.
        """
        return self.get_by_id(descuento_id)
