from .empleado_api import empleado_bp
from .producto_api import producto_bp
from .caja_api import caja_bp
from .orden_api import orden_bp
from .cierre_caja_api import cierre_caja_bp
from .cliente_api import cliente_bp

blueprints = [empleado_bp, producto_bp, caja_bp, orden_bp, cierre_caja_bp, cliente_bp]
