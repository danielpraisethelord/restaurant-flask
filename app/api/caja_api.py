from flask import Blueprint, request, jsonify
from app.services.caja_service import CajaService

caja_bp = Blueprint("caja", __name__, url_prefix="/api")
caja_service = CajaService()


@caja_bp.route("/init-caja", methods=["POST"])
def init_caja():
    data = request.get_json()
    response, status = caja_service.init_caja(data.get("amount", 0))
    return jsonify(response), status
