# Testing - Gestión de Clientes (Feature 1.3)

## Objetivo

Verificar la funcionalidad de consulta integral de clientes, historial de órdenes, estadísticas y generación de tickets.

## Prerrequisitos

1. Base de datos con clientes registrados
2. Clientes con órdenes pagadas asociadas
3. Usuario administrador con acceso al dashboard

## Pruebas Funcionales

### 1. Acceso a la Vista de Clientes

**Pasos:**

1. Login como administrador
2. Ir al Dashboard
3. Click en el card "Clientes"

**Resultado Esperado:**

- Redirección a `/admin/clientes`
- Vista con tabla de clientes cargada
- Buscador visible y funcional
- Panel derecho muestra mensaje "Selecciona un cliente"

**Estado:** ⏳ Pendiente

---

### 2. Búsqueda de Clientes

**Pasos:**

1. En `/admin/clientes`
2. Escribir en el campo de búsqueda:
   - Nombre completo
   - Parte del nombre
   - Correo electrónico
   - Número de teléfono

**Resultado Esperado:**

- Filtrado en tiempo real de la tabla
- Sin recarga de página
- Resultados coincidentes mostrados
- Mensaje "No se encontraron clientes" si no hay coincidencias

**Estado:** ⏳ Pendiente

---

### 3. Selección de Cliente

**Pasos:**

1. Click en cualquier fila de la tabla
2. O click en botón "Ver Detalles"

**Resultado Esperado:**

- Panel derecho se muestra con información del cliente
- Cards con estadísticas correctas:
  - Total Gastado: suma de todas las órdenes
  - Órdenes: conteo total
  - Puntos Ganados: histórico acumulado (5% de cada orden)
  - Puntos Canjeados: suma de puntos_utilizados
- Gráfica de compras con datos correctos por mes
- Historial de órdenes visible

**Estado:** ⏳ Pendiente

---

### 4. Filtrado de Historial por Fechas

**Pasos:**

1. Seleccionar un cliente
2. Ingresar fecha de inicio en el filtro
3. Ingresar fecha de fin
4. Click en "Filtrar"

**Resultado Esperado:**

- Historial actualizado con órdenes en el rango de fechas
- Gráfica actualizada con datos filtrados
- Estadísticas recalculadas para el período

**Pasos Adicionales:** 5. Click en "Limpiar"

**Resultado Esperado:**

- Filtros de fecha limpiados
- Historial completo restaurado

**Estado:** ⏳ Pendiente

---

### 5. Visualización de Ticket

**Pasos:**

1. Seleccionar un cliente con historial
2. Click en "Ver Ticket" de cualquier orden

**Resultado Esperado:**

- Modal de ticket abierto
- Información completa visible:
  - Orden #, fecha, empleado
  - Cliente: nombre, correo, teléfono
  - Tabla de productos con cantidades y precios
  - Descuentos aplicados (si existen)
  - Puntos canjeados (si existen)
  - Total correcto
  - Puntos ganados calculados

**Estado:** ⏳ Pendiente

---

### 6. Impresión de Ticket

**Pasos:**

1. Abrir ticket de una orden
2. Click en botón "Imprimir"

**Resultado Esperado:**

- Diálogo de impresión del navegador
- Ticket con formato limpio (sin botones, sin navegación)
- Estilo print-friendly aplicado

**Estado:** ⏳ Pendiente

---

### 7. Descarga de Ticket en PDF

**Pasos:**

1. Abrir ticket de una orden
2. Click en botón "Descargar PDF"

**Resultado Esperado:**

- Archivo PDF descargado
- Nombre: `ticket-orden-{ID}.pdf`
- Contenido completo y legible
- Formato profesional

**Estado:** ⏳ Pendiente

---

### 8. Gráfica de Compras por Mes

**Pasos:**

1. Seleccionar cliente con historial > 1 mes
2. Observar gráfica "Historial de Compras"

**Resultado Esperado:**

- Gráfica tipo línea con Chart.js
- Eje X: meses en formato "MMM YYYY"
- Eje Y: valores en pesos ($)
- Tooltips con valores correctos
- Línea suave con relleno

**Estado:** ⏳ Pendiente

---

## Pruebas de API

### Backend Endpoints

**GET /clientes**

```bash
curl http://localhost:5000/clientes
```

Esperado: Lista de todos los clientes

---

**GET /clientes/:id/historial**

```bash
curl http://localhost:5000/clientes/1/historial
```

Esperado: Array de órdenes del cliente 1

---

**GET /clientes/:id/historial?fecha_inicio=2024-01-01&fecha_fin=2024-12-31**

```bash
curl "http://localhost:5000/clientes/1/historial?fecha_inicio=2024-01-01&fecha_fin=2024-12-31"
```

Esperado: Órdenes filtradas por rango de fechas

---

**GET /clientes/:id/estadisticas**

```bash
curl http://localhost:5000/clientes/1/estadisticas
```

Esperado: JSON con:

```json
{
  "success": true,
  "estadisticas": {
    "total_ordenes": 10,
    "total_gastado": 1250.5,
    "total_puntos_ganados": 62,
    "total_puntos_canjeados": 20,
    "orden_promedio": 125.05,
    "total_descuentos_aplicados": 50.0,
    "puntos_actuales": 42
  }
}
```

---

**GET /ordenes/:id/detalle**

```bash
curl http://localhost:5000/ordenes/5/detalle
```

Esperado: JSON con orden completa incluyendo:

- productos con producto_nombre, producto_categoria
- cliente con datos completos
- descuentos_aplicados

---

## Validaciones de Seguridad

### 1. Control de Acceso

**Test:** Usuario no administrador intenta acceder a `/admin/clientes`
**Esperado:** Redirección a error.html con mensaje de permisos

### 2. XSS Prevention

**Test:** Cliente con nombre `<script>alert('XSS')</script>`
**Esperado:** Texto escapado en HTML, no ejecución de script

### 3. SQL Injection

**Test:** Filtro de fecha con `'; DROP TABLE ordenes; --`
**Esperado:** Error de formato o sin efecto malicioso

---

## Validaciones de Cálculo

### Estadísticas

1. **Total Gastado:** Verificar suma de orden.total de todas las órdenes
2. **Puntos Ganados:** Verificar `sum(orden.total * 0.05)` redondeado
3. **Puntos Canjeados:** Verificar `sum(orden.puntos_utilizados)`
4. **Orden Promedio:** Verificar `total_gastado / total_ordenes`
5. **Descuentos Aplicados:** Verificar suma de monto_descontado en JSONB

### Ticket

1. **Subtotal Productos:** Verificar `sum(cantidad * precio_unitario)`
2. **Total con Descuentos:** Verificar subtotal - descuentos - puntos_utilizados
3. **Puntos Ganados:** Verificar `floor(total * 0.05)`

---

## Pruebas de Rendimiento

### 1. Carga de 100+ Clientes

**Test:** Base de datos con 100+ clientes
**Esperado:** Carga inicial < 2 segundos

### 2. Historial de 50+ Órdenes

**Test:** Cliente con 50+ órdenes
**Esperado:** Renderizado completo < 1 segundo

### 3. Gráfica con 12+ Meses

**Test:** Datos de 1+ año
**Esperado:** Chart.js renderizado suave sin lag

---

## Checklist Final

### Backend

- [ ] Repository: obtener_historial_ordenes() funcional
- [ ] Repository: obtener_estadisticas_cliente() funcional
- [ ] Service: wrapper methods funcionan
- [ ] API: GET /clientes/:id/historial funciona
- [ ] API: GET /clientes/:id/estadisticas funciona
- [ ] API: GET /ordenes/:id/detalle funciona
- [ ] Model: to_dict(include_producto_info=True) funciona

### Frontend

- [ ] Vista admin/clientes.html renderiza correctamente
- [ ] Tabla de clientes carga desde API
- [ ] Buscador filtra en tiempo real
- [ ] Panel de detalles se muestra al seleccionar cliente
- [ ] Cards de estadísticas muestran valores correctos
- [ ] Gráfica Chart.js se genera correctamente
- [ ] Historial de órdenes se renderiza
- [ ] Filtros de fecha funcionan
- [ ] Modal de ticket se abre correctamente
- [ ] Botón imprimir funciona
- [ ] Botón descargar PDF funciona (jsPDF)
- [ ] Navegación desde dashboard funciona

### Seguridad

- [ ] Solo administradores acceden a /admin/clientes
- [ ] XSS prevention (escapado de HTML)
- [ ] SQL injection prevention (prepared statements)
- [ ] Session validation en todas las rutas

### UX

- [ ] Loading states mientras carga datos
- [ ] Empty states cuando no hay datos
- [ ] Responsive design (móvil/tablet/desktop)
- [ ] Transiciones suaves
- [ ] Tooltips informativos
- [ ] Mensajes de error claros

---

## Reporte de Bugs

### Bug #1

**Descripción:**
**Pasos para reproducir:**
**Esperado:**
**Actual:**
**Prioridad:**

---

## Notas de Implementación

- Backend implementado con SQLAlchemy ORM
- Frontend usa Vanilla JS (clase ClientesModule)
- Chart.js v4.4.0 para gráficas
- jsPDF v2.5.1 para generación de PDFs
- Tailwind CSS para estilos
- Redis no usado en esta feature (solo API directa)
