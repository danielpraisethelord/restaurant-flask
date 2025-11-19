from flask import Blueprint, request, jsonify
from app.services.cliente_service import ClienteService
from app.schemas.cliente_schema import (
    ClienteSchema,
    ClienteUpdateSchema,
    PuntosSchema,
)
from marshmallow import ValidationError

cliente_bp = Blueprint("cliente", __name__, url_prefix="/api")
cliente_service = ClienteService()

# Schemas
cliente_schema = ClienteSchema()
cliente_update_schema = ClienteUpdateSchema()
puntos_schema = PuntosSchema()


@cliente_bp.route("/clientes", methods=["POST"])
def crear_cliente():
    """Crea un nuevo cliente"""
    print("Crear cliente endpoint called")
    try:
        data = request.get_json()
        valid_data = cliente_schema.load(data)
        response, status = cliente_service.crear_cliente(
            valid_data["nombre"],
            valid_data["correo"],
            valid_data.get("telefono"),
        )
        return jsonify(response), status
    except ValidationError as e:
        return jsonify({"success": False, "errors": e.messages}), 400


@cliente_bp.route("/clientes", methods=["GET"])
def listar_clientes():
    """Lista todos los clientes activos o busca por término"""
    buscar = request.args.get("buscar", "").strip()

    # Si hay término de búsqueda, buscar clientes
    if buscar:
        response, status = cliente_service.buscar_clientes(buscar)
        return jsonify(response), status

    # Si no, listar todos los activos
    solo_activos = request.args.get("activos", "true").lower() == "true"
    response, status = cliente_service.listar_clientes(solo_activos)
    return jsonify(response), status


@cliente_bp.route("/clientes/<int:cliente_id>", methods=["GET"])
def obtener_cliente(cliente_id):
    """Obtiene un cliente por ID"""
    response, status = cliente_service.obtener_cliente(cliente_id)
    return jsonify(response), status


@cliente_bp.route("/clientes/buscar", methods=["GET"])
def buscar_cliente():
    """Busca clientes por nombre o correo"""
    termino = request.args.get("q", "")
    if not termino:
        return (
            jsonify(
                {
                    "success": False,
                    "message": "Debe proporcionar un término de búsqueda",
                }
            ),
            400,
        )
    response, status = cliente_service.buscar_cliente(termino)
    return jsonify(response), status


@cliente_bp.route("/clientes/<int:cliente_id>", methods=["PUT"])
def actualizar_cliente(cliente_id):
    """Actualiza los datos de un cliente"""
    try:
        data = request.get_json()
        valid_data = cliente_update_schema.load(data)
        response, status = cliente_service.actualizar_cliente(cliente_id, **valid_data)
        return jsonify(response), status
    except ValidationError as e:
        return jsonify({"success": False, "errors": e.messages}), 400


@cliente_bp.route("/clientes/<int:cliente_id>/puntos", methods=["POST"])
def agregar_puntos(cliente_id):
    """Agrega puntos a un cliente"""
    try:
        data = request.get_json()
        valid_data = puntos_schema.load(data)
        response, status = cliente_service.agregar_puntos(
            cliente_id, valid_data["puntos"]
        )
        return jsonify(response), status
    except ValidationError as e:
        return jsonify({"success": False, "errors": e.messages}), 400


@cliente_bp.route("/clientes/<int:cliente_id>/canjear", methods=["POST"])
def canjear_puntos(cliente_id):
    """Canjea puntos de un cliente"""
    try:
        data = request.get_json()
        valid_data = puntos_schema.load(data)
        response, status = cliente_service.canjear_puntos(
            cliente_id, valid_data["puntos"]
        )
        return jsonify(response), status
    except ValidationError as e:
        return jsonify({"success": False, "errors": e.messages}), 400


@cliente_bp.route("/clientes/<int:cliente_id>", methods=["DELETE"])
def desactivar_cliente(cliente_id):
    """Desactiva un cliente (soft delete)"""
    response, status = cliente_service.actualizar_cliente(cliente_id, activo=False)
    return jsonify(response), status


@cliente_bp.route("/clientes/<int:cliente_id>/historial", methods=["GET"])
def obtener_historial(cliente_id):
    """Obtiene el historial de órdenes de un cliente"""
    fecha_inicio = request.args.get("fecha_inicio")
    fecha_fin = request.args.get("fecha_fin")

    # Convertir fechas si se proporcionan
    from datetime import datetime

    try:
        if fecha_inicio:
            fecha_inicio = datetime.fromisoformat(fecha_inicio)
        if fecha_fin:
            fecha_fin = datetime.fromisoformat(fecha_fin)
    except ValueError:
        return jsonify({"success": False, "message": "Formato de fecha inválido"}), 400

    response, status = cliente_service.obtener_historial_ordenes(
        cliente_id, fecha_inicio, fecha_fin
    )
    return jsonify(response), status


@cliente_bp.route("/clientes/<int:cliente_id>/estadisticas", methods=["GET"])
def obtener_estadisticas(cliente_id):
    """Obtiene estadísticas completas de un cliente"""
    response, status = cliente_service.obtener_estadisticas_cliente(cliente_id)
    return jsonify(response), status
