from flask_sqlalchemy import SQLAlchemy
from redis import Redis
import json
import logging

logger = logging.getLogger(__name__)

db = SQLAlchemy()
redis_client = None


def init_db(app):
    """Initialize database connection"""
    db.init_app(app)
    with app.app_context():
        try:
            # Set client encoding to UTF-8 on each connection
            from sqlalchemy import event
            from sqlalchemy.engine import Engine

            @event.listens_for(Engine, "connect")
            def set_utf8_encoding(dbapi_conn, connection_record):
                """Set UTF-8 encoding on each PostgreSQL connection"""
                try:
                    # For PostgreSQL (psycopg2)
                    if hasattr(dbapi_conn, "set_client_encoding"):
                        dbapi_conn.set_client_encoding("UTF8")
                    # For pg8000
                    elif hasattr(dbapi_conn, "run"):
                        dbapi_conn.run("SET client_encoding = 'UTF8'")
                except Exception as e:
                    logger.warning(f"Could not set UTF-8 encoding: {e}")

            db.create_all()
            logger.info("Database initialized successfully with UTF-8 encoding")
        except Exception as e:
            logger.error(f"Error initializing database: {e}")
            raise


def init_redis(app):
    """Initialize Redis connection"""
    global redis_client  # noqa: PLW0603
    try:
        redis_client = Redis.from_url(app.config["REDIS_URL"], decode_responses=True)
        # Test connection
        redis_client.ping()
        logger.info("Redis connected successfully")
        return redis_client
    except Exception as e:
        logger.warning(
            f"Redis connection failed: {e}. Application will continue without Redis."
        )
        redis_client = None
        return None


def get_redis():
    """Get Redis client"""
    return redis_client


def save_user_session(user_data, expiration_minutes=15):
    """Save user session in Redis"""
    redis = get_redis()
    if redis:
        try:
            session_key = f"session:{user_data.get('codigo')}"
            redis.setex(session_key, expiration_minutes * 60, json.dumps(user_data))
            return session_key
        except Exception as e:
            logger.warning(f"Failed to save user session in Redis: {e}")
            return None
    return None


def get_user_session(codigo):
    """Get user session from Redis"""
    redis = get_redis()
    if redis:
        try:
            session_key = f"session:{codigo}"
            data = redis.get(session_key)
            if data:
                return json.loads(data)
        except Exception as e:
            logger.warning(f"Failed to get user session from Redis: {e}")
            return None
    return None


def save_caja_amount(codigo, amount):
    """Save cash register initial amount in Redis"""
    redis = get_redis()
    if redis:
        try:
            caja_key = f"caja:{codigo}"
            redis.setex(caja_key, 15 * 60, str(amount))  # 15 minutes expiration
            return caja_key
        except Exception as e:
            logger.warning(f"Failed to save caja amount in Redis: {e}")
            return None
    return None


def get_caja_amount(codigo):
    """Get cash register amount from Redis"""
    redis = get_redis()
    if redis:
        try:
            caja_key = f"caja:{codigo}"
            amount = redis.get(caja_key)
            if amount:
                return float(amount)
        except Exception as e:
            logger.warning(f"Failed to get caja amount from Redis: {e}")
            return None
    return None
