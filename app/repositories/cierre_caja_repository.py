from app.repositories.base_repository import BaseRepository
from app.models.cierre_caja import CierreCaja


class CierreCajaRepository(BaseRepository[CierreCaja]):
    def __init__(self):
        super().__init__(CierreCaja)

    def create_cierre(self, empleado, monto_inicial, monto_final, ordenes):
        cierre = CierreCaja(
            empleado=empleado,
            monto_inicial=monto_inicial,
            monto_final=monto_final,
            ordenes=ordenes,
        )
        self.session.add(cierre)
        self.session.commit()
        return cierre
