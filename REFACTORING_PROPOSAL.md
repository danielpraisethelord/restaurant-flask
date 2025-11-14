# 🏗️ Propuesta de Refactorización - Sistema de Restaurant POS

## 📊 Análisis del Estado Actual

### Problemas Críticos Identificados

#### 1. **Arquitectura Monolítica**

- ❌ Todo el código de rutas en `app.py` (478 líneas)
- ❌ Lógica de negocio mezclada con controladores
- ❌ Sin separación de responsabilidades
- ❌ Difícil de testear y mantener

#### 2. **Violaciones de Clean Code**

```python
# Ejemplo actual - Múltiples responsabilidades en una ruta
@app.route("/api/ordenes/<int:idx>/pagar", methods=["POST"])
def pagar_orden(idx):
    from sqlalchemy import text  # ❌ Import dentro de función

    codigo = session.get("empleado_codigo")  # ❌ Acceso directo a session
    empleado_nombre = session.get("empleado_nombre", "Desconocido")

    # ❌ Lógica de Redis mezclada
    redis = get_redis()
    # ❌ Validaciones inline
    # ❌ Lógica de negocio en controlador
    # ❌ Queries SQL raw
    # ❌ Sin manejo consistente de errores
```

#### 3. **Gestión de Datos Problemática**

- ❌ Queries SQL raw con `text()` en lugar de ORM
- ❌ Sin repositorios o capa de abstracción
- ❌ Mezcla de Redis y PostgreSQL sin estrategia clara
- ❌ Sin transacciones consistentes

#### 4. **Seguridad y Validación**

- ❌ Sin validación de schemas (no usa marshmallow/pydantic)
- ❌ Autenticación en session sin JWT
- ❌ Sin decoradores de autorización
- ❌ Manejo de errores inconsistente

#### 5. **Configuración y Entornos**

- ❌ Un solo archivo de configuración
- ❌ Sin diferenciación dev/staging/production
- ❌ Secrets en código (SECRET_KEY hardcoded)
- ❌ Sin variables de entorno documentadas

#### 6. **Frontend**

- ❌ JavaScript vanilla sin modularización
- ❌ Lógica duplicada en múltiples archivos
- ❌ Sin componentes reutilizables
- ❌ Sin manejo centralizado de estado

#### 7. **Testing**

- ❌ Sin tests unitarios
- ❌ Sin tests de integración
- ❌ Sin fixtures
- ❌ Código no testeable por acoplamiento

---

## 🎯 Nueva Arquitectura Propuesta

### Estructura de Directorios

```
restaurant/
│
├── app/
│   ├── __init__.py              # Application Factory
│   │
│   ├── api/                     # API Blueprints
│   │   ├── __init__.py
│   │   ├── v1/
│   │   │   ├── __init__.py
│   │   │   ├── auth.py          # Autenticación
│   │   │   ├── productos.py     # Productos endpoints
│   │   │   ├── ordenes.py       # Órdenes endpoints
│   │   │   ├── caja.py          # Caja endpoints
│   │   │   └── empleados.py     # Empleados endpoints
│   │   │
│   │   └── middlewares/
│   │       ├── __init__.py
│   │       ├── auth.py          # Auth middleware
│   │       ├── error_handler.py # Error handlers
│   │       └── rate_limiter.py  # Rate limiting
│   │
│   ├── models/                  # SQLAlchemy Models
│   │   ├── __init__.py
│   │   ├── empleado.py
│   │   ├── producto.py
│   │   ├── orden.py
│   │   ├── caja.py
│   │   └── base.py              # Base model con métodos comunes
│   │
│   ├── schemas/                 # Marshmallow/Pydantic Schemas
│   │   ├── __init__.py
│   │   ├── empleado_schema.py
│   │   ├── producto_schema.py
│   │   ├── orden_schema.py
│   │   └── caja_schema.py
│   │
│   ├── services/                # Lógica de Negocio
│   │   ├── __init__.py
│   │   ├── auth_service.py
│   │   ├── producto_service.py
│   │   ├── orden_service.py
│   │   ├── caja_service.py
│   │   └── cache_service.py     # Abstracción de Redis
│   │
│   ├── repositories/            # Data Access Layer
│   │   ├── __init__.py
│   │   ├── base_repository.py
│   │   ├── empleado_repository.py
│   │   ├── producto_repository.py
│   │   ├── orden_repository.py
│   │   └── caja_repository.py
│   │
│   ├── utils/                   # Utilidades
│   │   ├── __init__.py
│   │   ├── decorators.py        # @require_role, @cache, etc.
│   │   ├── validators.py        # Validaciones custom
│   │   ├── exceptions.py        # Custom exceptions
│   │   ├── responses.py         # Response builders
│   │   └── constants.py         # Constantes
│   │
│   ├── templates/               # Jinja2 Templates
│   │   ├── layouts/
│   │   │   ├── base.html
│   │   │   └── dashboard.html
│   │   │
│   │   ├── components/          # Componentes reutilizables
│   │   │   ├── navbar.html
│   │   │   ├── producto_card.html
│   │   │   ├── orden_item.html
│   │   │   └── modals/
│   │   │       ├── pago_modal.html
│   │   │       └── cierre_caja_modal.html
│   │   │
│   │   ├── auth/
│   │   │   ├── login.html
│   │   │   └── inicio_caja.html
│   │   │
│   │   ├── productos/
│   │   │   └── index.html
│   │   │
│   │   └── dashboard/
│   │       └── index.html
│   │
│   └── static/
│       ├── css/
│       │   ├── main.css
│       │   └── components.css
│       │
│       ├── js/
│       │   ├── main.js
│       │   ├── api/              # API clients
│       │   │   ├── client.js
│       │   │   ├── productos.js
│       │   │   ├── ordenes.js
│       │   │   └── caja.js
│       │   │
│       │   ├── components/       # JS Components
│       │   │   ├── ProductGrid.js
│       │   │   ├── OrderCart.js
│       │   │   └── PaymentModal.js
│       │   │
│       │   └── utils/
│       │       ├── formatter.js
│       │       ├── validator.js
│       │       └── storage.js
│       │
│       └── img/
│           └── icons/
│
├── config/                      # Configuraciones
│   ├── __init__.py
│   ├── base.py                  # Config base
│   ├── development.py
│   ├── production.py
│   ├── testing.py
│   └── logging.py
│
├── migrations/                  # Alembic migrations
│   ├── versions/
│   └── env.py
│
├── tests/                       # Tests
│   ├── __init__.py
│   ├── conftest.py              # Pytest fixtures
│   │
│   ├── unit/
│   │   ├── test_services/
│   │   ├── test_repositories/
│   │   └── test_utils/
│   │
│   ├── integration/
│   │   ├── test_api/
│   │   └── test_database/
│   │
│   └── fixtures/
│       ├── empleados.json
│       └── productos.json
│
├── scripts/                     # Scripts de utilidad
│   ├── seed_database.py
│   ├── reset_redis.py
│   └── check_health.py
│
├── .env.example
├── .env.development
├── .env.production
├── .gitignore
├── requirements.txt
├── requirements-dev.txt
├── pytest.ini
├── alembic.ini
├── wsgi.py                      # Production WSGI
└── run.py                       # Development runner
```

---

## 🔧 Implementación por Capas

### 1. **Application Factory Pattern**

```python
# app/__init__.py
from flask import Flask
from config import get_config
import logging.config

def create_app(config_name='development'):
    """Application Factory Pattern"""
    app = Flask(__name__)

    # Load configuration
    config = get_config(config_name)
    app.config.from_object(config)

    # Setup logging
    logging.config.dictConfig(config.LOGGING_CONFIG)

    # Initialize extensions
    init_extensions(app)

    # Register blueprints
    register_blueprints(app)

    # Register error handlers
    register_error_handlers(app)

    # Register CLI commands
    register_cli_commands(app)

    return app

def init_extensions(app):
    """Initialize Flask extensions"""
    from app.extensions import db, migrate, redis_client, cors, limiter

    db.init_app(app)
    migrate.init_app(app, db)
    redis_client.init_app(app)
    cors.init_app(app, resources={r"/api/*": {"origins": "*"}})
    limiter.init_app(app)

def register_blueprints(app):
    """Register all blueprints"""
    from app.api.v1 import api_v1
    from app.web import web_bp

    app.register_blueprint(api_v1, url_prefix='/api/v1')
    app.register_blueprint(web_bp)

def register_error_handlers(app):
    """Register error handlers"""
    from app.api.middlewares.error_handler import (
        handle_validation_error,
        handle_not_found,
        handle_unauthorized,
        handle_internal_error
    )

    app.register_error_handler(400, handle_validation_error)
    app.register_error_handler(404, handle_not_found)
    app.register_error_handler(401, handle_unauthorized)
    app.register_error_handler(500, handle_internal_error)

def register_cli_commands(app):
    """Register CLI commands"""
    from app.cli import seed_db, reset_redis

    app.cli.add_command(seed_db)
    app.cli.add_command(reset_redis)
```

### 2. **Configuración por Entornos**

```python
# config/base.py
import os
from datetime import timedelta

class BaseConfig:
    """Base configuration"""
    SECRET_KEY = os.getenv('SECRET_KEY')

    # Database
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {
        'pool_pre_ping': True,
        'pool_recycle': 3600,
        'connect_args': {
            'client_encoding': 'utf8',
            'options': '-c client_encoding=utf8'
        }
    }

    # Redis
    REDIS_URL = os.getenv('REDIS_URL', 'redis://localhost:6379/0')

    # Session
    SESSION_TYPE = 'redis'
    PERMANENT_SESSION_LIFETIME = timedelta(hours=1)

    # JWT
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY')
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=1)
    JWT_REFRESH_TOKEN_EXPIRES = timedelta(days=30)

    # Rate limiting
    RATELIMIT_STORAGE_URL = os.getenv('REDIS_URL')
    RATELIMIT_STRATEGY = 'fixed-window'

    # Pagination
    DEFAULT_PAGE_SIZE = 20
    MAX_PAGE_SIZE = 100

# config/development.py
class DevelopmentConfig(BaseConfig):
    """Development configuration"""
    DEBUG = True
    TESTING = False

    SQLALCHEMY_DATABASE_URI = os.getenv(
        'DATABASE_URL',
        'postgresql://postgres:root@localhost:5432/restaurant'
    )

    # Development-specific settings
    SQLALCHEMY_ECHO = True  # Log SQL queries
    EXPLAIN_TEMPLATE_LOADING = True

# config/production.py
class ProductionConfig(BaseConfig):
    """Production configuration"""
    DEBUG = False
    TESTING = False

    SQLALCHEMY_DATABASE_URI = os.getenv('DATABASE_URL')

    # Security
    SESSION_COOKIE_SECURE = True
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = 'Lax'

    # Performance
    SEND_FILE_MAX_AGE_DEFAULT = 31536000  # 1 year cache

# config/__init__.py
def get_config(env='development'):
    """Get configuration by environment"""
    configs = {
        'development': DevelopmentConfig,
        'production': ProductionConfig,
        'testing': TestingConfig
    }
    return configs.get(env, DevelopmentConfig)
```

### 3. **Base Repository Pattern**

```python
# app/repositories/base_repository.py
from typing import TypeVar, Generic, List, Optional
from sqlalchemy.orm import Query
from app.extensions import db

T = TypeVar('T')

class BaseRepository(Generic[T]):
    """Base repository with common CRUD operations"""

    def __init__(self, model: T):
        self.model = model
        self.session = db.session

    def get_by_id(self, id: int) -> Optional[T]:
        """Get entity by ID"""
        return self.session.query(self.model).get(id)

    def get_all(self, filters: dict = None, page: int = 1,
                per_page: int = 20) -> tuple[List[T], int]:
        """Get all entities with pagination"""
        query = self._apply_filters(self.session.query(self.model), filters)

        total = query.count()
        items = query.offset((page - 1) * per_page).limit(per_page).all()

        return items, total

    def create(self, **kwargs) -> T:
        """Create new entity"""
        entity = self.model(**kwargs)
        self.session.add(entity)
        self.session.commit()
        return entity

    def update(self, id: int, **kwargs) -> Optional[T]:
        """Update entity"""
        entity = self.get_by_id(id)
        if entity:
            for key, value in kwargs.items():
                setattr(entity, key, value)
            self.session.commit()
        return entity

    def delete(self, id: int) -> bool:
        """Delete entity"""
        entity = self.get_by_id(id)
        if entity:
            self.session.delete(entity)
            self.session.commit()
            return True
        return False

    def _apply_filters(self, query: Query, filters: dict) -> Query:
        """Apply filters to query"""
        if not filters:
            return query

        for key, value in filters.items():
            if hasattr(self.model, key):
                query = query.filter(getattr(self.model, key) == value)

        return query

# app/repositories/producto_repository.py
from app.repositories.base_repository import BaseRepository
from app.models.producto import Producto
from typing import List

class ProductoRepository(BaseRepository[Producto]):
    """Repository for Producto"""

    def __init__(self):
        super().__init__(Producto)

    def get_by_categoria(self, categoria: str) -> List[Producto]:
        """Get products by category"""
        return self.session.query(self.model)\
            .filter_by(categoria=categoria)\
            .all()

    def get_disponibles(self) -> List[Producto]:
        """Get available products"""
        return self.session.query(self.model)\
            .filter_by(status='disponible')\
            .all()

    def search(self, query: str) -> List[Producto]:
        """Search products by name or description"""
        search_pattern = f"%{query}%"
        return self.session.query(self.model)\
            .filter(
                (self.model.nombre.ilike(search_pattern)) |
                (self.model.descripcion.ilike(search_pattern))
            ).all()
```

### 4. **Service Layer**

```python
# app/services/producto_service.py
from typing import List, Optional
from app.repositories.producto_repository import ProductoRepository
from app.schemas.producto_schema import ProductoSchema, ProductoCreateSchema
from app.utils.exceptions import ValidationError, NotFoundError
from app.services.cache_service import CacheService

class ProductoService:
    """Business logic for productos"""

    def __init__(self):
        self.repository = ProductoRepository()
        self.cache = CacheService()
        self.schema = ProductoSchema()

    def get_all_productos(self, categoria: Optional[str] = None,
                         page: int = 1, per_page: int = 20):
        """Get all products with optional category filter"""

        # Try cache first
        cache_key = f"productos:{categoria or 'all'}:{page}:{per_page}"
        cached = self.cache.get(cache_key)
        if cached:
            return cached

        if categoria and categoria != 'Todos':
            productos = self.repository.get_by_categoria(categoria)
            total = len(productos)
        else:
            productos, total = self.repository.get_all(page=page, per_page=per_page)

        result = {
            'productos': self.schema.dump(productos, many=True),
            'total': total,
            'page': page,
            'per_page': per_page
        }

        # Cache for 5 minutes
        self.cache.set(cache_key, result, ttl=300)

        return result

    def get_producto_by_id(self, producto_id: int):
        """Get product by ID"""
        producto = self.repository.get_by_id(producto_id)
        if not producto:
            raise NotFoundError(f"Producto {producto_id} no encontrado")

        return self.schema.dump(producto)

    def create_producto(self, data: dict):
        """Create new product"""
        # Validate data
        schema = ProductoCreateSchema()
        validated_data = schema.load(data)

        # Create product
        producto = self.repository.create(**validated_data)

        # Invalidate cache
        self.cache.delete_pattern("productos:*")

        return self.schema.dump(producto)

    def update_producto(self, producto_id: int, data: dict):
        """Update product"""
        producto = self.repository.get_by_id(producto_id)
        if not producto:
            raise NotFoundError(f"Producto {producto_id} no encontrado")

        updated = self.repository.update(producto_id, **data)

        # Invalidate cache
        self.cache.delete_pattern("productos:*")

        return self.schema.dump(updated)
```

### 5. **API Blueprint con Decoradores**

```python
# app/api/v1/productos.py
from flask import Blueprint, request
from app.services.producto_service import ProductoService
from app.utils.decorators import require_role, validate_schema, handle_errors
from app.utils.responses import success_response, error_response
from app.schemas.producto_schema import ProductoCreateSchema

bp = Blueprint('productos', __name__)
producto_service = ProductoService()

@bp.route('/', methods=['GET'])
@handle_errors
@require_role(['cajero', 'gerente', 'administrador'])
def get_productos():
    """
    Get all products
    ---
    Query Parameters:
        - categoria: str (optional)
        - page: int (default: 1)
        - per_page: int (default: 20)
    """
    categoria = request.args.get('categoria')
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)

    result = producto_service.get_all_productos(
        categoria=categoria,
        page=page,
        per_page=per_page
    )

    return success_response(data=result)

@bp.route('/<int:producto_id>', methods=['GET'])
@handle_errors
@require_role(['cajero', 'gerente', 'administrador'])
def get_producto(producto_id: int):
    """Get product by ID"""
    producto = producto_service.get_producto_by_id(producto_id)
    return success_response(data=producto)

@bp.route('/', methods=['POST'])
@handle_errors
@require_role(['administrador'])
@validate_schema(ProductoCreateSchema)
def create_producto():
    """Create new product (admin only)"""
    data = request.get_json()
    producto = producto_service.create_producto(data)
    return success_response(data=producto, status=201)

# app/api/v1/__init__.py
from flask import Blueprint

api_v1 = Blueprint('api_v1', __name__)

from app.api.v1 import auth, productos, ordenes, caja

api_v1.register_blueprint(auth.bp, url_prefix='/auth')
api_v1.register_blueprint(productos.bp, url_prefix='/productos')
api_v1.register_blueprint(ordenes.bp, url_prefix='/ordenes')
api_v1.register_blueprint(caja.bp, url_prefix='/caja')
```

### 6. **Decoradores Personalizados**

```python
# app/utils/decorators.py
from functools import wraps
from flask import session, jsonify, request
from app.utils.exceptions import UnauthorizedError
from marshmallow import ValidationError

def require_role(allowed_roles: list):
    """Decorator to check user role"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            empleado_rol = session.get('empleado_rol')

            if not empleado_rol:
                raise UnauthorizedError("No hay sesión activa")

            if empleado_rol not in allowed_roles:
                raise UnauthorizedError(
                    f"Rol '{empleado_rol}' no tiene permisos para esta acción"
                )

            return f(*args, **kwargs)
        return decorated_function
    return decorator

def validate_schema(schema_class):
    """Decorator to validate request data with marshmallow"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            schema = schema_class()
            try:
                data = request.get_json()
                validated_data = schema.load(data)
                request.validated_data = validated_data
            except ValidationError as err:
                return jsonify({
                    'success': False,
                    'errors': err.messages
                }), 400

            return f(*args, **kwargs)
        return decorated_function
    return decorator

def handle_errors(f):
    """Decorator to handle exceptions"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        try:
            return f(*args, **kwargs)
        except Exception as e:
            from app.utils.exceptions import handle_exception
            return handle_exception(e)
    return decorated_function

def cache_result(ttl=300):
    """Decorator to cache function results"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            from app.services.cache_service import CacheService
            cache = CacheService()

            # Generate cache key
            cache_key = f"{f.__name__}:{str(args)}:{str(kwargs)}"

            # Try to get from cache
            cached = cache.get(cache_key)
            if cached:
                return cached

            # Execute function
            result = f(*args, **kwargs)

            # Store in cache
            cache.set(cache_key, result, ttl=ttl)

            return result
        return decorated_function
    return decorator
```

### 7. **Schemas con Marshmallow**

```python
# app/schemas/producto_schema.py
from marshmallow import Schema, fields, validates, ValidationError, post_load
from app.models.producto import StatusEnum

class ProductoSchema(Schema):
    """Schema for Producto serialization"""
    id = fields.Int(dump_only=True)
    categoria = fields.Str(required=True)
    nombre = fields.Str(required=True)
    costo = fields.Decimal(as_string=True, required=True)
    precio = fields.Decimal(as_string=True, required=True)
    descripcion = fields.Str(allow_none=True)
    img = fields.Str(allow_none=True)
    status = fields.Str(dump_default='disponible')

    @validates('precio')
    def validate_precio(self, value):
        if value <= 0:
            raise ValidationError("El precio debe ser mayor a 0")

    @validates('costo')
    def validate_costo(self, value):
        if value <= 0:
            raise ValidationError("El costo debe ser mayor a 0")

class ProductoCreateSchema(ProductoSchema):
    """Schema for creating productos"""
    class Meta:
        exclude = ('id',)

class ProductoUpdateSchema(Schema):
    """Schema for updating productos (all fields optional)"""
    categoria = fields.Str()
    nombre = fields.Str()
    precio = fields.Decimal(as_string=True)
    descripcion = fields.Str()
    img = fields.Str()
    status = fields.Str()
```

### 8. **Custom Exceptions**

```python
# app/utils/exceptions.py
class BaseAPIException(Exception):
    """Base exception for API"""
    status_code = 500
    message = "Error interno del servidor"

    def __init__(self, message=None, payload=None):
        super().__init__()
        if message:
            self.message = message
        self.payload = payload

    def to_dict(self):
        rv = dict(self.payload or ())
        rv['success'] = False
        rv['message'] = self.message
        return rv

class ValidationError(BaseAPIException):
    status_code = 400
    message = "Error de validación"

class NotFoundError(BaseAPIException):
    status_code = 404
    message = "Recurso no encontrado"

class UnauthorizedError(BaseAPIException):
    status_code = 401
    message = "No autorizado"

class ForbiddenError(BaseAPIException):
    status_code = 403
    message = "Acceso prohibido"

# app/api/middlewares/error_handler.py
from flask import jsonify
from app.utils.exceptions import BaseAPIException

def handle_exception(error):
    """Global exception handler"""
    if isinstance(error, BaseAPIException):
        response = jsonify(error.to_dict())
        response.status_code = error.status_code
        return response

    # Unhandled exception
    response = jsonify({
        'success': False,
        'message': 'Error interno del servidor'
    })
    response.status_code = 500
    return response
```

### 9. **Frontend Modularizado**

```javascript
// static/js/api/client.js
class APIClient {
  constructor(baseURL = "/api/v1") {
    this.baseURL = baseURL;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const config = {
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw new APIError(data.message, response.status, data);
      }

      return data;
    } catch (error) {
      if (error instanceof APIError) throw error;
      throw new APIError("Error de conexión", 500);
    }
  }

  get(endpoint, params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const url = queryString ? `${endpoint}?${queryString}` : endpoint;
    return this.request(url, { method: "GET" });
  }

  post(endpoint, data) {
    return this.request(endpoint, {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  put(endpoint, data) {
    return this.request(endpoint, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  delete(endpoint) {
    return this.request(endpoint, { method: "DELETE" });
  }
}

class APIError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

// static/js/api/productos.js
class ProductosAPI {
  constructor() {
    this.client = new APIClient();
  }

  async getAll(filters = {}) {
    return this.client.get("/productos", filters);
  }

  async getById(id) {
    return this.client.get(`/productos/${id}`);
  }

  async getCategorias() {
    return this.client.get("/productos/categorias");
  }
}

// static/js/components/ProductGrid.js
class ProductGrid {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.api = new ProductosAPI();
  }

  async load(filters = {}) {
    try {
      this.showLoading();
      const response = await this.api.getAll(filters);
      this.render(response.data.productos);
    } catch (error) {
      this.showError(error.message);
    }
  }

  render(productos) {
    this.container.innerHTML = productos
      .map((p) => this.productTemplate(p))
      .join("");
  }

  productTemplate(producto) {
    return `
            <div class="product-card" data-id="${producto.id}">
                <img src="${producto.img}" alt="${producto.nombre}">
                <h3>${producto.nombre}</h3>
                <p class="price">$${producto.precio}</p>
                <button onclick="addToCart(${producto.id})">
                    Agregar
                </button>
            </div>
        `;
  }

  showLoading() {
    this.container.innerHTML = '<div class="loading">Cargando...</div>';
  }

  showError(message) {
    this.container.innerHTML = `<div class="error">${message}</div>`;
  }
}
```

---

## 📋 Roadmap de Migración (Sin Romper el Sistema)

### **Fase 1: Preparación (Semana 1)**

#### 1.1 Setup Inicial

```bash
# Crear branch de desarrollo
git checkout -b refactor/architecture

# Instalar dependencias adicionales
pip install marshmallow flask-migrate pytest pytest-cov
```

#### 1.2 Crear estructura de directorios

```bash
mkdir -p app/{api/{v1,middlewares},models,schemas,services,repositories,utils}
mkdir -p config tests/{unit,integration,fixtures}
```

#### 1.3 Variables de entorno

```bash
# Crear .env files
cp .env.example .env.development
cp .env.example .env.production
```

### **Fase 2: Migración de Modelos (Semana 1-2)**

```python
# 1. Mover models.py a app/models/
# 2. Separar en archivos individuales
# 3. Agregar métodos comunes a base.py
# 4. Mantener imports compatibles en models.py original

# models.py (compatibility layer)
from app.models import *  # noqa
```

### **Fase 3: Capa de Repositorio (Semana 2)**

```python
# 1. Crear base_repository.py
# 2. Crear repositorios específicos
# 3. Refactorizar queries SQL raw
# 4. Tests unitarios para cada repositorio
```

### **Fase 4: Capa de Servicio (Semana 2-3)**

```python
# 1. Extraer lógica de negocio de app.py
# 2. Crear servicios por dominio
# 3. Implementar cache_service
# 4. Tests unitarios con mocks
```

### **Fase 5: Schemas y Validación (Semana 3)**

```python
# 1. Crear schemas con Marshmallow
# 2. Reemplazar validaciones inline
# 3. Tests de validación
```

### **Fase 6: Blueprints (Semana 3-4)**

```python
# 1. Crear blueprint api_v1
# 2. Migrar rutas una por una
# 3. Mantener rutas originales apuntando a nuevos blueprints
# 4. Tests de integración

# app.py (durante migración)
@app.route('/api/productos')
def old_get_productos():
    # Redirect to new blueprint
    from app.api.v1.productos import get_productos
    return get_productos()
```

### **Fase 7: Frontend (Semana 4-5)**

```javascript
// 1. Crear APIClient
// 2. Modularizar JS
// 3. Refactorizar templates con componentes
// 4. Mantener compatibilidad con código antiguo
```

### **Fase 8: Testing Completo (Semana 5-6)**

```python
# 1. Tests unitarios (coverage > 80%)
# 2. Tests de integración
# 3. Tests e2e con Selenium
# 4. Load testing
```

### **Fase 9: Deployment (Semana 6)**

```bash
# 1. Configurar CI/CD
# 2. Deploy a staging
# 3. Smoke tests
# 4. Deploy a producción
# 5. Rollback plan
```

### **Fase 10: Cleanup (Semana 7)**

```python
# 1. Eliminar código legacy
# 2. Actualizar documentación
# 3. Code review final
```

---

## 🧪 Estrategia de Testing

### Estructura de Tests

```python
# tests/conftest.py
import pytest
from app import create_app
from app.extensions import db

@pytest.fixture
def app():
    """Create application for testing"""
    app = create_app('testing')

    with app.app_context():
        db.create_all()
        yield app
        db.session.remove()
        db.drop_all()

@pytest.fixture
def client(app):
    """Test client"""
    return app.test_client()

@pytest.fixture
def empleado_cajero(app):
    """Create test cajero"""
    from app.models import Empleado, RolEnum
    empleado = Empleado(
        nombre='Test Cajero',
        codigo='1234',
        rol=RolEnum.CAJERO
    )
    db.session.add(empleado)
    db.session.commit()
    return empleado

# tests/unit/test_services/test_producto_service.py
import pytest
from app.services.producto_service import ProductoService
from app.utils.exceptions import NotFoundError

def test_get_producto_by_id_success(app, mock_producto):
    service = ProductoService()
    producto = service.get_producto_by_id(mock_producto.id)

    assert producto['id'] == mock_producto.id
    assert producto['nombre'] == mock_producto.nombre

def test_get_producto_by_id_not_found(app):
    service = ProductoService()

    with pytest.raises(NotFoundError):
        service.get_producto_by_id(9999)

# tests/integration/test_api/test_productos_api.py
def test_get_productos_unauthorized(client):
    response = client.get('/api/v1/productos/')
    assert response.status_code == 401

def test_get_productos_success(client, auth_headers):
    response = client.get(
        '/api/v1/productos/',
        headers=auth_headers
    )

    assert response.status_code == 200
    data = response.get_json()
    assert data['success'] is True
    assert 'productos' in data['data']
```

---

## 🚀 Mejores Prácticas Implementadas

### 1. **SOLID Principles**

- ✅ Single Responsibility: Cada clase tiene una responsabilidad
- ✅ Open/Closed: Extensible sin modificar código existente
- ✅ Liskov Substitution: Repositorios intercambiables
- ✅ Interface Segregation: Interfaces pequeñas y específicas
- ✅ Dependency Inversion: Dependencias inyectadas

### 2. **Design Patterns**

- ✅ Factory Pattern (create_app)
- ✅ Repository Pattern (data access)
- ✅ Service Layer Pattern (business logic)
- ✅ Decorator Pattern (auth, validation)
- ✅ Strategy Pattern (cache backends)

### 3. **Security**

- ✅ Input validation con schemas
- ✅ SQL injection protection (ORM)
- ✅ XSS protection (Jinja2 escaping)
- ✅ CSRF tokens
- ✅ Rate limiting
- ✅ Secrets en variables de entorno

### 4. **Performance**

- ✅ Database connection pooling
- ✅ Redis caching
- ✅ Query optimization
- ✅ Lazy loading
- ✅ Pagination

### 5. **Code Quality**

- ✅ Type hints
- ✅ Docstrings
- ✅ Linting (flake8, black)
- ✅ Testing (pytest)
- ✅ Coverage > 80%

---

## 📊 Beneficios de la Refactorización

| Aspecto               | Antes      | Después       |
| --------------------- | ---------- | ------------- |
| **Líneas en app.py**  | 478        | ~50 (factory) |
| **Testabilidad**      | 0%         | >80%          |
| **Acoplamiento**      | Alto       | Bajo          |
| **Mantenibilidad**    | Difícil    | Fácil         |
| **Escalabilidad**     | Limitada   | Alta          |
| **Onboarding**        | >2 semanas | <3 días       |
| **Debug Time**        | Alto       | Bajo          |
| **Deploy Confidence** | Bajo       | Alto          |

---

## 🎓 Recursos de Aprendizaje

### Documentación

- [Flask Blueprints](https://flask.palletsprojects.com/en/2.3.x/blueprints/)
- [Marshmallow](https://marshmallow.readthedocs.io/)
- [Repository Pattern](https://www.cosmicpython.com/book/chapter_02_repository.html)
- [Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html)

### Libros

- "Clean Code" - Robert C. Martin
- "Architecture Patterns with Python" - Harry Percival
- "Flask Web Development" - Miguel Grinberg

---

## ✅ Checklist de Migración

### Pre-requisitos

- [ ] Backup de base de datos
- [ ] Tests de aceptación actuales funcionando
- [ ] Branch protegido en git
- [ ] Ambiente de staging disponible

### Durante Migración

- [ ] Cada cambio tiene tests
- [ ] Cobertura de tests >80%
- [ ] CI/CD pasa en cada commit
- [ ] Documentación actualizada
- [ ] Code review aprobado

### Post-Migración

- [ ] Performance monitoring
- [ ] Error tracking (Sentry)
- [ ] Logs centralizados
- [ ] Alertas configuradas
- [ ] Rollback plan documentado

---

## 🎯 Conclusión

Esta refactorización transforma tu aplicación monolítica en una **arquitectura moderna, escalable y mantenible** siguiendo las mejores prácticas de la industria.

**Próximos pasos sugeridos:**

1. Revisar y aprobar propuesta
2. Crear tickets en sistema de gestión
3. Comenzar con Fase 1
4. Revisiones semanales de progreso

**Tiempo estimado total:** 6-7 semanas
**Esfuerzo:** 1 desarrollador full-time

¿Deseas que comience con la implementación de alguna fase específica?
