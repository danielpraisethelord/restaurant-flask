from flask import Blueprint, request, jsonify
from app.services.empleado_service import EmpleadoService
from app.schemas.empleado_schema import EmpleadoCodigoSchema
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
        return jsonify({"success": False, "errors": err.messages}), 400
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
