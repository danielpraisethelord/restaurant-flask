from flask import Blueprint, request, jsonify
from app.services.caja_service import CajaService

caja_bp = Blueprint("caja", __name__, url_prefix="/api")
caja_service = CajaService()


@caja_bp.route("/init-caja", methods=["POST"])
def init_caja():
    data = request.get_json()
    response, status = caja_service.init_caja(data.get("amount", 0))
    return jsonify(response), status


@caja_bp.route("/caja-actual", methods=["GET"])
def get_caja_actual():
    response, status = caja_service.get_caja_actual()
    return jsonify(response), status
