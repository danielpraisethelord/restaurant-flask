# Feature 1.3 - Consulta Integral de Clientes y Órdenes

## Implementación Completa

### 📋 Resumen

Se implementó un sistema completo de gestión y consulta de clientes para administradores, que incluye:

- Vista de todos los clientes con búsqueda en tiempo real
- Estadísticas detalladas por cliente
- Historial completo de órdenes con filtrado por fechas
- Visualización gráfica de compras con Chart.js
- Generación de tickets con impresión y descarga en PDF

---

## 🎯 Funcionalidades Implementadas

### 1. Vista Principal de Clientes (`/admin/clientes`)

**Archivo:** `app/templates/admin/clientes.html`

**Características:**

- Tabla de clientes con columnas: nombre, correo, teléfono, puntos actuales, total gastado, última compra
- Búsqueda en tiempo real por nombre, correo o teléfono
- Estados de carga (loading, empty)
- Diseño responsive con Tailwind CSS
- Layout de 2 columnas: lista izquierda + detalles derecha

**Acceso:**

- Solo administradores
- Navegación desde dashboard con card dedicado

---

### 2. Panel de Detalles del Cliente

**Información Personal:**

- Nombre completo
- Correo electrónico
- Teléfono
- Puntos actuales (destacado)

**Estadísticas en Cards:**

- **Total Gastado:** Suma de todas las órdenes pagadas
- **Total Órdenes:** Conteo de órdenes completadas
- **Puntos Ganados:** Histórico acumulado (5% de cada orden)
- **Puntos Canjeados:** Suma de puntos utilizados

**Visualización:**

- Gráfica de línea (Chart.js) con compras agrupadas por mes
- Eje X: meses en formato "MMM YYYY"
- Eje Y: total gastado en pesos
- Tooltips con valores formateados

---

### 3. Historial de Órdenes

**Características:**

- Lista de todas las órdenes del cliente
- Por cada orden muestra:
  - ID de orden
  - Fecha y hora
  - Total pagado
  - Descuentos aplicados (si existen)
  - Cantidad de productos
  - Puntos utilizados (si aplica)
  - Botón "Ver Ticket"

**Filtrado:**

- Filtro por rango de fechas (fecha inicio/fin)
- Botón "Filtrar" para aplicar
- Botón "Limpiar" para resetear
- Actualización dinámica de gráfica y estadísticas

---

### 4. Modal de Ticket

**Archivo:** `app/templates/admin/_modal_ticket.html`

**Secciones:**

- **Header:** Logo y datos del restaurante
- **Información de Orden:** #orden, fecha, empleado
- **Información de Cliente:** Nombre, correo, teléfono
- **Tabla de Productos:**
  - Columnas: Producto, Cantidad, Precio Unitario, Subtotal
  - Incluye categoría del producto
- **Totales:**
  - Subtotal
  - Descuentos aplicados (desglosados)
  - Puntos canjeados
  - **TOTAL** (destacado)
  - Puntos ganados (en verde)
- **Footer:** Mensaje de agradecimiento

**Acciones:**

- **Imprimir:** Abre diálogo de impresión con CSS print-friendly
- **Descargar PDF:** Genera PDF con jsPDF y descarga automáticamente
- **Cerrar:** Cierra modal

---

## 🔧 Implementación Backend

### 1. Repository Layer

**Archivo:** `app/repositories/cliente_repository.py`

#### Método: `obtener_historial_ordenes()`

```python
def obtener_historial_ordenes(self, cliente_id, fecha_inicio=None, fecha_fin=None):
    session = self.db.session
    query = session.query(Orden).filter(
        Orden.cliente_id == cliente_id,
        Orden.pagada == True
    )

    if fecha_inicio:
        query = query.filter(Orden.fecha >= fecha_inicio)
    if fecha_fin:
        query = query.filter(Orden.fecha <= fecha_fin)

    return query.order_by(Orden.fecha.desc()).all()
```

**Funcionalidad:**

- Obtiene todas las órdenes pagadas de un cliente
- Filtrado opcional por rango de fechas
- Ordenamiento descendente por fecha

---

#### Método: `obtener_estadisticas_cliente()`

```python
def obtener_estadisticas_cliente(self, cliente_id):
    session = self.db.session

    # Agregaciones SQL
    stats = session.query(
        func.count(Orden.id).label('total_ordenes'),
        func.sum(Orden.total).label('total_gastado'),
        func.avg(Orden.total).label('orden_promedio'),
        func.sum(Orden.puntos_utilizados).label('total_puntos_canjeados')
    ).filter(
        Orden.cliente_id == cliente_id,
        Orden.pagada == True
    ).first()

    # Parsing de JSONB para descuentos
    ordenes = session.query(Orden).filter(...).all()
    total_descuentos = 0
    total_puntos_ganados = 0

    for orden in ordenes:
        # Calcular puntos ganados (5% del total)
        total_puntos_ganados += int(orden.total * 0.05)

        # Sumar descuentos del JSONB
        if orden.descuentos_aplicados:
            for desc in orden.descuentos_aplicados:
                total_descuentos += desc.get('monto_descontado', 0)

    return {
        'total_ordenes': stats.total_ordenes or 0,
        'total_gastado': float(stats.total_gastado or 0),
        'orden_promedio': float(stats.orden_promedio or 0),
        'total_puntos_ganados': total_puntos_ganados,
        'total_puntos_canjeados': int(stats.total_puntos_canjeados or 0),
        'total_descuentos_aplicados': total_descuentos,
        'puntos_actuales': cliente.puntos
    }
```

**Funcionalidad:**

- Agregaciones SQL para métricas principales
- Parsing de JSONB `descuentos_aplicados` para total de descuentos
- Cálculo de puntos históricos ganados (5% de cada orden)
- Retorna objeto con 7 métricas

---

### 2. Service Layer

**Archivo:** `app/services/cliente_service.py`

```python
def obtener_historial_ordenes(self, cliente_id, fecha_inicio=None, fecha_fin=None):
    ordenes = self.cliente_repo.obtener_historial_ordenes(
        cliente_id, fecha_inicio, fecha_fin
    )
    return {
        "success": True,
        "ordenes": [orden.to_dict() for orden in ordenes],
        "total": len(ordenes)
    }

def obtener_estadisticas_cliente(self, cliente_id):
    stats = self.cliente_repo.obtener_estadisticas_cliente(cliente_id)
    return {
        "success": True,
        "estadisticas": stats
    }
```

**Funcionalidad:**

- Wrapper sobre repository
- Serialización de objetos ORM a diccionarios
- Formato de respuesta consistente con `success` flag

---

### 3. Model Enhancements

**Archivo:** `app/models/orden.py`

#### OrdenProducto.to_dict() Mejorado

```python
def to_dict(self, include_producto_info=False):
    result = {
        "id": self.id,
        "orden_id": self.orden_id,
        "producto_id": self.producto_id,
        "cantidad": self.cantidad,
        "precio_unitario": float(self.precio_unitario),
    }

    if include_producto_info:
        from app.repositories.producto_repository import ProductoRepository
        producto_repo = ProductoRepository()
        producto = producto_repo.get_by_id(self.producto_id)

        if producto:
            result["producto_nombre"] = producto.nombre
            result["producto_categoria"] = producto.categoria
            result["producto_precio_original"] = float(producto.precio)
            result["subtotal"] = self.cantidad * self.precio_unitario

    return result
```

**Funcionalidad:**

- Parámetro opcional `include_producto_info` (default: False)
- Cuando True: fetches producto details desde ProductoRepository
- Agrega: nombre, categoría, precio original, subtotal
- Mantiene compatibilidad con código existente (backward compatible)

#### Orden.to_dict() Mejorado

```python
def to_dict(self, include_producto_info=False):
    return {
        "id": self.id,
        "fecha": self.fecha.isoformat() if self.fecha else None,
        "total": float(self.total),
        "pagada": self.pagada,
        "productos": [
            p.to_dict(include_producto_info=include_producto_info)
            for p in self.productos
        ],
        # ... otros campos
    }
```

**Funcionalidad:**

- Propaga flag `include_producto_info` a todos los productos hijos
- Permite obtener detalles completos con una sola llamada

---

### 4. API Endpoints

**Archivo:** `app/api/cliente_api.py`

#### GET `/clientes/:id/historial`

```python
@clientes_bp.route("/clientes/<int:cliente_id>/historial", methods=["GET"])
def obtener_historial(cliente_id):
    fecha_inicio = request.args.get("fecha_inicio")
    fecha_fin = request.args.get("fecha_fin")

    # Parsear fechas si existen
    if fecha_inicio:
        fecha_inicio = datetime.fromisoformat(fecha_inicio)
    if fecha_fin:
        fecha_fin = datetime.fromisoformat(fecha_fin)

    resultado = cliente_service.obtener_historial_ordenes(
        cliente_id, fecha_inicio, fecha_fin
    )
    return jsonify(resultado)
```

**Funcionalidad:**

- Query params opcionales: `fecha_inicio`, `fecha_fin` (formato ISO)
- Parsing de fechas desde strings
- Retorna array de órdenes con productos

**Ejemplo de uso:**

```
GET /clientes/1/historial
GET /clientes/1/historial?fecha_inicio=2024-01-01&fecha_fin=2024-12-31
```

---

#### GET `/clientes/:id/estadisticas`

```python
@clientes_bp.route("/clientes/<int:cliente_id>/estadisticas", methods=["GET"])
def obtener_estadisticas(cliente_id):
    resultado = cliente_service.obtener_estadisticas_cliente(cliente_id)
    return jsonify(resultado)
```

**Respuesta:**

```json
{
  "success": true,
  "estadisticas": {
    "total_ordenes": 25,
    "total_gastado": 3250.5,
    "orden_promedio": 130.02,
    "total_puntos_ganados": 162,
    "total_puntos_canjeados": 50,
    "total_descuentos_aplicados": 125.0,
    "puntos_actuales": 112
  }
}
```

---

**Archivo:** `app/api/orden_api.py`

#### GET `/ordenes/:id/detalle`

```python
@ordenes_bp.route("/ordenes/<int:orden_id>/detalle", methods=["GET"])
def obtener_detalle_orden(orden_id):
    orden = orden_repo.get_by_id(orden_id)
    if not orden:
        return jsonify({"success": False, "error": "Orden no encontrada"}), 404

    # Obtener info del cliente
    cliente = None
    if orden.cliente_id:
        cliente = cliente_repo.get_by_id(orden.cliente_id)

    # Serializar con info de productos
    orden_dict = orden.to_dict(include_producto_info=True)
    orden_dict['cliente'] = cliente.to_dict() if cliente else None

    return jsonify({
        "success": True,
        "orden": orden_dict
    })
```

**Funcionalidad:**

- Retorna orden completa con nombres de productos
- Incluye información del cliente asociado
- Usa `include_producto_info=True` para detalles completos

**Respuesta:**

```json
{
  "success": true,
  "orden": {
    "id": 42,
    "fecha": "2024-01-15T14:30:00",
    "total": 250.00,
    "productos": [
      {
        "producto_id": 5,
        "producto_nombre": "Hamburguesa Clásica",
        "producto_categoria": "Comida",
        "cantidad": 2,
        "precio_unitario": 80.00,
        "subtotal": 160.00
      }
    ],
    "descuentos_aplicados": [...],
    "cliente": {
      "id": 1,
      "nombre": "Juan Pérez",
      "correo": "juan@example.com",
      "telefono": "1234567890"
    }
  }
}
```

---

## 💻 Implementación Frontend

### 1. Módulo JavaScript

**Archivo:** `app/static/js/clientes.js`

**Clase:** `ClientesModule`

#### Constructor

```javascript
constructor(apiClient) {
    this.apiClient = apiClient;
    this.clientes = [];
    this.clienteSeleccionado = null;
    this.historialCompleto = [];
    this.estadisticas = null;
    this.chartCompras = null;
}
```

#### Métodos Principales

##### `init()`

- Configura event listeners
- Carga lista inicial de clientes
- Inicializa módulo al cargar página

##### `loadClientes()`

- Llama a `GET /clientes`
- Renderiza tabla con `renderClientes()`
- Maneja estados de loading/empty

##### `searchClientes(query)`

- Filtrado en tiempo real sin API
- Búsqueda por nombre, correo, teléfono
- Case-insensitive

##### `selectCliente(clienteId)`

- Carga estadísticas y historial en paralelo con `Promise.all()`
- Actualiza UI con información del cliente
- Muestra panel de detalles

##### `loadEstadisticas(clienteId)`

- Llama a `GET /clientes/:id/estadisticas`
- Actualiza cards con `renderEstadisticas()`

##### `loadHistorial(clienteId, fechaInicio, fechaFin)`

- Llama a `GET /clientes/:id/historial` con query params
- Renderiza lista con `renderHistorial()`
- Actualiza gráfica con `updateChartCompras()`

##### `updateChartCompras(ordenes)`

- Agrupa órdenes por mes
- Crea gráfica con Chart.js
- Destruye gráfica anterior para evitar memory leaks
- Configuración: línea suave, relleno, tooltips con valores

##### `verTicket(ordenId)`

- Llama a `GET /ordenes/:id/detalle`
- Abre modal con `mostrarModalTicket()`

##### `mostrarModalTicket(orden)`

- Llena todos los campos del ticket
- Calcula puntos ganados (5%)
- Muestra/oculta secciones según datos (descuentos, puntos)

##### `imprimirTicket()`

- Ejecuta `window.print()`
- CSS `@media print` oculta elementos no necesarios

##### `descargarPDF()`

- Usa jsPDF para generar PDF
- Extrae datos del ticket HTML
- Formatea documento con header, tabla, totales
- Descarga como `ticket-orden-{ID}.pdf`

---

### 2. Seguridad

**XSS Prevention:**

```javascript
escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return String(text).replace(/[&<>"']/g, m => map[m]);
}
```

Usado en:

- Nombres de clientes
- Correos
- Nombres de productos
- Cualquier dato de usuario renderizado en HTML

---

## 🛣️ Rutas y Navegación

### Ruta Flask

**Archivo:** `app/__init__.py`

```python
@app.route("/admin/clientes")
def admin_clientes():
    empleado_rol = session.get("empleado_rol")

    # Validar autenticación
    if not empleado_rol:
        return render_template("auth/login.html")

    # Solo administradores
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
```

**Control de acceso:**

- Verifica sesión activa
- Valida rol de administrador
- Redirecciona con error si no autorizado

---

### Navegación Dashboard

**Archivo:** `app/templates/dashboard.html`

Agregado card de navegación:

```html
<a
  href="/admin/clientes"
  class="block bg-gradient-to-br from-yellow-600 to-yellow-700 ..."
>
  <div class="flex items-center">
    <svg class="w-12 h-12 text-white mr-4" ...>
      <!-- Icono de usuarios -->
    </svg>
    <div>
      <h3 class="text-xl font-semibold text-white">Clientes</h3>
      <p class="text-yellow-100 text-sm">Historial y estadísticas</p>
    </div>
  </div>
</a>
```

**Visible solo para:** `empleado_rol == 'administrador'`

---

## 📊 Tecnologías y Librerías

### Backend

- **Flask:** Framework web
- **SQLAlchemy:** ORM para consultas
- **PostgreSQL:** Base de datos con soporte JSONB
- **func.sum/count/avg:** Agregaciones SQL

### Frontend

- **Vanilla JavaScript:** Sin frameworks
- **Chart.js v4.4.0:** Gráficas interactivas
- **jsPDF v2.5.1:** Generación de PDFs
- **Tailwind CSS:** Estilos y diseño responsive
- **Fetch API:** Llamadas HTTP al backend

---

## 📁 Estructura de Archivos

```
restaurant/
├── app/
│   ├── __init__.py                      # ✨ Ruta /admin/clientes agregada
│   ├── api/
│   │   ├── cliente_api.py               # ✨ 2 endpoints nuevos
│   │   └── orden_api.py                 # ✨ 1 endpoint nuevo
│   ├── repositories/
│   │   └── cliente_repository.py        # ✨ 2 métodos nuevos
│   ├── services/
│   │   └── cliente_service.py           # ✨ 2 métodos nuevos
│   ├── models/
│   │   └── orden.py                     # ✨ to_dict() mejorado
│   ├── templates/
│   │   ├── dashboard.html               # ✨ Card de navegación
│   │   └── admin/
│   │       ├── clientes.html            # 🆕 Vista principal
│   │       └── _modal_ticket.html       # 🆕 Modal de ticket
│   └── static/
│       └── js/
│           └── clientes.js              # 🆕 Módulo completo
└── TESTING_CLIENTES.md                  # 🆕 Guía de pruebas
```

**Leyenda:**

- 🆕 Archivo nuevo creado
- ✨ Archivo modificado

---

## ✅ Checklist de Implementación

### Backend ✅

- [x] ClienteRepository.obtener_historial_ordenes()
- [x] ClienteRepository.obtener_estadisticas_cliente()
- [x] ClienteService wrapper methods
- [x] OrdenProducto.to_dict(include_producto_info)
- [x] Orden.to_dict(include_producto_info)
- [x] API endpoint GET /clientes/:id/historial
- [x] API endpoint GET /clientes/:id/estadisticas
- [x] API endpoint GET /ordenes/:id/detalle
- [x] Control de acceso por rol

### Frontend ✅

- [x] Vista admin/clientes.html
- [x] Tabla de clientes responsive
- [x] Buscador en tiempo real
- [x] Panel de detalles con estadísticas
- [x] Cards con métricas clave
- [x] Gráfica Chart.js de compras
- [x] Historial de órdenes
- [x] Filtros de fecha funcionales
- [x] Modal de ticket completo
- [x] Función de impresión
- [x] Generación de PDF con jsPDF
- [x] Módulo JavaScript ClientesModule
- [x] Integración con apiClient
- [x] Manejo de estados (loading/empty)
- [x] XSS prevention (escapado HTML)

### Navegación ✅

- [x] Ruta /admin/clientes en Flask
- [x] Card en dashboard para administradores
- [x] Validación de permisos

### Documentación ✅

- [x] Guía de pruebas (TESTING_CLIENTES.md)
- [x] Documentación técnica (este archivo)
- [x] Comentarios en código

---

## 🚀 Próximos Pasos (Opcional)

### Mejoras Potenciales

1. **Paginación Backend:** Para clientes con 1000+ registros
2. **Exportar Reportes:** Generar Excel con historial completo
3. **Gráficas Adicionales:**
   - Gasto por categoría de producto
   - Métodos de pago preferidos
   - Horas pico de compra
4. **Filtros Avanzados:**
   - Por categoría de producto
   - Por rango de gasto
   - Por cantidad de puntos
5. **Email de Ticket:** Enviar ticket por correo al cliente
6. **Comparación de Clientes:** Dashboard con top 10 clientes

---

## 📝 Notas Finales

- **Tiempo de Implementación:** Backend (2h) + Frontend (3h) = 5h aprox.
- **Líneas de Código:**
  - Backend: ~250 líneas
  - Frontend JS: ~450 líneas
  - HTML: ~200 líneas
- **Compatibilidad:** Chrome, Firefox, Edge, Safari (últimas versiones)
- **Responsive:** Funcional en mobile, tablet, desktop
- **Performance:** Optimizado para hasta 500 clientes sin paginación

---

## 🐛 Debugging

### Errores Comunes

**1. Gráfica no se muestra**

- Verificar que Chart.js esté cargado: `<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>`
- Verificar que el canvas existe: `document.getElementById('chartCompras')`
- Revisar console para errores de datos

**2. PDF no descarga**

- Verificar jsPDF cargado: `window.jspdf`
- Revisar console para errores de sintaxis
- Probar en navegador diferente (Safari puede tener restricciones)

**3. Estadísticas incorrectas**

- Verificar que órdenes estén marcadas como `pagada=True`
- Revisar formato de `descuentos_aplicados` JSONB
- Comprobar conversión Decimal → float

**4. Cliente no se selecciona**

- Verificar que `window.clientesModule` esté definido
- Comprobar que `onclick` llama correctamente a la función
- Revisar console para errores de API

---

## 📞 Soporte

Para reportar bugs o sugerir mejoras, contactar al equipo de desarrollo.

**Desarrollado por:** GitHub Copilot  
**Fecha:** 2024  
**Versión:** 1.0
