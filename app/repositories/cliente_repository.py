from app.repositories.base_repository import BaseRepository
from app.models.cliente import Cliente
from sqlalchemy import or_


class ClienteRepository(BaseRepository[Cliente]):
    def __init__(self):
        super().__init__(Cliente)

    def buscar_por_correo(self, correo):
        """Busca un cliente por correo electrónico"""
        return self.session.query(Cliente).filter(Cliente.correo == correo).first()

    def buscar_por_nombre_o_correo(self, termino):
        """Busca clientes por nombre, correo o teléfono (búsqueda parcial)"""
        return (
            self.session.query(Cliente)
            .filter(
                or_(
                    Cliente.nombre.ilike(f"%{termino}%"),
                    Cliente.correo.ilike(f"%{termino}%"),
                    Cliente.telefono.ilike(f"%{termino}%"),
                )
            )
            .all()
        )

    def actualizar_puntos(self, cliente_id, puntos):
        """Actualiza los puntos de un cliente"""
        cliente = self.get_by_id(cliente_id)
        if cliente:
            cliente.puntos += puntos
            self.session.commit()
            return cliente
        return None

    def canjear_puntos(self, cliente_id, puntos_a_canjear):
        """Canjea puntos de un cliente (resta puntos)"""
        cliente = self.get_by_id(cliente_id)
        if cliente and cliente.puntos >= puntos_a_canjear:
            cliente.puntos -= puntos_a_canjear
            self.session.commit()
            return cliente
        return None

    def listar_activos(self):
        """Lista solo los clientes activos"""
        return self.session.query(Cliente).filter(Cliente.activo == True).all()

    def buscar_por_telefono(self, telefono):
        """Busca un cliente por teléfono exacto"""
        return self.session.query(Cliente).filter(Cliente.telefono == telefono).first()

    def obtener_historial_ordenes(self, cliente_id, fecha_inicio=None, fecha_fin=None):
        """Obtiene el historial de órdenes de un cliente con filtro de fechas opcional"""
        from app.models.orden import Orden
        from sqlalchemy import and_

        query = self.session.query(Orden).filter(Orden.cliente_id == cliente_id)

        if fecha_inicio:
            query = query.filter(Orden.fecha >= fecha_inicio)
        if fecha_fin:
            query = query.filter(Orden.fecha <= fecha_fin)

        return query.order_by(Orden.fecha.desc()).all()

    def obtener_estadisticas_cliente(self, cliente_id):
        """Calcula estadísticas completas de un cliente"""
        from app.models.orden import Orden
        from sqlalchemy import func as sa_func, case
        from sqlalchemy.dialects.postgresql import JSONB

        cliente = self.get_by_id(cliente_id)
        if not cliente:
            return None

        # Consulta de estadísticas básicas
        stats = (
            self.session.query(
                sa_func.count(Orden.id).label("total_ordenes"),
                sa_func.coalesce(sa_func.sum(Orden.total), 0).label("total_gastado"),
                sa_func.coalesce(sa_func.sum(Orden.puntos_utilizados), 0).label(
                    "total_puntos_canjeados"
                ),
                sa_func.coalesce(sa_func.avg(Orden.total), 0).label("orden_promedio"),
            )
            .filter(Orden.cliente_id == cliente_id)
            .first()
        )

        # Calcular total de descuentos aplicados del JSONB
        ordenes_con_descuento = (
            self.session.query(Orden)
            .filter(
                Orden.cliente_id == cliente_id,
                Orden.descuentos_aplicados.isnot(None),
            )
            .all()
        )

        total_descuentos = 0
        for orden in ordenes_con_descuento:
            if orden.descuentos_aplicados:
                for descuento in orden.descuentos_aplicados:
                    total_descuentos += descuento.get("monto_total_aplicado", 0)

        # Calcular puntos ganados históricos (5% de cada orden)
        ordenes = (
            self.session.query(Orden.total).filter(Orden.cliente_id == cliente_id).all()
        )

        total_puntos_ganados = sum(int(orden.total * 0.05) for orden in ordenes)

        return {
            "cliente": cliente.to_dict(),
            "total_ordenes": stats.total_ordenes or 0,
            "total_gastado": float(stats.total_gastado or 0),
            "total_puntos_ganados": total_puntos_ganados,
            "total_puntos_canjeados": int(stats.total_puntos_canjeados or 0),
            "orden_promedio": float(stats.orden_promedio or 0),
            "total_descuentos_aplicados": round(total_descuentos, 2),
            "puntos_actuales": cliente.puntos,
        }
