from flask import Blueprint, request, jsonify
from app.services.cierre_caja_service import CierreCajaService
from app.schemas.cierre_caja_schema import CierreCajaSchema
from marshmallow import ValidationError

cierre_caja_bp = Blueprint("cierre_caja", __name__, url_prefix="/api")
cierre_caja_service = CierreCajaService()


@cierre_caja_bp.route("/cierre-caja", methods=["POST"])
def crear_cierre_caja():
    data = request.get_json()
    schema = CierreCajaSchema()
    try:
        valid_data = schema.load(data)
    except ValidationError as err:
        return jsonify({"success": False, "errors": err.messages}), 400
    response, status = cierre_caja_service.crear_cierre(
        valid_data["monto_inicial"], valid_data["monto_final"], valid_data["ordenes"]
    )
    return jsonify(response), status


@cierre_caja_bp.route("/cierre-caja", methods=["GET"])
def obtener_cierre_caja():
    response, status = cierre_caja_service.obtener_cierre_actual()
    return jsonify(response), status
