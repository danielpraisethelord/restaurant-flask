from flask import Blueprint, request, jsonify
from app.services.empleado_service import EmpleadoService
from app.schemas.empleado_schema import EmpleadoCodigoSchema, EmpleadoSchema
from marshmallow import ValidationError

empleado_bp = Blueprint("empleado", __name__, url_prefix="/api")
empleado_service = EmpleadoService()


@empleado_bp.route("/validate-code", methods=["POST"])
def validate_code():
    try:
        data = request.get_json()
        schema = EmpleadoCodigoSchema()
        valid_data = schema.load(data)
        response, status = empleado_service.validar_codigo(valid_data["codigo"])
        return jsonify(response), status
    except ValidationError as err:
        return jsonify({"success":False, "errors": err.messages}), 400
    except Exception as e:
        import traceback

        return (
            jsonify(
                {"success": False, "error": str(e), "trace": traceback.format_exc()}
            ),
            500,
        )


@empleado_bp.route("/current-user", methods=["GET"])
def get_current_user():
    response, status = empleado_service.obtener_actual()
    return jsonify(response), status


@empleado_bp.route("/logout", methods=["POST"])
def logout():
    response, status = empleado_service.logout()
    return jsonify(response), status


@empleado_bp.route("/empleados", methods=["GET"])
def get_empleados():
    response, status = empleado_service.obtener_todos()
    return jsonify(response), status


@empleado_bp.route("/empleados/<int:empleado_id>", methods=["GET"])
def get_empleado_by_id(empleado_id):
    response, status = empleado_service.obtener_por_id(empleado_id)
    return jsonify(response), status


@empleado_bp.route("/empleados", methods=["POST"])
def crear_empleado():
    data = request.get_json()
    schema = EmpleadoSchema()
    try:
        valid_data = schema.load(data)
    except ValidationError as err:
        return jsonify({"success": False, "errors": err.messages}), 400
    response, status = empleado_service.crear(valid_data)
    return jsonify(response), status


@empleado_bp.route("/empleados/<int:empleado_id>", methods=["PUT"])
def actualizar_empleado(empleado_id):
    data = request.get_json()
    schema = EmpleadoSchema(partial=True)  # Permite actualización parcial
    try:
        valid_data = schema.load(data)
    except ValidationError as err:
        return jsonify({"success": False, "errors": err.messages}), 400
    response, status = empleado_service.actualizar(empleado_id, valid_data)
    return jsonify(response), status


@empleado_bp.route("/empleados/<int:empleado_id>", methods=["DELETE"])
def eliminar_empleado(empleado_id):
    response, status = empleado_service.eliminar(empleado_id)
    return jsonify(response), status


@empleado_bp.route("/empleados/generar-pin", methods=["POST"])
def generar_pin():
    response, status = empleado_service.generar_pin_unico()
    return jsonify(response), status
