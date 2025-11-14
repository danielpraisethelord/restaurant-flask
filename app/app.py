from flask import Flask, render_template, session
from app.config import Config
from app.database import init_db, init_redis
from app.api import blueprints

app = Flask(__name__)
app.config.from_object(Config)

# Configure SQLAlchemy engine options for UTF-8
if hasattr(Config, "SQLALCHEMY_ENGINE_OPTIONS"):
    app.config["SQLALCHEMY_ENGINE_OPTIONS"] = Config.SQLALCHEMY_ENGINE_OPTIONS

# Initialize database and Redis
init_db(app)
init_redis(app)

# Register API blueprints
for bp in blueprints:
    app.register_blueprint(bp)


# --- View Routes (HTML Pages) ---


@app.route("/")
def index():
    """Main login page"""
    return render_template("auth/login.html")


@app.route("/inicio-caja")
def inicio_caja():
    """Cash initialization page"""
    empleado_rol = session.get("empleado_rol")
    if not empleado_rol:
        return render_template("auth/login.html")

    # Only cashiers can access this page
    if empleado_rol != "cajero":
        return render_template(
            "cajero/dashboard.html",
            empleado_nombre=session.get("empleado_nombre"),
            empleado_rol=session.get("empleado_rol"),
        )

    return render_template(
        "cajero/inicio_caja.html", empleado_nombre=session.get("empleado_nombre")
    )


@app.route("/dashboard")
def dashboard():
    """Main dashboard after login"""
    empleado_data = session.get("empleado_nombre")
    empleado_rol = session.get("empleado_rol")

    if not empleado_data:
        return render_template("auth/login.html")

    # If cashier, redirect to products page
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
    """Products page for cashiers"""
    empleado_rol = session.get("empleado_rol")
    if not empleado_rol:
        return render_template("auth/login.html")

    # Only cashiers can access this page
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


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
