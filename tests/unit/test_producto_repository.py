import pytest
from app.repositories.producto_repository import ProductoRepository
from app.models.producto import Producto, StatusEnum
from app.database import db


@pytest.fixture
def producto():
    producto = Producto(
        categoria="Bebidas",
        nombre="Agua",
        costo=5.0,
        precio=10.0,
        status=StatusEnum.DISPONIBLE,
    )
    db.session.add(producto)
    db.session.commit()
    yield producto
    db.session.delete(producto)
    db.session.commit()


def test_get_by_categoria(producto):
    repo = ProductoRepository()
    results = repo.get_by_categoria("Bebidas")
    assert any(p.nombre == "Agua" for p in results)
