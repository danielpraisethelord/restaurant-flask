from flask import Blueprint, request, jsonify
from app.services.producto_service import ProductoService
from app.schemas.producto_schema import ProductoSchema
from marshmallow import ValidationError

producto_bp = Blueprint("producto", __name__, url_prefix="/api")
producto_service = ProductoService()


@producto_bp.route("/productos", methods=["GET"])
def get_productos():
    categoria = request.args.get("categoria", "").strip()
    response, status = producto_service.listar(categoria)
    return jsonify(response), status


@producto_bp.route("/categorias", methods=["GET"])
def get_categorias():
    response, status = producto_service.categorias()
    return jsonify(response), status


@producto_bp.route("/productos", methods=["POST"])
def crear_producto():
    data = request.get_json()
    schema = ProductoSchema()
    try:
        valid_data = schema.load(data)
    except ValidationError as err:
        return jsonify({"success": False, "errors": err.messages}), 400
    response, status = producto_service.crear(valid_data)
    return jsonify(response), status
