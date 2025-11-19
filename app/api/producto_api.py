from flask import Blueprint, request, jsonify
from app.services.producto_service import ProductoService
from app.schemas.producto_schema import ProductoSchema
from app.utils.decorators import require_role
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


@require_role('administrador')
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


@require_role('administrador', 'gerente')
@producto_bp.route("/productos/<int:producto_id>", methods=["GET"])
def get_producto_by_id(producto_id):
    response, status = producto_service.obtener_por_id(producto_id)
    return jsonify(response), status


@require_role('administrador', 'gerente')
@producto_bp.route("/productos/<int:producto_id>", methods=["PUT"])
def actualizar_producto(producto_id):
    data = request.get_json()
    schema = ProductoSchema(partial=True)  # Permite actualización parcial
    try:
        valid_data = schema.load(data)
    except ValidationError as err:
        return jsonify({"success": False, "errors": err.messages}), 400
    response, status = producto_service.actualizar(producto_id, valid_data)
    return jsonify(response), status


@require_role('administrador')
@producto_bp.route("/productos/<int:producto_id>", methods=["DELETE"])
def eliminar_producto(producto_id):
    response, status = producto_service.eliminar(producto_id)
    return jsonify(response), status


@require_role('administrador')
@producto_bp.route("/productos/<int:producto_id>/duplicar", methods=["POST"])
def duplicar_producto(producto_id):
    response, status = producto_service.duplicar(producto_id)
    return jsonify(response), status
