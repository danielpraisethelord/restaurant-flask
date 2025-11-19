from flask import Blueprint, request, jsonify, session
from app.services.impuesto_service import ImpuestoService
from app.schemas.impuesto_schema import ImpuestoSchema
from app.utils.decorators import require_role
from marshmallow import ValidationError

impuesto_bp = Blueprint("impuesto", __name__)
impuesto_service = ImpuestoService()
impuesto_schema = ImpuestoSchema()


@impuesto_bp.route("/api/impuestos", methods=["GET"])
@require_role("administrador")
def listar_impuestos():
    """
    Lista todos los impuestos configurados.
    Solo accesible para administradores.
    """
    try:
        impuestos = impuesto_service.listar_todos()
        return jsonify({
            "success": True,
            "impuestos": [imp.to_dict() for imp in impuestos]
        }), 200
    except Exception as e:
        print(f"Error listando impuestos: {str(e)}")
        return jsonify({
            "success": False,
            "message": f"Error al listar impuestos: {str(e)}"
        }), 500


@impuesto_bp.route("/api/impuestos/activos", methods=["GET"])
def obtener_activos():
    """
    Obtiene todos los impuestos activos.
    Accesible para todos los roles (necesario para cajero).
    """
    try:
        impuestos = impuesto_service.listar_activos()
        return jsonify({
            "success": True,
            "impuestos": [imp.to_dict() for imp in impuestos]
        }), 200
    except Exception as e:
        print(f"Error obteniendo impuestos activos: {str(e)}")
        return jsonify({
            "success": False,
            "message": f"Error al obtener impuestos activos: {str(e)}"
        }), 500


@impuesto_bp.route("/api/impuestos", methods=["POST"])
@require_role("administrador")
def crear_impuesto():
    """
    Crea un nuevo impuesto.
    Solo accesible para administradores.
    """
    try:
        # Validar datos con schema
        data = impuesto_schema.load(request.json)
        
        # Crear impuesto
        impuesto = impuesto_service.crear_impuesto(
            nombre=data["nombre"],
            porcentaje=data["porcentaje"],
            aplicacion=data["aplicacion"],
            producto_id=data.get("producto_id"),
            categoria=data.get("categoria"),
            activo=data.get("activo", True)
        )
        
        if impuesto:
            return jsonify({
                "success": True,
                "message": "Impuesto creado correctamente",
                "impuesto": impuesto.to_dict()
            }), 201
        else:
            return jsonify({
                "success": False,
                "message": "Error al crear impuesto"
            }), 500
            
    except ValidationError as e:
        return jsonify({
            "success": False,
            "message": "Datos inválidos",
            "errors": e.messages
        }), 400
    except Exception as e:
        print(f"Error creando impuesto: {str(e)}")
        return jsonify({
            "success": False,
            "message": f"Error al crear impuesto: {str(e)}"
        }), 500


@impuesto_bp.route("/api/impuestos/<int:id>", methods=["PUT"])
@require_role("administrador")
def actualizar_impuesto(id):
    """
    Actualiza un impuesto existente.
    Solo accesible para administradores.
    """
    try:
        # Validar datos con schema (partial=True permite actualizaciones parciales)
        data = impuesto_schema.load(request.json, partial=True)
        
        # Actualizar impuesto
        impuesto = impuesto_service.actualizar_impuesto(id, **data)
        
        if impuesto:
            return jsonify({
                "success": True,
                "message": "Impuesto actualizado correctamente",
                "impuesto": impuesto.to_dict()
            }), 200
        else:
            return jsonify({
                "success": False,
                "message": "Impuesto no encontrado"
            }), 404
            
    except ValidationError as e:
        return jsonify({
            "success": False,
            "message": "Datos inválidos",
            "errors": e.messages
        }), 400
    except Exception as e:
        print(f"Error actualizando impuesto: {str(e)}")
        return jsonify({
            "success": False,
            "message": f"Error al actualizar impuesto: {str(e)}"
        }), 500


@impuesto_bp.route("/api/impuestos/<int:id>", methods=["DELETE"])
@require_role("administrador")
def eliminar_impuesto(id):
    """
    Elimina un impuesto.
    Solo accesible para administradores.
    """
    try:
        success = impuesto_service.eliminar_impuesto(id)
        
        if success:
            return jsonify({
                "success": True,
                "message": "Impuesto eliminado correctamente"
            }), 200
        else:
            return jsonify({
                "success": False,
                "message": "Impuesto no encontrado"
            }), 404
            
    except Exception as e:
        print(f"Error eliminando impuesto: {str(e)}")
        return jsonify({
            "success": False,
            "message": f"Error al eliminar impuesto: {str(e)}"
        }), 500


@impuesto_bp.route("/api/impuestos/<int:id>/activar", methods=["PUT"])
@require_role("administrador")
def activar_impuesto(id):
    """
    Activa un impuesto.
    Solo accesible para administradores.
    """
    try:
        impuesto = impuesto_service.activar(id)
        
        if impuesto:
            return jsonify({
                "success": True,
                "message": "Impuesto activado correctamente",
                "impuesto": impuesto.to_dict()
            }), 200
        else:
            return jsonify({
                "success": False,
                "message": "Impuesto no encontrado"
            }), 404
            
    except Exception as e:
        print(f"Error activando impuesto: {str(e)}")
        return jsonify({
            "success": False,
            "message": f"Error al activar impuesto: {str(e)}"
        }), 500


@impuesto_bp.route("/api/impuestos/<int:id>/desactivar", methods=["PUT"])
@require_role("administrador")
def desactivar_impuesto(id):
    """
    Desactiva un impuesto.
    Solo accesible para administradores.
    """
    try:
        impuesto = impuesto_service.desactivar(id)
        
        if impuesto:
            return jsonify({
                "success": True,
                "message": "Impuesto desactivado correctamente",
                "impuesto": impuesto.to_dict()
            }), 200
        else:
            return jsonify({
                "success": False,
                "message": "Impuesto no encontrado"
            }), 404
            
    except Exception as e:
        print(f"Error desactivando impuesto: {str(e)}")
        return jsonify({
            "success": False,
            "message": f"Error al desactivar impuesto: {str(e)}"
        }), 500


@impuesto_bp.route("/api/impuestos/calcular", methods=["POST"])
def calcular_impuestos():
    """
    Calcula impuestos para una lista de productos.
    Usado por el frontend para mostrar preview de impuestos.
    """
    try:
        data = request.json
        productos = data.get("productos", [])
        
        if not productos:
            return jsonify({
                "success": False,
                "message": "No se proporcionaron productos"
            }), 400
        
        resultado = impuesto_service.calcular_impuestos(productos)
        
        return jsonify({
            "success": True,
            "data": resultado
        }), 200
        
    except Exception as e:
        print(f"Error calculando impuestos: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({
            "success": False,
            "message": f"Error al calcular impuestos: {str(e)}"
        }), 500
