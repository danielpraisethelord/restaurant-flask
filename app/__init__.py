from flask import Flask
from flask_socketio import SocketIO
from app.database import init_db, init_redis
from app.api import blueprints

app = Flask(__name__)
app.config.from_object("app.config.Config")

# Inicializar DB y Redis
init_db(app)
init_redis(app)

# Inicializar SocketIO
socketio = SocketIO(app, cors_allowed_origins="*")
app.extensions['socketio'] = socketio


def create_app():
    # Registrar blueprints
    for bp in blueprints:
        app.register_blueprint(bp)

    # Rutas HTML
    register_views(app)

    return app


def register_views(app):
    from flask import render_template, session

    @app.route("/")
    def index():
        return render_template("auth/login.html")

    @app.route("/inicio-caja")
    def inicio_caja():
        empleado_rol = session.get("empleado_rol")
        if not empleado_rol:
            return render_template("auth/login.html")

        if empleado_rol != "cajero":
            return render_template(
                "cajero/dashboard.html",
                empleado_nombre=session.get("empleado_nombre"),
                empleado_rol=empleado_rol,
            )

        return render_template(
            "cajero/inicio_caja.html", empleado_nombre=session.get("empleado_nombre")
        )

    @app.route("/dashboard")
    def dashboard():
        empleado_rol = session.get("empleado_rol")
        if not empleado_rol:
            return render_template("auth/login.html")

        if empleado_rol == "cajero":
            return render_template(
                "cajero/productos_cajero.html",
                empleado_nombre=session.get("empleado_nombre"),
                empleado_rol=empleado_rol,
            )

        return render_template(
            "cajero/dashboard.html",
            empleado_nombre=session.get("empleado_nombre"),
            empleado_rol=empleado_rol,
        )

    @app.route("/productos")
    def productos():
        empleado_rol = session.get("empleado_rol")
        if not empleado_rol:
            return render_template("auth/login.html")

        if empleado_rol != "cajero":
            return render_template(
                "cajero/dashboard.html",
                empleado_nombre=session.get("empleado_nombre"),
                empleado_rol=empleado_rol,
            )

        return render_template(
            "cajero/productos_cajero.html",
            empleado_nombre=session.get("empleado_nombre"),
            empleado_rol=empleado_rol,
        )

    @app.route("/reportes")
    def reportes():
        empleado_rol = session.get("empleado_rol")
        if not empleado_rol:
            return render_template("auth/login.html")

        # Solo administradores pueden acceder a reportes
        if empleado_rol != "administrador":
            return render_template(
                "error.html",
                mensaje="⚠️ No tiene permisos para acceder a esta sección",
                empleado_nombre=session.get("empleado_nombre"),
                empleado_rol=empleado_rol,
            )

        return render_template(
            "admin/reportes.html",
            empleado_nombre=session.get("empleado_nombre"),
            empleado_rol=empleado_rol,
        )

    @app.route("/descuentos")
    def descuentos():
        empleado_rol = session.get("empleado_rol")
        if not empleado_rol:
            return render_template("auth/login.html")

        # Solo administradores y gerentes pueden acceder a descuentos
        if empleado_rol not in ["administrador", "gerente"]:
            return render_template(
                "error.html",
                mensaje="⚠️ No tiene permisos para acceder a esta sección",
                empleado_nombre=session.get("empleado_nombre"),
                empleado_rol=empleado_rol,
            )

        return render_template(
            "admin/descuentos.html",
            empleado_nombre=session.get("empleado_nombre"),
            empleado_rol=empleado_rol,
        )

    @app.route("/impuestos")
    def impuestos():
        empleado_rol = session.get("empleado_rol")
        if not empleado_rol:
            return render_template("auth/login.html")

        # Solo administradores pueden acceder a impuestos
        if empleado_rol != "administrador":
            return render_template(
                "error.html",
                mensaje="⚠️ No tiene permisos para acceder a esta sección",
                empleado_nombre=session.get("empleado_nombre"),
                empleado_rol=empleado_rol,
            )

        return render_template(
            "admin/impuestos.html",
            empleado_nombre=session.get("empleado_nombre"),
            empleado_rol=empleado_rol,
        )

    @app.route("/admin/clientes")
    def admin_clientes():
        empleado_rol = session.get("empleado_rol")
        if not empleado_rol:
            return render_template("auth/login.html")

        # Solo administradores pueden acceder a la gestión de clientes
        if empleado_rol != "administrador":
            return render_template(
                "error.html",
                mensaje="⚠️ No tiene permisos para acceder a esta sección",
                empleado_nombre=session.get("empleado_nombre"),
                empleado_rol=empleado_rol,
            )

        return render_template(
            "admin/clientes.html",
            empleado_nombre=session.get("empleado_nombre"),
            empleado_rol=empleado_rol,
        )

    @app.route("/admin/productos")
    def admin_productos():
        empleado_rol = session.get("empleado_rol")
        if not empleado_rol:
            return render_template("auth/login.html")

        # Solo administradores pueden acceder a la gestión de productos
        if empleado_rol != "administrador":
            return render_template(
                "error.html",
                mensaje="⚠️ No tiene permisos para acceder a esta sección",
                empleado_nombre=session.get("empleado_nombre"),
                empleado_rol=empleado_rol,
            )

        return render_template(
            "admin/productos.html",
            empleado_nombre=session.get("empleado_nombre"),
            empleado_rol=empleado_rol,
        )

    @app.route("/admin/empleados")
    def admin_empleados():
        empleado_rol = session.get("empleado_rol")
        if not empleado_rol:
            return render_template("auth/login.html")

        # Solo administradores pueden acceder a la gestión de empleados
        if empleado_rol != "administrador":
            return render_template(
                "error.html",
                mensaje="⚠️ No tiene permisos para acceder a esta sección",
                empleado_nombre=session.get("empleado_nombre"),
                empleado_rol=empleado_rol,
            )

        return render_template(
            "admin/empleados.html",
            empleado_nombre=session.get("empleado_nombre"),
            empleado_rol=empleado_rol,
        )

    @app.route("/gerente/productos")
    def gerente_productos():
        empleado_rol = session.get("empleado_rol")
        if not empleado_rol:
            return render_template("auth/login.html")

        # Gerentes y administradores pueden acceder
        if empleado_rol not in ["gerente", "administrador"]:
            return render_template(
                "error.html",
                mensaje="⚠️ No tiene permisos para acceder a esta sección",
                empleado_nombre=session.get("empleado_nombre"),
                empleado_rol=empleado_rol,
            )

        return render_template(
            "gerente/productos.html",
            empleado_nombre=session.get("empleado_nombre"),
            empleado_rol=empleado_rol,
        )

    @app.route("/gerente/descuentos")
    def gerente_descuentos():
        empleado_rol = session.get("empleado_rol")
        if not empleado_rol:
            return render_template("auth/login.html")

        # Gerentes y administradores pueden acceder
        if empleado_rol not in ["gerente", "administrador"]:
            return render_template(
                "error.html",
                mensaje="⚠️ No tiene permisos para acceder a esta sección",
                empleado_nombre=session.get("empleado_nombre"),
                empleado_rol=empleado_rol,
            )

        return render_template(
            "gerente/descuentos.html",
            empleado_nombre=session.get("empleado_nombre"),
            empleado_rol=empleado_rol,
        )

    @app.route("/cocina/dashboard")
    def cocina_dashboard():
        empleado_rol = session.get("empleado_rol")
        if not empleado_rol:
            return render_template("auth/login.html")

        # Cocineros, gerentes y administradores pueden acceder
        if empleado_rol not in ["cocinero", "gerente", "administrador"]:
            return render_template(
                "error.html",
                mensaje="⚠️ No tiene permisos para acceder a esta sección",
                empleado_nombre=session.get("empleado_nombre"),
                empleado_rol=empleado_rol,
            )

        return render_template(
            "cocina/dashboard.html",
            empleado_nombre=session.get("empleado_nombre"),
            empleado_rol=empleado_rol,
        )
