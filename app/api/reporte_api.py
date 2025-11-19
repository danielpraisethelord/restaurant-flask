from flask import Blueprint, request, jsonify
from app.services.reporte_service import ReporteService
from datetime import datetime, timedelta

reporte_bp = Blueprint("reporte", __name__, url_prefix="/api/reportes")
reporte_service = ReporteService()


@reporte_bp.route("/ventas", methods=["GET"])
def get_reporte_ventas():
    """
    GET /api/reportes/ventas?fecha_inicio=YYYY-MM-DD&fecha_fin=YYYY-MM-DD&empleado_id=1
    Obtiene reporte de ventas con desglose diario.
    """
    fecha_inicio = request.args.get("fecha_inicio")
    fecha_fin = request.args.get("fecha_fin")
    empleado_id = request.args.get("empleado_id", type=int)

    # Validar fechas
    if not fecha_inicio or not fecha_fin:
        return (
            jsonify(
                {
                    "success": False,
                    "message": "Se requieren fecha_inicio y fecha_fin",
                }
            ),
            400,
        )

    try:
        # Validar formato de fechas
        datetime.strptime(fecha_inicio, "%Y-%m-%d")
        datetime.strptime(fecha_fin, "%Y-%m-%d")
    except ValueError:
        return (
            jsonify(
                {
                    "success": False,
                    "message": "Formato de fecha inválido. Use YYYY-MM-DD",
                }
            ),
            400,
        )

    response = reporte_service.generar_reporte_ventas(
        fecha_inicio, fecha_fin, empleado_id
    )

    if response.get("success"):
        return jsonify(response), 200
    else:
        return jsonify(response), 500


@reporte_bp.route("/ganancias", methods=["GET"])
def get_reporte_ganancias():
    """
    GET /api/reportes/ganancias?fecha_inicio=YYYY-MM-DD&fecha_fin=YYYY-MM-DD&empleado_id=1
    Obtiene reporte de ganancias (ingresos - costos).
    """
    fecha_inicio = request.args.get("fecha_inicio")
    fecha_fin = request.args.get("fecha_fin")
    empleado_id = request.args.get("empleado_id", type=int)

    # Validar fechas
    if not fecha_inicio or not fecha_fin:
        return (
            jsonify(
                {
                    "success": False,
                    "message": "Se requieren fecha_inicio y fecha_fin",
                }
            ),
            400,
        )

    try:
        # Validar formato de fechas
        datetime.strptime(fecha_inicio, "%Y-%m-%d")
        datetime.strptime(fecha_fin, "%Y-%m-%d")
    except ValueError:
        return (
            jsonify(
                {
                    "success": False,
                    "message": "Formato de fecha inválido. Use YYYY-MM-DD",
                }
            ),
            400,
        )

    response = reporte_service.calcular_ganancias(fecha_inicio, fecha_fin, empleado_id)

    if response.get("success"):
        return jsonify(response), 200
    else:
        return jsonify(response), 500


@reporte_bp.route("/inversiones", methods=["GET"])
def get_reporte_inversiones():
    """
    GET /api/reportes/inversiones?fecha_inicio=YYYY-MM-DD&fecha_fin=YYYY-MM-DD&empleado_id=1
    Obtiene reporte de inversiones simuladas (costo × cantidad).
    """
    fecha_inicio = request.args.get("fecha_inicio")
    fecha_fin = request.args.get("fecha_fin")
    empleado_id = request.args.get("empleado_id", type=int)

    # Validar fechas
    if not fecha_inicio or not fecha_fin:
        return (
            jsonify(
                {
                    "success": False,
                    "message": "Se requieren fecha_inicio y fecha_fin",
                }
            ),
            400,
        )

    try:
        # Validar formato de fechas
        datetime.strptime(fecha_inicio, "%Y-%m-%d")
        datetime.strptime(fecha_fin, "%Y-%m-%d")
    except ValueError:
        return (
            jsonify(
                {
                    "success": False,
                    "message": "Formato de fecha inválido. Use YYYY-MM-DD",
                }
            ),
            400,
        )

    response = reporte_service.obtener_inversiones(fecha_inicio, fecha_fin, empleado_id)

    if response.get("success"):
        return jsonify(response), 200
    else:
        return jsonify(response), 500


@reporte_bp.route("/detalle-productos", methods=["GET"])
def get_productos_mas_vendidos():
    """
    GET /api/reportes/detalle-productos?fecha_inicio=YYYY-MM-DD&fecha_fin=YYYY-MM-DD&limite=10&empleado_id=1
    Obtiene los productos más vendidos en el período.
    """
    fecha_inicio = request.args.get("fecha_inicio")
    fecha_fin = request.args.get("fecha_fin")
    limite = request.args.get("limite", default=10, type=int)
    empleado_id = request.args.get("empleado_id", type=int)

    # Validar fechas
    if not fecha_inicio or not fecha_fin:
        return (
            jsonify(
                {
                    "success": False,
                    "message": "Se requieren fecha_inicio y fecha_fin",
                }
            ),
            400,
        )

    try:
        # Validar formato de fechas
        datetime.strptime(fecha_inicio, "%Y-%m-%d")
        datetime.strptime(fecha_fin, "%Y-%m-%d")
    except ValueError:
        return (
            jsonify(
                {
                    "success": False,
                    "message": "Formato de fecha inválido. Use YYYY-MM-DD",
                }
            ),
            400,
        )

    response = reporte_service.obtener_productos_mas_vendidos(
        fecha_inicio, fecha_fin, limite, empleado_id
    )

    if response.get("success"):
        return jsonify(response), 200
    else:
        return jsonify(response), 500


@reporte_bp.route("/general", methods=["GET"])
def get_reporte_general():
    """
    GET /api/reportes/general?fecha_inicio=YYYY-MM-DD&fecha_fin=YYYY-MM-DD&empleado_id=1
    Obtiene un reporte general consolidado con ventas, ganancias y productos.
    """
    fecha_inicio = request.args.get("fecha_inicio")
    fecha_fin = request.args.get("fecha_fin")
    empleado_id = request.args.get("empleado_id", type=int)

    # Validar fechas
    if not fecha_inicio or not fecha_fin:
        return (
            jsonify(
                {
                    "success": False,
                    "message": "Se requieren fecha_inicio y fecha_fin",
                }
            ),
            400,
        )

    try:
        # Validar formato de fechas
        datetime.strptime(fecha_inicio, "%Y-%m-%d")
        datetime.strptime(fecha_fin, "%Y-%m-%d")
    except ValueError:
        return (
            jsonify(
                {
                    "success": False,
                    "message": "Formato de fecha inválido. Use YYYY-MM-DD",
                }
            ),
            400,
        )

    # Obtener todos los datos
    ventas = reporte_service.generar_reporte_ventas(
        fecha_inicio, fecha_fin, empleado_id
    )
    ganancias = reporte_service.calcular_ganancias(fecha_inicio, fecha_fin, empleado_id)
    productos = reporte_service.obtener_productos_mas_vendidos(
        fecha_inicio, fecha_fin, 10, empleado_id
    )
    inversiones = reporte_service.obtener_inversiones(
        fecha_inicio, fecha_fin, empleado_id
    )

    # Consolidar respuesta
    if all(
        [
            ventas.get("success"),
            ganancias.get("success"),
            productos.get("success"),
            inversiones.get("success"),
        ]
    ):
        response = {
            "success": True,
            "fecha_inicio": fecha_inicio,
            "fecha_fin": fecha_fin,
            "ventas": ventas,
            "ganancias": ganancias,
            "productos_mas_vendidos": productos,
            "inversiones": inversiones,
        }
        return jsonify(response), 200
    else:
        return (
            jsonify(
                {
                    "success": False,
                    "message": "Error al generar reporte general",
                }
            ),
            500,
        )


@reporte_bp.route("/estadisticas/empleados", methods=["GET"])
def get_estadisticas_empleados():
    """
    GET /api/reportes/estadisticas/empleados?fecha_inicio=YYYY-MM-DD&fecha_fin=YYYY-MM-DD
    Obtiene estadísticas de ventas agrupadas por empleado.
    """
    fecha_inicio = request.args.get("fecha_inicio")
    fecha_fin = request.args.get("fecha_fin")

    # Validar fechas
    if not fecha_inicio or not fecha_fin:
        return (
            jsonify(
                {
                    "success": False,
                    "message": "Se requieren fecha_inicio y fecha_fin",
                }
            ),
            400,
        )

    try:
        # Validar formato de fechas
        datetime.strptime(fecha_inicio, "%Y-%m-%d")
        datetime.strptime(fecha_fin, "%Y-%m-%d")
    except ValueError:
        return (
            jsonify(
                {
                    "success": False,
                    "message": "Formato de fecha inválido. Use YYYY-MM-DD",
                }
            ),
            400,
        )

    response = reporte_service.obtener_ventas_por_empleado(fecha_inicio, fecha_fin)

    if response.get("success"):
        return jsonify(response), 200
    else:
        return jsonify(response), 500
