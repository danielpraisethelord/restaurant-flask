from flask import Flask
from app.database import init_db, init_redis
from app.api import blueprints

app = Flask(__name__)
app.config.from_object("app.config.Config")

# Inicializar DB y Redis
init_db(app)
init_redis(app)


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
