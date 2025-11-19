from flask import Blueprint, request, jsonify
from app.services.orden_service import OrdenService
from app.schemas.orden_schema import OrdenSchema
from marshmallow import ValidationError

orden_bp = Blueprint("orden", __name__, url_prefix="/api")
orden_service = OrdenService()


@orden_bp.route("/ordenes", methods=["POST"])
def crear_orden():
    data = request.get_json()
    schema = OrdenSchema()
    try:
        valid_data = schema.load(data)
    except ValidationError as err:
        return jsonify({"success": False, "errors": err.messages}), 400
    response, status = orden_service.crear_orden(
        valid_data["productos"], valid_data.get("cliente_id")
    )
    return jsonify(response), status


@orden_bp.route("/ordenes", methods=["GET"])
def listar_ordenes():
    response, status = orden_service.listar_ordenes()
    return jsonify(response), status


@orden_bp.route("/ordenes/<int:idx>/pagar", methods=["POST"])
def pagar_orden(idx):
    data = request.get_json()
    pago = float(data.get("pago", 0))
    cliente_id = data.get("cliente_id", None)
    puntos_a_usar = int(data.get("puntos_a_usar", 0))
    response, status = orden_service.pagar_orden(idx, pago, cliente_id, puntos_a_usar)
    return jsonify(response), status


@orden_bp.route("/cierre-caja", methods=["POST"])
def post_cierre_caja():
    data = request.get_json()
    response, status = orden_service.cierre_caja(
        data.get("monto_inicial", 0),
        data.get("monto_final", 0),
        data.get("ordenes", []),
    )
    return jsonify(response), status


@orden_bp.route("/ordenes/<int:orden_id>/detalle", methods=["GET"])
def obtener_detalle_orden(orden_id):
    """Obtiene el detalle completo de una orden para formato ticket"""
    from app.models.orden import Orden
    from app.models.cliente import Cliente
    from app.database import db

    orden = db.session.query(Orden).filter(Orden.id == orden_id).first()

    if not orden:
        return jsonify({"success": False, "message": "Orden no encontrada"}), 404

    # Incluir información completa del cliente si existe
    cliente_info = None
    if orden.cliente_id:
        cliente = (
            db.session.query(Cliente).filter(Cliente.id == orden.cliente_id).first()
        )
        if cliente:
            cliente_info = cliente.to_dict()

    # Incluir información completa de productos
    orden_dict = orden.to_dict(include_producto_info=True)
    orden_dict["cliente"] = cliente_info

    return jsonify({"success": True, "orden": orden_dict}), 200


# ===== Endpoints para Cocina =====

@orden_bp.route("/ordenes/pendientes", methods=["GET"])
def get_ordenes_pendientes():
    """
    Obtiene órdenes pendientes para dashboard de cocina.
    Accesible por cocinero, gerente y administrador.
    """
    from flask import session
    empleado_rol = session.get("empleado_rol")
    
    if empleado_rol not in ["cocinero", "gerente", "administrador"]:
        return jsonify({
            "success": False,
            "message": "Sin permisos para esta operación"
        }), 403
    
    ordenes = orden_service.obtener_pendientes()
    return jsonify({"success": True, "ordenes": ordenes}), 200


@orden_bp.route("/ordenes/<int:orden_id>/estado", methods=["PUT"])
def actualizar_estado_orden(orden_id):
    """
    Actualiza el estado de cocina de una orden.
    Accesible por cocinero, gerente y administrador.
    """
    from flask import session
    empleado_rol = session.get("empleado_rol")
    
    if empleado_rol not in ["cocinero", "gerente", "administrador"]:
        return jsonify({
            "success": False,
            "message": "Sin permisos para esta operación"
        }), 403
    
    data = request.get_json()
    nuevo_estado = data.get("estado_cocina")
    
    if not nuevo_estado:
        return jsonify({
            "success": False,
            "message": "Campo estado_cocina es requerido"
        }), 400
    
    # Validar que sea un estado válido
    estados_validos = ["pendiente", "en_preparacion", "lista", "entregada"]
    if nuevo_estado not in estados_validos:
        return jsonify({
            "success": False,
            "message": f"Estado inválido. Debe ser uno de: {', '.join(estados_validos)}"
        }), 400
    
    orden = orden_service.actualizar_estado_cocina(orden_id, nuevo_estado)
    
    if not orden:
        return jsonify({
            "success": False,
            "message": "Orden no encontrada"
        }), 404
    
    return jsonify({
        "success": True,
        "orden": orden.to_dict(include_producto_info=True)
    }), 200
