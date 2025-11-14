import pytest
from app.repositories.empleado_repository import EmpleadoRepository
from app.models.empleado import Empleado, RolEnum
from app.database import db


@pytest.fixture
def empleado():
    empleado = Empleado(nombre="Test", rol=RolEnum.CAJERO, codigo="9999")
    db.session.add(empleado)
    db.session.commit()
    yield empleado
    db.session.delete(empleado)
    db.session.commit()


def test_get_by_codigo(empleado):
    repo = EmpleadoRepository()
    result = repo.get_by_codigo("9999")
    assert result is not None
    assert result.codigo == "9999"
