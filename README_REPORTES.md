# 📊 Sistema de Reportes - Documentación

## Descripción General

El sistema de reportes proporciona análisis detallados de ventas, inversiones (costos) y ganancias con visualizaciones interactivas y capacidad de exportación a PDF.

## 🎯 Características Principales

### 1. **Análisis Financiero Completo**

- **Ingresos Totales:** Suma de todas las ventas en el período
- **Costos Totales:** Inversión simulada (costo × cantidad vendida)
- **Ganancia Neta:** Diferencia entre ingresos y costos
- **Margen de Ganancia:** Porcentaje de ganancia sobre ingresos

### 2. **Filtros Avanzados**

- **Rango de Fechas:** Seleccionar período específico
- **Por Empleado:** Filtrar ventas de un empleado en particular
- **Todos los Empleados:** Vista consolidada de todo el equipo

### 3. **Visualizaciones Interactivas**

- **Gráfica de Ventas por Día:** Línea temporal de ingresos
- **Gráfica Comparativa:** Barras de ingresos vs costos vs ganancias
- **Top 10 Productos:** Ranking de productos más vendidos

### 4. **Exportación a PDF**

- Genera documento profesional con todos los datos
- Incluye tablas detalladas y resumen financiero
- Nombre automático con fecha de generación

---

## 🗄️ Estructura de Base de Datos

### Tabla: `reporte` (Historial opcional)

```sql
CREATE TABLE reporte (
    id SERIAL PRIMARY KEY,
    tipo VARCHAR(50) NOT NULL,
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE NOT NULL,
    empleado_generador VARCHAR(100) NOT NULL,
    empleado_filtro VARCHAR(100),
    datos_json JSONB,
    fecha_generacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Nota:** Esta tabla es opcional y sirve para mantener un historial de reportes generados.

---

## 📡 API Endpoints

### 1. Reporte de Ventas

```http
GET /api/reportes/ventas?fecha_inicio=2025-01-01&fecha_fin=2025-01-31&empleado_id=1
```

**Response:**

```json
{
  "success": true,
  "fecha_inicio": "2025-01-01",
  "fecha_fin": "2025-01-31",
  "ventas_por_dia": [
    {
      "fecha": "2025-01-01",
      "total_ordenes": 15,
      "ingresos": 4500.5,
      "ticket_promedio": 300.03
    }
  ],
  "resumen": {
    "total_ingresos": 45000.0,
    "total_ordenes": 150,
    "ticket_promedio": 300.0
  }
}
```

### 2. Reporte de Ganancias

```http
GET /api/reportes/ganancias?fecha_inicio=2025-01-01&fecha_fin=2025-01-31
```

**Response:**

```json
{
  "success": true,
  "ganancias_por_dia": [
    {
      "fecha": "2025-01-01",
      "ingresos": 4500.5,
      "costos": 2250.25,
      "ganancia": 2250.25,
      "margen": 50.0,
      "ordenes": 15
    }
  ],
  "resumen": {
    "total_ingresos": 45000.0,
    "total_costos": 22500.0,
    "total_ganancias": 22500.0,
    "margen_ganancia": 50.0
  }
}
```

### 3. Productos Más Vendidos

```http
GET /api/reportes/detalle-productos?fecha_inicio=2025-01-01&fecha_fin=2025-01-31&limite=10
```

**Response:**

```json
{
  "success": true,
  "productos": [
    {
      "nombre": "Pizza Margarita",
      "categoria": "Pizzas",
      "unidades_vendidas": 120,
      "ingresos": 14400.0,
      "costo": 7200.0,
      "ganancia": 7200.0,
      "margen": 50.0
    }
  ]
}
```

### 4. Reporte General (Consolidado)

```http
GET /api/reportes/general?fecha_inicio=2025-01-01&fecha_fin=2025-01-31
```

**Response:** Incluye ventas, ganancias, productos e inversiones en un solo objeto.

### 5. Inversiones por Categoría

```http
GET /api/reportes/inversiones?fecha_inicio=2025-01-01&fecha_fin=2025-01-31
```

**Response:**

```json
{
  "success": true,
  "inversiones_por_categoria": [
    {
      "categoria": "Pizzas",
      "inversion": 7200.0,
      "unidades": 120
    }
  ],
  "total_inversion": 22500.0
}
```

---

## 💻 Frontend

### Archivos Principales

1. **`app/templates/admin/reportes.html`**

   - Template principal con filtros y secciones de visualización
   - Usa Tailwind CSS para el diseño

2. **`app/static/js/reportes.js`**
   - Lógica de generación de reportes
   - Renderizado de gráficas con Chart.js
   - Exportación a PDF con jsPDF

### Librerías Externas

```html
<!-- Chart.js para gráficas -->
<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>

<!-- jsPDF para exportar PDF -->
<script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.31/jspdf.plugin.autotable.min.js"></script>
```

---

## 🔐 Permisos y Acceso

### Solo Administradores

- La ruta `/reportes` está protegida
- Solo usuarios con rol `administrador` pueden acceder
- Redirección automática a página de error para otros roles

### Middleware de Validación

```python
@app.route("/reportes")
def reportes():
    empleado_rol = session.get("empleado_rol")
    if empleado_rol != "administrador":
        return render_template("error.html", mensaje="Sin permisos")
    # ...
```

---

## 📈 Cálculo de Inversiones (Simulado)

Como el sistema no tiene un módulo de compras/inventario real, las inversiones se calculan usando:

```
Inversión = Costo del Producto × Cantidad Vendida
```

### Ejemplo:

- **Producto:** Pizza Margarita
- **Costo:** $60.00 (registrado en tabla `producto`)
- **Precio Venta:** $120.00
- **Cantidad Vendida:** 10 unidades

**Cálculo:**

```
Inversión = $60 × 10 = $600
Ingreso = $120 × 10 = $1,200
Ganancia = $1,200 - $600 = $600
Margen = ($600 / $1,200) × 100 = 50%
```

---

## 🚀 Uso del Sistema

### Paso 1: Acceder a Reportes

1. Iniciar sesión como **Administrador**
2. Navegar a `/reportes`

### Paso 2: Configurar Filtros

1. Seleccionar **Fecha Inicio** y **Fecha Fin**
2. (Opcional) Seleccionar un **Empleado** específico
3. Click en **📈 Generar Reporte**

### Paso 3: Analizar Resultados

- Visualizar los **4 indicadores principales** (cards superiores)
- Revisar las **gráficas interactivas**
- Explorar la **tabla detallada de productos**

### Paso 4: Exportar (Opcional)

- Click en **📄 Exportar a PDF**
- El archivo se descarga automáticamente

### Paso 5: Limpiar (Opcional)

- Click en **🔄 Limpiar** para resetear filtros y gráficas

---

## 📊 Ejemplo de Salida PDF

```
========================================
  Reporte de Ventas y Ganancias
========================================
  Período: 2025-01-01 a 2025-01-31

Resumen Financiero
------------------
Total Ingresos: $45,000.00
Total Costos: $22,500.00
Ganancia Neta: $22,500.00
Margen de Ganancia: 50.0%

Top 10 Productos Más Vendidos
------------------------------
[Tabla con columnas: Producto, Categoría,
Unidades, Ingresos, Costos, Ganancia, Margen %]
```

---

## 🐛 Troubleshooting

### Error: "No hay datos para el período seleccionado"

- **Causa:** No existen órdenes pagadas en el rango de fechas
- **Solución:** Ampliar el rango de fechas o verificar que haya ventas registradas

### Error: "fecha_inicio mayor que fecha_fin"

- **Causa:** Validación de fechas incorrecta
- **Solución:** Seleccionar fecha_inicio anterior a fecha_fin

### Gráficas no se muestran

- **Causa:** Chart.js no cargó correctamente
- **Solución:** Verificar conexión a internet (CDN) o usar versión local

### PDF no se descarga

- **Causa:** jsPDF no cargó o hay error en el navegador
- **Solución:** Verificar consola del navegador, probar en Chrome/Firefox

---

## 🔧 Migraciones Requeridas

### Aplicar Migración de Tabla Reporte

```bash
psql -U postgres -d Restaurant -f migrations/add_reporte_table.sql
```

**Nota:** Esta tabla es opcional. El sistema funciona sin ella, pero no guardará historial de reportes generados.

---

## 📚 Dependencias Backend

```txt
Flask==3.0.0
SQLAlchemy==2.0.23
psycopg2-binary==2.9.9
```

---

## 🎨 Paleta de Colores (Gráficas)

- **Azul:** `rgb(59, 130, 246)` - Ingresos/Principal
- **Verde:** `rgb(34, 197, 94)` - Ganancias
- **Rojo:** `rgb(239, 68, 68)` - Costos
- **Púrpura:** `rgb(139, 92, 246)` - Acento
- **Amarillo:** `rgb(245, 158, 11)` - Alerta

---

## ✅ Checklist de Implementación

- [x] Modelo `Reporte` creado
- [x] Servicio `ReporteService` implementado
- [x] API endpoints documentados
- [x] Vista HTML con Tailwind CSS
- [x] JavaScript con Chart.js
- [x] Exportación a PDF funcional
- [x] Protección de rutas por rol
- [x] Migración SQL creada
- [x] README completo

---

## 📞 Soporte

Para dudas o problemas, revisar logs en:

- Backend: Consola de Flask
- Frontend: Consola del navegador (F12 > Console)

**Última actualización:** 17/11/2025
