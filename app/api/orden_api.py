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
    response, status = orden_service.crear_orden(valid_data["productos"])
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
