from flask import Blueprint, request, jsonify
from app.services.descuento_service import DescuentoService
from app.utils.decorators import require_role

descuento_bp = Blueprint("descuento", __name__, url_prefix="/api/descuentos")
descuento_service = DescuentoService()


@require_role('administrador', 'gerente')
@descuento_bp.route("", methods=["GET"])
def get_descuentos():
    """
    GET /api/descuentos
    Obtiene todos los descuentos.
    """
    try:
        descuentos = descuento_service.obtener_todos_descuentos()
        return jsonify({"success": True, "descuentos": descuentos}), 200
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500


@require_role('administrador', 'gerente')
@descuento_bp.route("/activos", methods=["GET"])
def get_descuentos_activos():
    """
    GET /api/descuentos/activos
    Obtiene solo los descuentos activos y vigentes.
    """
    try:
        descuentos = descuento_service.obtener_descuentos_activos()
        return jsonify({"success": True, "descuentos": descuentos}), 200
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500


@require_role('administrador', 'gerente')
@descuento_bp.route("/<int:descuento_id>", methods=["GET"])
def get_descuento(descuento_id):
    """
    GET /api/descuentos/:id
    Obtiene un descuento por ID.
    """
    try:
        descuento = descuento_service.obtener_descuento_por_id(descuento_id)
        if descuento:
            return jsonify({"success": True, "descuento": descuento}), 200
        else:
            return (
                jsonify({"success": False, "message": "Descuento no encontrado"}),
                404,
            )
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500


@require_role('administrador')
@descuento_bp.route("", methods=["POST"])
def crear_descuento():
    """
    POST /api/descuentos
    Crea un nuevo descuento.

    Body:
    {
        "nombre": "Black Friday",
        "descripcion": "Descuento especial",
        "tipo": "porcentaje", // o "monto_fijo"
        "valor": 20.0,
        "aplicable_a": "global", // o "categoria", "producto"
        "categoria": "Pizzas", // opcional
        "producto_id": 1, // opcional
        "fecha_inicio": "2025-11-17T00:00:00",
        "fecha_fin": "2025-11-30T23:59:59",
        "activo": true
    }
    """
    try:
        datos = request.get_json()

        # Validaciones básicas
        if not datos.get("nombre"):
            return jsonify({"success": False, "message": "El nombre es requerido"}), 400

        if not datos.get("tipo"):
            return jsonify({"success": False, "message": "El tipo es requerido"}), 400

        if "valor" not in datos:
            return jsonify({"success": False, "message": "El valor es requerido"}), 400

        if not datos.get("aplicable_a"):
            return (
                jsonify({"success": False, "message": "aplicable_a es requerido"}),
                400,
            )

        if not datos.get("fecha_inicio") or not datos.get("fecha_fin"):
            return (
                jsonify({"success": False, "message": "Las fechas son requeridas"}),
                400,
            )

        descuento = descuento_service.crear_descuento(datos)

        return (
            jsonify(
                {
                    "success": True,
                    "message": "Descuento creado correctamente",
                    "descuento": descuento,
                }
            ),
            201,
        )

    except ValueError as e:
        return jsonify({"success": False, "message": str(e)}), 400
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500


@require_role('administrador')
@descuento_bp.route("/<int:descuento_id>", methods=["PUT"])
def actualizar_descuento(descuento_id):
    """
    PUT /api/descuentos/:id
    Actualiza un descuento existente.
    """
    try:
        datos = request.get_json()
        descuento = descuento_service.actualizar_descuento(descuento_id, datos)

        if descuento:
            return (
                jsonify(
                    {
                        "success": True,
                        "message": "Descuento actualizado correctamente",
                        "descuento": descuento,
                    }
                ),
                200,
            )
        else:
            return (
                jsonify({"success": False, "message": "Descuento no encontrado"}),
                404,
            )

    except ValueError as e:
        return jsonify({"success": False, "message": str(e)}), 400
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500


@require_role('administrador')
@descuento_bp.route("/<int:descuento_id>", methods=["DELETE"])
def eliminar_descuento(descuento_id):
    """
    DELETE /api/descuentos/:id
    Elimina un descuento.
    """
    try:
        resultado = descuento_service.eliminar_descuento(descuento_id)

        if resultado:
            return (
                jsonify(
                    {"success": True, "message": "Descuento eliminado correctamente"}
                ),
                200,
            )
        else:
            return (
                jsonify({"success": False, "message": "Descuento no encontrado"}),
                404,
            )

    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500


@require_role('administrador', 'gerente')
@descuento_bp.route("/<int:descuento_id>/estado", methods=["PATCH"])
def cambiar_estado_descuento(descuento_id):
    """
    PATCH /api/descuentos/:id/estado
    Cambia el estado activo/inactivo de un descuento.

    Body:
    {
        "activo": true/false
    }
    """
    try:
        datos = request.get_json()
        activo = datos.get("activo")

        if activo is None:
            return (
                jsonify({"success": False, "message": "El campo activo es requerido"}),
                400,
            )

        descuento = descuento_service.cambiar_estado(descuento_id, activo)

        if descuento:
            return (
                jsonify(
                    {
                        "success": True,
                        "message": "Estado actualizado correctamente",
                        "descuento": descuento,
                    }
                ),
                200,
            )
        else:
            return (
                jsonify({"success": False, "message": "Descuento no encontrado"}),
                404,
            )

    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500


@descuento_bp.route("/calcular", methods=["POST"])
def calcular_descuentos():
    """
    POST /api/descuentos/calcular
    Calcula descuentos aplicables a una lista de productos.

    Body:
    {
        "productos": [
            {
                "id": 1,
                "nombre": "Pizza Margarita",
                "precio": 120.0,
                "cantidad": 2,
                "categoria": "Pizzas"
            }
        ]
    }
    """
    try:
        datos = request.get_json()
        productos = datos.get("productos", [])

        if not productos:
            return (
                jsonify(
                    {"success": False, "message": "La lista de productos está vacía"}
                ),
                400,
            )

        resultado = descuento_service.calcular_descuentos_aplicables(productos)

        return jsonify({"success": True, **resultado}), 200

    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500
