from app.api.empleado_api import empleado_bp
from app.api.producto_api import producto_bp
from app.api.orden_api import orden_bp
from app.api.caja_api import caja_bp
from app.api.cierre_caja_api import cierre_caja_bp
from app.api.cliente_api import cliente_bp
from app.api.descuento_api import descuento_bp
from app.api.reporte_api import reporte_bp
from app.api.impuesto_api import impuesto_bp

blueprints = [
    empleado_bp,
    producto_bp,
    orden_bp,
    caja_bp,
    cierre_caja_bp,
    cliente_bp,
    descuento_bp,
    reporte_bp,
    impuesto_bp,
]
