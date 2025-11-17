from flask_sqlalchemy import SQLAlchemy
from redis import Redis
import json
import logging

logger = logging.getLogger(__name__)

db = SQLAlchemy()
redis_client = None


# --------------------------------------------
#  DATABASE (PostgreSQL)
# --------------------------------------------
def init_db(app):
    """Inicializa SQLAlchemy"""
    db.init_app(app)

    with app.app_context():
        from sqlalchemy import event
        from sqlalchemy.engine import Engine

        @event.listens_for(Engine, "connect")
        def set_utf8_encoding(dbapi_conn, connection_record):
            try:
                if hasattr(dbapi_conn, "set_client_encoding"):
                    dbapi_conn.set_client_encoding("UTF8")
                elif hasattr(dbapi_conn, "run"):
                    dbapi_conn.run("SET client_encoding = 'UTF8'")
            except Exception as e:
                logger.warning(f"Could not set UTF-8 encoding: {e}")

        db.create_all()
        logger.info("Database initialized successfully with UTF-8 encoding")


# --------------------------------------------
#  REDIS
# --------------------------------------------
def init_redis(app):
    """Inicializa Redis correctamente"""
    global redis_client
    try:
        redis_client = Redis.from_url(app.config["REDIS_URL"], decode_responses=True)
        redis_client.ping()
        logger.info("Redis connected successfully")
    except Exception as e:
        logger.error(f"Redis connection failed: {e}")
        redis_client = None


def get_redis():
    return redis_client


# --------------------------------------------
#  REDIS - SESSIONES
# --------------------------------------------
def save_user_session(user_data, expiration_minutes=15):
    """Guardar sesión de usuario en Redis"""
    redis = get_redis()
    if not redis:
        return None

    try:
        session_key = f"session:{user_data.get('codigo')}"
        redis.setex(session_key, expiration_minutes * 60, json.dumps(user_data))
        return session_key
    except Exception as e:
        logger.warning(f"Failed to save user session in Redis: {e}")
        return None


def get_user_session(codigo):
    """Obtener sesión desde Redis"""
    redis = get_redis()
    if not redis:
        return None

    try:
        key = f"session:{codigo}"
        data = redis.get(key)
        return json.loads(data) if data else None
    except Exception as e:
        logger.warning(f"Failed to get session: {e}")
        return None


# --------------------------------------------
#  REDIS - CAJA
# --------------------------------------------
def save_caja_amount(codigo, amount):
    """Guardar monto inicial de caja"""
    redis = get_redis()
    if not redis:
        return None

    try:
        redis.setex(f"caja:{codigo}", 15 * 60, str(amount))
        return True
    except Exception as e:
        logger.warning(f"Failed to save caja amount: {e}")
        return None


def get_caja_amount(codigo):
    """Obtener monto de caja"""
    redis = get_redis()
    if not redis:
        return None

    try:
        amount = redis.get(f"caja:{codigo}")
        return float(amount) if amount else None
    except Exception as e:
        logger.warning(f"Failed to get caja amount: {e}")
        return None
