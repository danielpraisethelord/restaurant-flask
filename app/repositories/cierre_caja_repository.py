from app.repositories.base_repository import BaseRepository
from app.models.cierre_caja import CierreCaja


class CierreCajaRepository(BaseRepository[CierreCaja]):
    def __init__(self):
        super().__init__(CierreCaja)

    def create_cierre(
        self, empleado, monto_inicial, monto_final, total_ordenes, session_id
    ):
        cierre = CierreCaja(
            empleado=empleado,
            monto_inicial=monto_inicial,
            monto_final=monto_final,
            total_ordenes=total_ordenes,
            session_id=session_id,
        )
        self.session.add(cierre)
        self.session.commit()
        return cierre
