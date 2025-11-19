# 📋 Propuesta de Desarrollo - Sistema POS Restaurant

**Proyecto:** Sistema de Punto de Venta para Restaurante  
**Fecha:** 17 de noviembre de 2025  
**Versión Actual:** Sistema base con cajeros, productos, órdenes, caja y clientes con puntos

---

## 📊 Estado Actual del Proyecto

### ✅ Funcionalidades Implementadas

1. **Autenticación y Roles:**

   - Login con PIN de 4 dígitos
   - Roles: Administrador, Gerente, Cajero
   - Sesiones en Redis

2. **Gestión de Productos:**

   - CRUD completo de productos
   - Categorías, precios, costos, imágenes
   - Estados: Disponible/Fuera de servicio

3. **Punto de Venta (Cajero):**

   - Vista de productos por categoría
   - Carrito de compras en tiempo real
   - Gestión de órdenes guardadas
   - Modal de pago en efectivo
   - Cálculo automático de cambio

4. **Sistema de Caja:**

   - Inicio de caja con monto inicial
   - Seguimiento de transacciones en Redis
   - Cierre de caja con resumen
   - Persistencia en PostgreSQL

5. **Sistema de Clientes y Puntos:**
   - Registro de clientes (nombre, correo, teléfono)
   - Acumulación de puntos: 5% del total de compra
   - Canje de puntos: 1 punto = $1 MXN
   - Aplicación de descuentos por puntos en pago

### 🗄️ Estructura de Base de Datos

**Tablas Principales:**

- `empleado` (id, nombre, rol, codigo)
- `producto` (id, categoria, nombre, costo, precio, descripcion, img, status)
- `cliente` (id, nombre, correo, telefono, puntos, fecha_registro, activo)
- `ordenes` (id, total, pago, cambio, empleado, fecha, cierre_caja_id, cliente_id, pagada)
- `orden_producto` (id, orden_id, producto_id, cantidad, precio)
- `cierre_caja` (id, empleado, fecha, monto_inicial, monto_final, total_ordenes, session_id)

### 🛠️ Stack Tecnológico

**Backend:**

- Flask (Python)
- SQLAlchemy (ORM)
- PostgreSQL (Base de datos)
- Redis (Sesiones y cache)
- Marshmallow (Validación)

**Frontend:**

- Tailwind CSS (UI framework)
- JavaScript Vanilla (Modular)
- Jinja2 Templates
- Arquitectura modular: `productos.js`, `ordenes.js`, `caja.js`, `clientes_module.js`

---

## 🎯 Nuevos Requerimientos - Análisis y Propuesta

### 1️⃣ **ROL: ADMINISTRADOR**

#### **1.1 Generación de Reportes Detallados**

**Descripción:**  
Sistema completo de reportes de ingresos, inversiones (costos) y ganancias con filtros por fecha, empleado y categoría.

**Tareas Backend:**

1. Crear modelo `Reporte` (si se quiere guardar historial)
2. Servicio `ReporteService` con métodos:
   - `generar_reporte_ventas(fecha_inicio, fecha_fin, empleado_id=None)`
   - `calcular_ganancias(fecha_inicio, fecha_fin)`
   - `obtener_inversiones(fecha_inicio, fecha_fin)` (suma de costos × cantidad vendida)
3. API endpoints:
   - `GET /api/reportes/ventas?fecha_inicio=...&fecha_fin=...`
   - `GET /api/reportes/ganancias?fecha_inicio=...&fecha_fin=...`
   - `GET /api/reportes/detalle-productos` (productos más vendidos)

**Tareas Frontend:**

1. Vista `admin/reportes.html` con:
   - Filtros de fecha (date pickers)
   - Selector de empleado
   - Gráficas (Chart.js o ApexCharts):
     - Ventas por día (línea)
     - Productos más vendidos (barras)
     - Ganancias vs inversiones (comparativa)
2. Botón de exportar a PDF (jsPDF o backend con ReportLab)
3. Tabla detallada con:
   - Total ingresos
   - Total costos
   - Ganancia neta
   - Margen de ganancia (%)

**Prioridad:** ⭐⭐⭐ Alta  
**Estimación:** 5-7 días  
**Dependencias:** Ninguna

---

#### **1.2 Configuración y Gestión de Descuentos**

**Descripción:**  
Sistema para crear, editar y aplicar descuentos globales o específicos (por producto, categoría, porcentaje o monto fijo).

**Tareas Backend:**

1. Crear modelo `Descuento`:
   ```python
   class Descuento(BaseModel):
       nombre: str (ej: "Black Friday")
       tipo: Enum (porcentaje, monto_fijo)
       valor: float (10 = 10% o $10)
       aplicable_a: Enum (global, categoria, producto)
       categoria_id: int (nullable)
       producto_id: int (nullable)
       fecha_inicio: datetime
       fecha_fin: datetime
       activo: bool
   ```
2. Servicio `DescuentoService`:
   - `calcular_descuento(orden, descuentos_aplicables)`
   - `obtener_descuentos_activos()`
   - CRUD completo
3. Modificar `OrdenService.crear_orden()` para aplicar descuentos automáticamente
4. API endpoints:
   - `GET/POST/PUT/DELETE /api/descuentos`
   - `GET /api/descuentos/activos`

**Tareas Frontend:**

1. Vista `admin/descuentos.html`:
   - Listado de descuentos (tabla)
   - Modal para crear/editar descuento
   - Campos: nombre, tipo, valor, aplicación (global/categoría/producto)
   - Date pickers para vigencia
   - Toggle de activo/inactivo
2. En vista de cajero:
   - Badge visual en productos con descuento
   - Línea en orden mostrando descuentos aplicados
   - Ajustar cálculo de total en `ordenes.js`

**Prioridad:** ⭐⭐⭐ Alta  
**Estimación:** 4-6 días  
**Dependencias:** Ninguna

---

#### **1.3 Consulta Integral de Clientes y Órdenes**

**Descripción:**  
Vista detallada de clientes con historial completo de órdenes, puntos acumulados/canjeados y estadísticas.

**Tareas Backend:**

1. Extender `ClienteService`:
   - `obtener_historial_ordenes(cliente_id, fecha_inicio, fecha_fin)`
   - `obtener_estadisticas_cliente(cliente_id)` (total gastado, órdenes, puntos)
2. Modificar `Orden.to_dict()` para incluir productos detallados
3. API endpoints:
   - `GET /api/clientes/:id/historial`
   - `GET /api/clientes/:id/estadisticas`
   - `GET /api/ordenes/:id/detalle` (formato ticket)

**Tareas Frontend:**

1. Vista `admin/clientes.html`:
   - Tabla de clientes con buscador
   - Click en cliente → panel lateral con:
     - Información personal
     - Estadísticas (gráfica de compras)
     - Historial de órdenes (tabla paginada)
     - Botón "Ver ticket" por cada orden
2. Modal `_modal_ticket.html`:
   - Diseño de ticket de venta
   - Información del cliente
   - Productos con cantidades y precios
   - Subtotal, descuentos, total
   - Puntos ganados/usados

**Prioridad:** ⭐⭐ Media  
**Estimación:** 3-4 días  
**Dependencias:** Ninguna

---

#### **1.4 Personalización del Ticket de Venta**

**Descripción:**  
Sistema de configuración para personalizar el ticket impreso/PDF con logo, encabezado legal y pie de página.

**Tareas Backend:**

1. Crear modelo `ConfiguracionTicket`:
   ```python
   class ConfiguracionTicket(BaseModel):
       logo_url: str
       nombre_negocio: str
       direccion: str
       telefono: str
       rfc: str
       encabezado_legal: text
       pie_pagina: text
       mostrar_logo: bool
       mostrar_qr_factura: bool
   ```
2. Servicio `ConfiguracionService`:
   - CRUD de configuración (singleton, solo un registro activo)
   - `obtener_configuracion_activa()`
3. API endpoints:
   - `GET /api/configuracion/ticket`
   - `PUT /api/configuracion/ticket`

**Tareas Frontend:**

1. Vista `admin/configuracion-ticket.html`:
   - Upload de logo (guardar en `/static/uploads/`)
   - Inputs: nombre negocio, dirección, teléfono, RFC
   - Textarea para encabezado legal
   - Textarea para pie de página
   - Checkboxes: mostrar logo, mostrar QR
   - Preview en tiempo real del ticket
2. Modificar generación de tickets:
   - Función `generarTicketPDF(orden_id)` usando jsPDF
   - Incluir datos de configuración
   - Opción de imprimir o descargar

**Prioridad:** ⭐⭐ Media  
**Estimación:** 3-4 días  
**Dependencias:** 1.3 (uso del ticket)

---

#### **1.5 Definición y Gestión de Impuestos (IVA, IEPS)**

**Descripción:**  
Sistema para configurar impuestos aplicables globalmente o por producto, con cálculo automático en órdenes.

**Tareas Backend:**

1. Crear modelo `Impuesto`:
   ```python
   class Impuesto(BaseModel):
       nombre: str (IVA, IEPS)
       porcentaje: float (16.0 = 16%)
       aplicacion: Enum (global, producto, categoria)
       producto_id: int (nullable)
       categoria_id: int (nullable)
       activo: bool
   ```
2. Agregar campo `impuestos_aplicados` (JSON) a tabla `ordenes`
3. Servicio `ImpuestoService`:
   - `calcular_impuestos(orden)`
   - CRUD completo
4. Modificar `OrdenService.crear_orden()` para calcular y guardar impuestos
5. API endpoints:
   - `GET/POST/PUT/DELETE /api/impuestos`

**Tareas Frontend:**

1. Vista `admin/impuestos.html`:
   - Tabla de impuestos configurados
   - Modal CRUD con campos: nombre, porcentaje, aplicación
2. En vista de cajero:
   - Mostrar desglose de impuestos en orden actual
   - En ticket: línea de subtotal, impuestos, total
3. Actualizar `ordenes.js` para calcular impuestos en tiempo real

**Prioridad:** ⭐⭐ Media-Alta  
**Estimación:** 4-5 días  
**Dependencias:** 1.2 (similar lógica de aplicación)

---

#### **1.6 Gestión de Alimentos en el Menú**

**Descripción:**  
Interfaz completa para crear, editar, eliminar productos del menú (ya existe CRUD, solo mejorar UI).

**Tareas Backend:**

- ✅ **YA IMPLEMENTADO** (ProductoRepository, ProductoService, producto_api.py)
- Posibles mejoras:
  - Endpoint para carga masiva (CSV/Excel)
  - Endpoint para duplicar producto

**Tareas Frontend:**

1. Vista `admin/productos.html`:
   - Tabla con todos los productos
   - Filtros: categoría, estado
   - Botón "Nuevo Producto" → Modal
   - Acciones: Editar, Eliminar, Duplicar
2. Modal `_modal_producto.html`:
   - Form completo: nombre, categoría, precio, costo, descripción
   - Upload de imagen
   - Toggle de estado (disponible/fuera de servicio)
3. Validaciones en frontend (precio > costo, campos requeridos)

**Prioridad:** ⭐ Baja (ya funcional, solo mejorar UX)  
**Estimación:** 2-3 días  
**Dependencias:** Ninguna

---

#### **1.7 Gestión de Perfiles de Empleados**

**Descripción:**  
CRUD completo de empleados con asignación de roles y generación/edición de PIN único.

**Tareas Backend:**

- ✅ **YA EXISTE MODELO** (Empleado con rol y código)
- Crear endpoints faltantes:
  1. `GET /api/empleados` (listar todos)
  2. `POST /api/empleados` (crear)
  3. `PUT /api/empleados/:id` (actualizar)
  4. `DELETE /api/empleados/:id` (soft delete o eliminar)
  5. Validación: código único de 4 dígitos

**Tareas Frontend:**

1. Vista `admin/empleados.html`:
   - Tabla: Nombre, Rol, Código, Acciones
   - Botón "Nuevo Empleado"
   - Modal CRUD:
     - Input nombre
     - Select rol (Administrador, Gerente, Cajero)
     - Input código (4 dígitos) con validación
     - Botón "Generar PIN aleatorio"
   - Confirmación para eliminar
2. Validaciones:
   - PIN único
   - Solo números, 4 dígitos

**Prioridad:** ⭐⭐⭐ Alta  
**Estimación:** 2-3 días  
**Dependencias:** Ninguna

---

### 2️⃣ **ROL: GERENTE**

#### **2.1 Edición de Información y Precios de Platillos**

**Descripción:**  
Vista similar a admin pero con permisos limitados solo para editar productos (no crear/eliminar).

**Tareas Backend:**

- ✅ **YA EXISTE** (mismo endpoint que admin)
- Agregar middleware de autorización por rol:
  - Gerente: PUT permitido, POST/DELETE denegado

**Tareas Frontend:**

1. Vista `gerente/productos.html`:
   - Tabla de productos
   - Botón "Editar" (no "Crear" ni "Eliminar")
   - Modal de edición: solo nombre, precio, descripción, estado
   - No permite cambiar costo (solo admin)

**Prioridad:** ⭐⭐ Media  
**Estimación:** 1-2 días  
**Dependencias:** 1.6 (reutilizar UI)

---

#### **2.2 Gestión y Aplicación de Descuentos Especiales**

**Descripción:**  
Acceso a sistema de descuentos para activar/desactivar promociones (no crear nuevas).

**Tareas Backend:**

- Reutilizar API de descuentos
- Middleware: Gerente solo puede activar/desactivar, no crear/eliminar

**Tareas Frontend:**

1. Vista `gerente/descuentos.html`:
   - Tabla de descuentos existentes
   - Toggle para activar/desactivar
   - No permite crear/editar/eliminar

**Prioridad:** ⭐ Baja  
**Estimación:** 1 día  
**Dependencias:** 1.2 (sistema de descuentos)

---

### 3️⃣ **ROL: COCINA**

#### **3.1 Visualización en Tiempo Real de Órdenes Pendientes**

**Descripción:**  
Vista de cocina con órdenes pendientes actualizadas en tiempo real usando WebSockets (Socket.IO).

**Tareas Backend:**

1. Instalar Flask-SocketIO:
   ```bash
   pip install flask-socketio python-socketio
   ```
2. Agregar campo `estado_cocina` a tabla `ordenes`:
   - Enum: pendiente, en_preparacion, lista, entregada
3. Modificar `OrdenService.crear_orden()`:
   - Emitir evento WebSocket: `socketio.emit('nueva_orden', orden_data)`
4. Endpoints:
   - `PUT /api/ordenes/:id/estado` (actualizar estado)
   - `GET /api/ordenes/pendientes` (listar pendientes)

**Tareas Frontend:**

1. Vista `cocina/dashboard.html`:
   - Grid de tarjetas con órdenes pendientes
   - Cada tarjeta muestra:
     - Número de orden
     - Lista de productos con cantidades
     - Tiempo transcurrido (timer)
     - Botones: "En preparación", "Lista"
2. Conectar Socket.IO:
   ```javascript
   const socket = io();
   socket.on("nueva_orden", (orden) => {
     agregarOrdenALista(orden);
   });
   ```
3. Animación visual al recibir nueva orden
4. Sonido de notificación (opcional)

**Prioridad:** ⭐⭐⭐ Alta  
**Estimación:** 4-5 días  
**Dependencias:** Ninguna (pero requiere Socket.IO nuevo)

---

### 4️⃣ **REQUERIMIENTOS ADICIONALES**

#### **4.1 Estadísticas de Ventas por Empleado (PDF)**

**Descripción:**  
Gráfica y tabla de órdenes e ingresos por empleado, con exportación a PDF.

**Tareas Backend:**

1. Servicio `EstadisticasService`:
   - `obtener_ventas_por_empleado(fecha_inicio, fecha_fin)`
   - Devolver: `{empleado, total_ordenes, total_ingresos}`
2. API: `GET /api/estadisticas/empleados?fecha_inicio=...&fecha_fin=...`
3. Generación de PDF en backend (ReportLab):
   - `POST /api/reportes/empleados/pdf` (devuelve archivo PDF)

**Tareas Frontend:**

1. Vista `admin/estadisticas-empleados.html`:
   - Gráfica de barras (Chart.js): Ingresos por empleado
   - Tabla con datos detallados
   - Botón "Exportar PDF"

**Prioridad:** ⭐⭐ Media  
**Estimación:** 2-3 días  
**Dependencias:** 1.1 (similar lógica de reportes)

---

#### **4.2 Vista de Gestión de Descuentos (Standalone)**

**Descripción:**

- ✅ **CUBIERTO EN 1.2**

---

#### **4.3 Información del Cliente en Formato Ticket**

**Descripción:**

- ✅ **CUBIERTO EN 1.3 y 1.4**

---

#### **4.4 Formulario de Registro y Listado de Productos**

**Descripción:**

- ✅ **CUBIERTO EN 1.6**

---

#### **4.5 CRUD Completo de Empleados**

**Descripción:**

- ✅ **CUBIERTO EN 1.7**

---

## 📅 Plan de Implementación Recomendado

### **Fase 1: Fundamentos y Configuración (Semana 1-2)**

**Objetivo:** Establecer bases para reportes y configuraciones

1. **Día 1-3:** Sistema de Reportes (1.1)

   - Backend: ReporteService, endpoints
   - Frontend: Vista básica con filtros
   - Gráficas con Chart.js

2. **Día 4-6:** Gestión de Empleados (1.7)

   - CRUD completo backend
   - Vista admin/empleados.html

3. **Día 7-10:** Sistema de Descuentos (1.2)
   - Modelo Descuento, lógica de aplicación
   - Vista admin/descuentos.html

**Entregable:** Reportes básicos, empleados gestionables, descuentos funcionales

---

### **Fase 2: Impuestos y Consultas (Semana 3)**

**Objetivo:** Implementar cálculos financieros avanzados

4. **Día 11-15:** Sistema de Impuestos (1.5)

   - Modelo Impuesto
   - Integración en cálculo de órdenes
   - Vista de configuración

5. **Día 16-19:** Consulta de Clientes y Órdenes (1.3)
   - Historial de clientes
   - Vista detallada con estadísticas

**Entregable:** Impuestos aplicados correctamente, historial de clientes completo

---

### **Fase 3: Personalización y UX (Semana 4)**

**Objetivo:** Mejorar experiencia visual y tickets

6. **Día 20-23:** Configuración de Tickets (1.4)

   - Modelo ConfiguracionTicket
   - Vista de personalización
   - Generación de PDF

7. **Día 24-26:** Mejoras en Gestión de Productos (1.6)
   - Refinar UI de productos
   - Carga masiva (opcional)

**Entregable:** Tickets personalizados, gestión de productos mejorada

---

### **Fase 4: Roles y Cocina (Semana 5)**

**Objetivo:** Implementar funcionalidades por rol y tiempo real

8. **Día 27-29:** Funcionalidades de Gerente (2.1, 2.2)

   - Vistas limitadas para gerente

9. **Día 30-34:** Vista de Cocina con WebSockets (3.1)
   - Integración Socket.IO
   - Dashboard de cocina en tiempo real

**Entregable:** Roles funcionando correctamente, cocina con actualizaciones en vivo

---

### **Fase 5: Estadísticas y Pulido (Semana 6)**

**Objetivo:** Completar reportes avanzados y refinar

10. **Día 35-37:** Estadísticas por Empleado (4.1)

    - Gráficas, exportación PDF

11. **Día 38-40:** Testing, corrección de bugs, documentación

**Entregable:** Sistema completo, testeado y documentado

---

## 🛠️ Tecnologías y Librerías Recomendadas

### **Backend (Python/Flask)**

- ✅ **Flask-SocketIO:** WebSockets para cocina (tiempo real)
- ✅ **ReportLab:** Generación de PDFs avanzados
- ✅ **Pandas:** Procesamiento de datos para reportes (opcional)
- ✅ **APScheduler:** Tareas programadas (limpieza de sesiones, etc.)

### **Frontend**

- ✅ **Chart.js:** Gráficas interactivas para reportes
- ✅ **jsPDF:** Generación de PDFs en cliente (tickets)
- ✅ **Socket.IO Client:** Conexión WebSocket con backend
- ✅ **Flatpickr:** Date picker moderno para filtros de fecha
- ✅ **SweetAlert2:** Alertas modernas (reemplazar `alert()` nativo)

### **Infraestructura**

- ✅ **Nginx:** Proxy inverso para producción
- ✅ **Gunicorn + Eventlet:** Servidor WSGI con soporte WebSocket
- ✅ **Redis:** Ya implementado, usar también para cache de reportes

---

## 📦 Comandos de Instalación

```bash
# Backend
pip install flask-socketio python-socketio
pip install reportlab pillow
pip install pandas openpyxl  # Si se requiere export Excel
pip install apscheduler

# Frontend (CDN en templates o npm si usas bundler)
# Chart.js: https://cdn.jsdelivr.net/npm/chart.js
# Socket.IO: https://cdn.socket.io/4.5.0/socket.io.min.js
# jsPDF: https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js
```

---

## 🔒 Consideraciones de Seguridad

1. **Autorización por Rol:**

   - Middleware Flask para validar rol en cada endpoint
   - Decorador `@require_role(['administrador', 'gerente'])`

2. **Validación de Entrada:**

   - Marshmallow schemas para todos los endpoints
   - Sanitización de inputs (XSS prevention)

3. **Rate Limiting:**

   - Limitar intentos de login
   - Flask-Limiter para APIs públicas

4. **Logs de Auditoría:**
   - Tabla `audit_log` para rastrear cambios críticos
   - Registrar: quién, qué, cuándo

---

## 📊 Métricas de Éxito

**KPIs del Proyecto:**

- ✅ 100% de requerimientos implementados
- ✅ Tiempo de carga de reportes < 2s
- ✅ WebSockets con latencia < 500ms
- ✅ Cobertura de tests > 80%
- ✅ UI responsiva en móviles/tablets
- ✅ Tiempo de entrenamiento de empleados < 1 hora

---

## 🚀 Próximos Pasos Inmediatos

1. **Priorizar Fase 1** (Reportes, Empleados, Descuentos)
2. **Crear rama nueva:** `git checkout -b feature/admin-reportes-descuentos`
3. **Comenzar con backend de reportes** (alto impacto, bloquea otras features)
4. **Documentar APIs** con Swagger/OpenAPI
5. **Configurar CI/CD** (GitHub Actions) para tests automáticos

---

## 📞 Contacto y Soporte

**Desarrollador:** GitHub Copilot  
**Stack:** Flask + PostgreSQL + Redis + Tailwind CSS  
**Arquitectura:** Modular, RESTful API, WebSockets

---

**Última actualización:** 17/11/2025  
**Versión del documento:** 1.0
