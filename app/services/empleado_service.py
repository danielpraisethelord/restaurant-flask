from app.repositories.empleado_repository import EmpleadoRepository
from app.database import save_user_session
from flask import session


class EmpleadoService:
    def __init__(self):
        self.repo = EmpleadoRepository()

    def validar_codigo(self, codigo):
        empleado = self.repo.get_by_codigo(codigo)
        if not empleado:
            return {"success": False, "message": "Código no válido"}, 404
        user_data = empleado.to_dict()
        save_user_session(user_data, expiration_minutes=15)
        session["empleado_id"] = empleado.id
        session["empleado_codigo"] = empleado.codigo
        session["empleado_rol"] = empleado.rol.value
        session["empleado_nombre"] = empleado.nombre
        response_data = {"success": True, "empleado": user_data}
        response_data["requires_caja"] = empleado.rol.value == "cajero"
        return response_data, 200

    def obtener_actual(self):
        codigo = session.get("empleado_codigo")
        if not codigo:
            return {"success": False, "message": "No hay sesión activa"}, 401
        empleado = self.repo.get_by_codigo(codigo)
        if not empleado:
            return {"success": False, "message": "Empleado no encontrado"}, 404
        return {"success": True, "empleado": empleado.to_dict()}, 200

    def logout(self):
        session.clear()
        return {"success": True, "message": "Sesión cerrada correctamente"}, 200
