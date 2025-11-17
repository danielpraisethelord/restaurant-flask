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
