from functools import wraps
from flask import session, jsonify


def require_role(*allowed_roles):
    """
    Decorator para requerir roles específicos en endpoints.
    
    Uso:
        @require_role('administrador')
        @require_role('administrador', 'gerente')
    
    Args:
        allowed_roles: Tupla de roles permitidos
    
    Returns:
        403 si el rol no está permitido
        401 si no hay sesión activa
    """
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            empleado_rol = session.get('empleado_rol')
            
            # Verificar sesión activa
            if not empleado_rol:
                return jsonify({
                    "success": False,
                    "message": "No autenticado"
                }), 401
            
            # Verificar rol permitido
            if empleado_rol not in allowed_roles:
                return jsonify({
                    "success": False,
                    "message": "Sin permisos para esta operación"
                }), 403
            
            return f(*args, **kwargs)
        return decorated_function
    return decorator
