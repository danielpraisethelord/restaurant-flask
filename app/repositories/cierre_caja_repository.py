from app.repositories.base_repository import BaseRepository
from app.models.cierre_caja import CierreCaja


class CierreCajaRepository(BaseRepository[CierreCaja]):
    def __init__(self):
        super().__init__(CierreCaja)

    def create_cierre(
        self, empleado, monto_inicial, monto_final, total_ordenes, session_id
    ):
        print(f"📝 Repository - Creando objeto CierreCaja")
        print(f"   empleado={empleado}, monto_inicial={monto_inicial}, monto_final={monto_final}")
        print(f"   total_ordenes={total_ordenes}, session_id={session_id}")
        
        cierre = CierreCaja(
            empleado=empleado,
            monto_inicial=monto_inicial,
            monto_final=monto_final,
            total_ordenes=total_ordenes,
            session_id=session_id,
        )
        print(f"✅ Objeto CierreCaja creado: {cierre}")
        
        self.session.add(cierre)
        print(f"✅ Objeto agregado a la sesión")
        
        self.session.flush()  # Flush para obtener el ID sin hacer commit
        print(f"✅ Flush completado - ID generado: {cierre.id}")
        
        return cierre
