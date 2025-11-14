from flask import Flask, render_template, request, jsonify, session, g
from config import Config
from database import db, init_db, init_redis, save_user_session, save_caja_amount
from models import Empleado, RolEnum, Producto
import uuid
import json
from database import get_redis
from datetime import datetime

app = Flask(__name__)
app.config.from_object(Config)

# Configure SQLAlchemy engine options for UTF-8
if hasattr(Config, "SQLALCHEMY_ENGINE_OPTIONS"):
    app.config["SQLALCHEMY_ENGINE_OPTIONS"] = Config.SQLALCHEMY_ENGINE_OPTIONS

# Initialize database and Redis
init_db(app)
init_redis(app)


@app.route("/")
def index():
    """Main login page"""
    return render_template("login.html")


@app.route("/api/validate-code", methods=["POST"])
def validate_code():
    """Validate employee code"""
    data = request.get_json()
    codigo = data.get("codigo", "").strip()

    if not codigo or len(codigo) != 4 or not codigo.isdigit():
        return (
            jsonify({"success": False, "message": "El código debe tener 4 dígitos"}),
            400,
        )

    # Search employee by code
    empleado = Empleado.query.filter_by(codigo=codigo).first()

    if not empleado:
        return jsonify({"success": False, "message": "Código no válido"}), 404

    # Save user session in Redis for 15 minutes
    user_data = empleado.to_dict()
    save_user_session(user_data, expiration_minutes=15)

    # Store in Flask session as well
    session["empleado_id"] = empleado.id
    session["empleado_codigo"] = empleado.codigo
    session["empleado_rol"] = empleado.rol.value
    session["empleado_nombre"] = empleado.nombre

    response_data = {"success": True, "empleado": user_data}

    # If cashier, redirect to cash initialization
    if empleado.rol == RolEnum.CAJERO:
        response_data["requires_caja"] = True
    else:
        response_data["requires_caja"] = False

    return jsonify(response_data), 200


@app.route("/api/init-caja", methods=["POST"])
def init_caja():
    """Initialize cash register amount"""
    data = request.get_json()
    amount = data.get("amount", 0)
    codigo = session.get("empleado_codigo")

    if not codigo:
        return jsonify({"success": False, "message": "Sesión no válida"}), 401

    try:
        amount = float(amount)
        if amount < 0:
            return (
                jsonify(
                    {"success": False, "message": "El monto debe ser mayor o igual a 0"}
                ),
                400,
            )

        # Save cash amount in Redis
        save_caja_amount(codigo, amount)
        # --- CORRECCIÓN: Guarda el monto inicial de la caja ---
        redis = get_redis()
        if redis:
            redis.set(f"caja_inicio:{codigo}", amount)

        return (
            jsonify(
                {
                    "success": True,
                    "message": "Caja inicializada correctamente",
                    "amount": amount,
                }
            ),
            200,
        )
    except ValueError:
        return jsonify({"success": False, "message": "Monto inválido"}), 400


@app.route("/inicio-caja")
def inicio_caja():
    """Cash initialization page"""
    empleado_rol = session.get("empleado_rol")
    if not empleado_rol:
        return render_template("login.html")

    # Only cashiers can access this page
    if empleado_rol != "cajero":
        return render_template(
            "dashboard.html",
            empleado_nombre=session.get("empleado_nombre"),
            empleado_rol=session.get("empleado_rol"),
        )

    return render_template(
        "inicio_caja.html", empleado_nombre=session.get("empleado_nombre")
    )


@app.route("/dashboard")
def dashboard():
    """Main dashboard after login"""
    empleado_data = session.get("empleado_nombre")
    empleado_rol = session.get("empleado_rol")

    if not empleado_data:
        return render_template("login.html")

    # If cashier, redirect to products page
    if empleado_rol == "cajero":
        return render_template(
            "productos_cajero.html",
            empleado_nombre=session.get("empleado_nombre"),
            empleado_rol=empleado_rol,
        )

    return render_template(
        "dashboard.html",
        empleado_nombre=session.get("empleado_nombre"),
        empleado_rol=empleado_rol,
    )


@app.route("/productos")
def productos():
    """Products page for cashiers"""
    empleado_rol = session.get("empleado_rol")
    if not empleado_rol:
        return render_template("login.html")

    # Only cashiers can access this page
    if empleado_rol != "cajero":
        return render_template(
            "dashboard.html",
            empleado_nombre=session.get("empleado_nombre"),
            empleado_rol=empleado_rol,
        )

    return render_template(
        "productos_cajero.html",
        empleado_nombre=session.get("empleado_nombre"),
        empleado_rol=empleado_rol,
    )


@app.route("/api/productos", methods=["GET"])
def get_productos():
    """Get products with optional category filter"""
    categoria = request.args.get("categoria", "").strip()

    try:
        query = Producto.query

        # Filter by category if provided
        if categoria and categoria != "Todos":
            query = query.filter_by(categoria=categoria)

        productos_list = query.all()

        productos_data = [producto.to_dict() for producto in productos_list]

        return (
            jsonify(
                {
                    "success": True,
                    "productos": productos_data,
                    "total": len(productos_data),
                }
            ),
            200,
        )
    except Exception as e:
        return (
            jsonify(
                {"success": False, "message": f"Error al obtener productos: {str(e)}"}
            ),
            500,
        )


@app.route("/api/categorias", methods=["GET"])
def get_categorias():
    """Get all available categories"""
    try:
        categorias_result = db.session.query(Producto.categoria).distinct().all()
        categorias_list = [cat[0] for cat in categorias_result]
        return jsonify({"success": True, "categorias": categorias_list}), 200
    except Exception as e:
        return (
            jsonify(
                {"success": False, "message": f"Error al obtener categorías: {str(e)}"}
            ),
            500,
        )


@app.route("/api/current-user", methods=["GET"])
def get_current_user():
    """Get current user from session"""
    codigo = session.get("empleado_codigo")
    if not codigo:
        return jsonify({"success": False, "message": "No hay sesión activa"}), 401

    empleado = Empleado.query.filter_by(codigo=codigo).first()
    if not empleado:
        return jsonify({"success": False, "message": "Empleado no encontrado"}), 404

    return jsonify({"success": True, "empleado": empleado.to_dict()}), 200


@app.route("/api/logout", methods=["POST"])
def logout():
    """Logout user and clear session"""
    session.clear()
    return jsonify({"success": True, "message": "Sesión cerrada correctamente"}), 200


@app.route("/api/ordenes/<int:idx>/pagar", methods=["POST"])
def pagar_orden(idx):
    from sqlalchemy import text

    codigo = session.get("empleado_codigo")
    empleado_nombre = session.get("empleado_nombre", "Desconocido")
    if not codigo:
        return jsonify({"success": False, "message": "Sesión no válida"}), 401
    redis = get_redis()
    if not redis:
        return jsonify({"success": False, "message": "Redis no disponible"}), 500
    key = get_ordenes_key()
    ordenes = []
    try:
        raw = redis.get(key)
        if raw:
            ordenes = json.loads(raw)
    except Exception:
        pass
    if idx < 0 or idx >= len(ordenes):
        return jsonify({"success": False, "message": "Índice de orden inválido"}), 400

    data = request.get_json()
    pago = float(data.get("pago", 0))
    productos = ordenes[idx]["productos"]
    total = sum(p["precio"] * p["cantidad"] for p in productos)
    if pago < total:
        return jsonify({"success": False, "message": "Pago insuficiente"}), 400
    cambio = pago - total

    # Marcar como pagada y guardar info de pago
    ordenes[idx]["pagada"] = True
    ordenes[idx]["pago"] = pago
    ordenes[idx]["cambio"] = cambio
    ordenes[idx]["fecha"] = datetime.now().isoformat()
    ordenes[idx]["empleado"] = empleado_nombre

    # Actualizar Redis
    redis.setex(key, 60 * 60, json.dumps(ordenes))

    # Sumar a la caja (usa la función save_caja_amount si tienes, o suma directo)
    caja_key = f"caja:{codigo}"
    try:
        current_caja = float(redis.get(caja_key) or 0)
    except Exception:
        current_caja = 0
    redis.set(caja_key, current_caja + total)

    # Guardar en Postgres usando relación ordenes/orden_producto
    try:
        # 1. Insertar la orden (sin productos)
        result = db.session.execute(
            text(
                """
                INSERT INTO ordenes (total, pago, cambio, empleado, fecha)
                VALUES (:total, :pago, :cambio, :empleado, :fecha)
                RETURNING id
            """
            ),
            {
                "total": total,
                "pago": pago,
                "cambio": cambio,
                "empleado": empleado_nombre,
                "fecha": datetime.now(),
            },
        )
        orden_id = result.fetchone()[0]

        # 2. Insertar productos de la orden en la tabla orden_producto
        for p in productos:
            db.session.execute(
                text(
                    """
                    INSERT INTO orden_producto (orden_id, producto_id, cantidad, precio_unitario)
                    VALUES (:orden_id, :producto_id, :cantidad, :precio_unitario)
                """
                ),
                {
                    "orden_id": orden_id,
                    "producto_id": p["id"],
                    "cantidad": p["cantidad"],
                    "precio_unitario": p["precio"],
                },
            )
        db.session.commit()
    except Exception as e:
        return (
            jsonify(
                {"success": False, "message": f"Error al guardar en Postgres: {str(e)}"}
            ),
            500,
        )

    return jsonify({"success": True, "cambio": cambio, "orden": ordenes[idx]}), 200


@app.route("/api/cierre-caja", methods=["GET"])
def get_cierre_caja():
    codigo = session.get("empleado_codigo")
    empleado = session.get("empleado_nombre", "Desconocido")
    if not codigo:
        return jsonify({"success": False, "message": "Sesión no válida"}), 401
    redis = get_redis()
    if not redis:
        return jsonify({"success": False, "message": "Redis no disponible"}), 500
    # Monto inicial
    monto_inicial = float(redis.get(f"caja_inicio:{codigo}") or 0)
    # Monto final
    monto_final = float(redis.get(f"caja:{codigo}") or 0)
    # Órdenes del día (puedes filtrar por fecha si lo deseas)
    key = f"ordenes:{codigo}"
    ordenes = []
    try:
        raw = redis.get(key)
        if raw:
            ordenes = [o for o in json.loads(raw) if o.get("pagada")]
    except Exception:
        pass
    return jsonify(
        {
            "success": True,
            "monto_inicial": monto_inicial,
            "monto_final": monto_final,
            "ordenes": [
                {
                    "total": sum(p["precio"] * p["cantidad"] for p in o["productos"]),
                    "fecha": o.get("fecha"),
                }
                for o in ordenes
            ],
        }
    )


@app.route("/api/cierre-caja", methods=["POST"])
def post_cierre_caja():
    from sqlalchemy import text

    codigo = session.get("empleado_codigo")
    empleado = session.get("empleado_nombre", "Desconocido")
    if not codigo:
        return jsonify({"success": False, "message": "Sesión no válida"}), 401
    data = request.get_json()
    monto_inicial = data.get("monto_inicial", 0)
    monto_final = data.get("monto_final", 0)
    ordenes = data.get("ordenes", [])
    try:
        db.session.execute(
            text(
                """
                INSERT INTO cierre_caja (empleado, fecha, monto_inicial, monto_final, ordenes)
                VALUES (:empleado, NOW(), :monto_inicial, :monto_final, :ordenes)
            """
            ),
            {
                "empleado": empleado,
                "monto_inicial": monto_inicial,
                "monto_final": monto_final,
                "ordenes": json.dumps(ordenes),
            },
        )
        db.session.commit()
    except Exception as e:
        return (
            jsonify(
                {"success": False, "message": f"Error al guardar cierre: {str(e)}"}
            ),
            500,
        )
    return jsonify({"success": True})


# --- Órdenes en Redis ---


def get_ordenes_key():
    codigo = session.get("empleado_codigo")
    return f"ordenes:{codigo}" if codigo else None


@app.route("/api/ordenes", methods=["POST"])
def crear_orden():
    """Guardar una nueva orden en Redis"""
    codigo = session.get("empleado_codigo")
    if not codigo:
        return jsonify({"success": False, "message": "Sesión no válida"}), 401
    data = request.get_json()
    productos = data.get("productos", [])
    if not productos:
        return (
            jsonify({"success": False, "message": "No hay productos en la orden"}),
            400,
        )
    redis = get_redis()
    if not redis:
        return jsonify({"success": False, "message": "Redis no disponible"}), 500
    orden = {"id": str(uuid.uuid4()), "productos": productos, "pagada": False}
    key = get_ordenes_key()
    ordenes = []
    try:
        raw = redis.get(key)
        if raw:
            ordenes = json.loads(raw)
    except Exception:
        pass
    ordenes.append(orden)
    redis.setex(key, 60 * 60, json.dumps(ordenes))  # 1 hora de expiración
    return jsonify({"success": True, "orden": orden}), 200


@app.route("/api/ordenes", methods=["GET"])
def listar_ordenes():
    codigo = session.get("empleado_codigo")
    if not codigo:
        return jsonify({"success": False, "message": "Sesión no válida"}), 401
    redis = get_redis()
    if not redis:
        return jsonify({"success": False, "message": "Redis no disponible"}), 500
    key = get_ordenes_key()
    ordenes = []
    try:
        raw = redis.get(key)
        if raw:
            ordenes = json.loads(raw)
    except Exception:
        pass
    return jsonify({"success": True, "ordenes": ordenes}), 200


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
