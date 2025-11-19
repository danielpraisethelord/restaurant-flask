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

    def obtener_todos(self):
        empleados = self.repo.get_all()
        empleados_list = [e.to_dict() for e in empleados]
        return {"success": True, "empleados": empleados_list}, 200

    def obtener_por_id(self, empleado_id):
        empleado = self.repo.get_by_id(empleado_id)
        if not empleado:
            return {"success": False, "message": "Empleado no encontrado"}, 404
        return {"success": True, "empleado": empleado.to_dict()}, 200

    def crear(self, data):
        from app.database import db
        from app.models.empleado import Empleado, RolEnum

        # Verificar que el código no exista
        if self.codigo_existe(data["codigo"]):
            return {"success": False, "message": "El código PIN ya está en uso"}, 400

        try:
            # Convertir rol string a enum
            rol_enum = RolEnum(data["rol"])

            empleado = Empleado(
                nombre=data["nombre"], rol=rol_enum, codigo=data["codigo"]
            )
            db.session.add(empleado)
            db.session.commit()
            return {"success": True, "empleado": empleado.to_dict()}, 201
        except Exception as e:
            db.session.rollback()
            return {"success": False, "message": str(e)}, 500

    def actualizar(self, empleado_id, data):
        from app.database import db
        from app.models.empleado import RolEnum

        try:
            empleado = self.repo.get_by_id(empleado_id)
            if not empleado:
                return {"success": False, "message": "Empleado no encontrado"}, 404

            # Verificar código único si se está actualizando
            if "codigo" in data:
                if self.codigo_existe(data["codigo"], excluir_id=empleado_id):
                    return {
                        "success": False,
                        "message": "El código PIN ya está en uso",
                    }, 400

            # Actualizar campos
            if "nombre" in data:
                empleado.nombre = data["nombre"]
            if "rol" in data:
                empleado.rol = RolEnum(data["rol"])
            if "codigo" in data:
                empleado.codigo = data["codigo"]

            db.session.commit()
            return {"success": True, "empleado": empleado.to_dict()}, 200
        except Exception as e:
            db.session.rollback()
            return {"success": False, "message": str(e)}, 500

    def eliminar(self, empleado_id):
        from app.database import db

        try:
            empleado = self.repo.get_by_id(empleado_id)
            if not empleado:
                return {"success": False, "message": "Empleado no encontrado"}, 404

            db.session.delete(empleado)
            db.session.commit()
            return {"success": True, "message": "Empleado eliminado correctamente"}, 200
        except Exception as e:
            db.session.rollback()
            return {"success": False, "message": str(e)}, 500

    def generar_pin_unico(self):
        import random

        # Generar PIN hasta encontrar uno único
        max_intentos = 100
        for _ in range(max_intentos):
            pin = str(random.randint(1000, 9999))
            if not self.codigo_existe(pin):
                return {"success": True, "pin": pin}, 200

        return {"success": False, "message": "No se pudo generar un PIN único"}, 500

    def codigo_existe(self, codigo, excluir_id=None):
        empleado = self.repo.get_by_codigo(codigo)
        if not empleado:
            return False
        # Si excluir_id está presente, verificar que no sea el mismo empleado
        if excluir_id and empleado.id == excluir_id:
            return False
        return True
