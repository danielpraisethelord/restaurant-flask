# 📊 Sistema de Gestión de Descuentos

Sistema completo para crear, administrar y aplicar descuentos en el punto de venta del restaurante.

## 🎯 Características

### ✅ Tipos de Descuentos

- **Porcentaje:** Descuento basado en % (ej: 20% de descuento)
- **Monto Fijo:** Descuento de cantidad específica (ej: $50 de descuento)

### ✅ Aplicabilidad

- **Global:** Se aplica a todos los productos
- **Por Categoría:** Se aplica solo a productos de una categoría específica
- **Por Producto:** Se aplica a un producto individual

### ✅ Gestión Temporal

- Fecha de inicio y fin de vigencia
- Activación/desactivación manual
- Validación automática de vigencia

### ✅ Funcionalidades

- ✅ Crear descuentos personalizados
- ✅ Editar descuentos existentes
- ✅ Activar/desactivar descuentos
- ✅ Eliminar descuentos
- ✅ Cálculo automático en órdenes
- ✅ Vista de descuentos activos
- ✅ Validación de fechas

## 📁 Estructura de Archivos

```
app/
├── models/
│   └── descuento.py              # Modelo de descuento
├── repositories/
│   └── descuento_repository.py   # Acceso a datos
├── services/
│   └── descuento_service.py      # Lógica de negocio
├── api/
│   └── descuento_api.py          # Endpoints REST
├── templates/
│   └── admin/
│       └── descuentos.html       # Vista de administración
└── static/
    └── js/
        └── descuentos.js         # Lógica frontend

migrations/
└── add_descuento_table.sql       # Script de migración
```

## 🗄️ Modelo de Datos

### Tabla: `descuento`

| Campo        | Tipo      | Descripción                       |
| ------------ | --------- | --------------------------------- |
| id           | SERIAL    | ID único                          |
| nombre       | VARCHAR   | Nombre del descuento              |
| descripcion  | TEXT      | Descripción detallada             |
| tipo         | VARCHAR   | 'porcentaje' o 'monto_fijo'       |
| valor        | DECIMAL   | Valor del descuento (% o monto)   |
| aplicable_a  | VARCHAR   | 'global', 'categoria', 'producto' |
| categoria    | VARCHAR   | Categoría (si aplica)             |
| producto_id  | INTEGER   | ID del producto (si aplica)       |
| fecha_inicio | TIMESTAMP | Fecha de inicio de vigencia       |
| fecha_fin    | TIMESTAMP | Fecha de fin de vigencia          |
| activo       | BOOLEAN   | Estado del descuento              |
| created_at   | TIMESTAMP | Fecha de creación                 |
| updated_at   | TIMESTAMP | Fecha de última actualización     |

## 🔌 API Endpoints

### 1. Obtener todos los descuentos

```http
GET /api/descuentos
```

**Respuesta:**

```json
{
  "success": true,
  "descuentos": [
    {
      "id": 1,
      "nombre": "Black Friday",
      "tipo": "porcentaje",
      "valor": 20.0,
      "activo": true,
      ...
    }
  ]
}
```

### 2. Obtener descuentos activos

```http
GET /api/descuentos/activos
```

**Respuesta:**

```json
{
  "success": true,
  "descuentos": [...]
}
```

### 3. Obtener descuento por ID

```http
GET /api/descuentos/:id
```

**Respuesta:**

```json
{
  "success": true,
  "descuento": {
    "id": 1,
    "nombre": "Black Friday",
    ...
  }
}
```

### 4. Crear descuento

```http
POST /api/descuentos
Content-Type: application/json

{
  "nombre": "Black Friday",
  "descripcion": "Descuento especial de temporada",
  "tipo": "porcentaje",
  "valor": 20.0,
  "aplicable_a": "global",
  "categoria": null,
  "producto_id": null,
  "fecha_inicio": "2025-11-17T00:00:00",
  "fecha_fin": "2025-11-30T23:59:59",
  "activo": true
}
```

**Respuesta:**

```json
{
  "success": true,
  "message": "Descuento creado correctamente",
  "descuento": {
    "id": 1,
    ...
  }
}
```

### 5. Actualizar descuento

```http
PUT /api/descuentos/:id
Content-Type: application/json

{
  "nombre": "Black Friday Actualizado",
  "valor": 25.0,
  ...
}
```

### 6. Eliminar descuento

```http
DELETE /api/descuentos/:id
```

**Respuesta:**

```json
{
  "success": true,
  "message": "Descuento eliminado correctamente"
}
```

### 7. Cambiar estado del descuento

```http
PATCH /api/descuentos/:id/estado
Content-Type: application/json

{
  "activo": false
}
```

### 8. Calcular descuentos aplicables

```http
POST /api/descuentos/calcular
Content-Type: application/json

{
  "productos": [
    {
      "id": 1,
      "nombre": "Pizza Margarita",
      "precio": 120.0,
      "cantidad": 2,
      "categoria": "Pizzas"
    }
  ]
}
```

**Respuesta:**

```json
{
  "success": true,
  "productos_con_descuento": [...],
  "descuentos_aplicados": [...],
  "total_descuento": 48.0,
  "subtotal_original": 240.0,
  "subtotal_con_descuento": 192.0
}
```

## 💻 Uso en el Frontend

### Inicializar el módulo

```javascript
const descuentosModule = new DescuentosModule(api);
descuentosModule.inicializar();
```

### Calcular descuentos en una orden

```javascript
const productos = [
  {
    id: 1,
    nombre: "Pizza Margarita",
    precio: 120.0,
    cantidad: 2,
    categoria: "Pizzas",
  },
];

const resultado = await descuentosModule.calcularDescuentos(productos);
console.log("Total descuento:", resultado.total_descuento);
console.log("Nuevo total:", resultado.subtotal_con_descuento);
```

## 🎨 Interfaz de Usuario

### Panel de Administración (`/descuentos`)

**Características:**

- 📋 Tabla con todos los descuentos
- ➕ Botón para crear nuevo descuento
- ✏️ Editar descuentos existentes
- 🗑️ Eliminar descuentos
- 🔄 Activar/desactivar con un clic
- 🔍 Búsqueda en tiempo real
- 📊 Indicadores visuales de estado

**Modal de Creación/Edición:**

- Nombre del descuento
- Descripción
- Tipo (Porcentaje/Monto Fijo)
- Valor del descuento
- Aplicabilidad (Global/Categoría/Producto)
- Selector de categoría/producto (condicional)
- Date pickers para vigencia
- Toggle de activo/inactivo

### Vista de Cajero

**Visualización de descuentos:**

- Badge en productos con descuento activo
- Línea "Descuentos aplicados" en el resumen de la orden
- Total original y total con descuento

## 🔧 Instalación

### 1. Aplicar migración de base de datos

```bash
psql -U postgres -d Restaurant -f migrations/add_descuento_table.sql
```

### 2. Verificar que el blueprint esté registrado

En `app/__init__.py`:

```python
from app.api.descuento_api import descuento_bp
app.register_blueprint(descuento_bp)
```

### 3. Agregar ruta en el menú

En `app/templates/dashboard.html`:

```html
<a href="/descuentos" class="..."> 🏷️ Gestión de Descuentos </a>
```

## 📝 Ejemplos de Uso

### Ejemplo 1: Descuento Global del 15%

```json
{
  "nombre": "Descuento de Inauguración",
  "descripcion": "15% en todos los productos",
  "tipo": "porcentaje",
  "valor": 15.0,
  "aplicable_a": "global",
  "fecha_inicio": "2025-11-17T00:00:00",
  "fecha_fin": "2025-12-31T23:59:59",
  "activo": true
}
```

### Ejemplo 2: $50 de descuento en Pizzas

```json
{
  "nombre": "Promo Pizzas",
  "descripcion": "$50 de descuento en todas las pizzas",
  "tipo": "monto_fijo",
  "valor": 50.0,
  "aplicable_a": "categoria",
  "categoria": "Pizzas",
  "fecha_inicio": "2025-11-17T00:00:00",
  "fecha_fin": "2025-11-24T23:59:59",
  "activo": true
}
```

### Ejemplo 3: 20% en un producto específico

```json
{
  "nombre": "Promo Hamburguesa Clásica",
  "descripcion": "20% en Hamburguesa Clásica",
  "tipo": "porcentaje",
  "valor": 20.0,
  "aplicable_a": "producto",
  "producto_id": 5,
  "fecha_inicio": "2025-11-17T00:00:00",
  "fecha_fin": "2025-11-20T23:59:59",
  "activo": true
}
```

## 🧪 Pruebas

### Validaciones Implementadas

✅ Nombre requerido  
✅ Tipo válido (porcentaje/monto_fijo)  
✅ Valor numérico válido  
✅ Aplicabilidad válida (global/categoria/producto)  
✅ Fechas válidas (inicio < fin)  
✅ Categoría requerida si `aplicable_a = 'categoria'`  
✅ Producto ID requerido si `aplicable_a = 'producto'`  
✅ Validación de vigencia temporal

### Casos de Prueba

```javascript
// 1. Crear descuento global
POST /api/descuentos
{
  "nombre": "Test Global",
  "tipo": "porcentaje",
  "valor": 10,
  "aplicable_a": "global",
  ...
}

// 2. Calcular descuentos
POST /api/descuentos/calcular
{
  "productos": [
    {
      "id": 1,
      "precio": 100,
      "cantidad": 2,
      "categoria": "Pizzas"
    }
  ]
}

// 3. Desactivar descuento
PATCH /api/descuentos/1/estado
{
  "activo": false
}
```

## 🔒 Seguridad

- ✅ Solo administradores pueden acceder a `/descuentos`
- ✅ Validación de datos en backend
- ✅ Sanitización de entradas
- ✅ Manejo de errores con mensajes claros

## 🚀 Próximas Mejoras

- [ ] Descuentos por cliente (clientes VIP)
- [ ] Descuentos acumulables
- [ ] Códigos de cupón
- [ ] Descuentos por volumen (compra 2, lleva 3)
- [ ] Historial de descuentos aplicados
- [ ] Reportes de descuentos más utilizados

## 📞 Soporte

Para dudas o problemas, consulta:

- Documentación de API: `/api/descuentos`
- Logs del servidor: `app.log`
- Código fuente: `app/services/descuento_service.py`

---

**Desarrollado para el Sistema de Restaurante**  
Versión: 1.0.0  
Fecha: Noviembre 2025
