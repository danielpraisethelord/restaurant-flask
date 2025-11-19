# 🧪 Script de Prueba - Sistema de Reportes

## Instrucciones para Probar

### 1. Aplicar Migración SQL

```powershell
Get-Content "migrations/add_reporte_table.sql" | psql -U postgres -d Restaurant
```

### 2. Iniciar el Servidor Flask

```powershell
python app.py
```

### 3. Acceder al Sistema

1. **Login como Administrador:**

   - URL: `http://localhost:5000/`
   - Usar PIN de administrador (código: `9012` según create_tables.sql)

2. **Navegar a Reportes:**
   - URL directa: `http://localhost:5000/reportes`
   - O desde el dashboard (agregar enlace en menú)

### 4. Probar Filtros

**Caso 1: Reporte del Último Mes**

- Fecha Inicio: Automáticamente se configura a hace 30 días
- Fecha Fin: Hoy
- Empleado: Todos
- Click en "Generar Reporte"

**Caso 2: Reporte de un Empleado Específico**

- Seleccionar empleado en el dropdown
- Generar reporte

**Caso 3: Período Personalizado**

- Seleccionar fechas específicas
- Generar reporte

### 5. Verificar Funcionalidades

✅ **Indicadores:**

- Se muestran las 4 cards con datos financieros
- Números están formateados con decimales

✅ **Gráfica de Ventas:**

- Línea temporal con ingresos diarios
- Tooltip al pasar el mouse

✅ **Gráfica de Ganancias:**

- Barras comparativas (ingresos, costos, ganancias)
- Colores: Verde (ingresos), Rojo (costos), Azul (ganancias)

✅ **Gráfica de Productos:**

- Top 10 productos en barras horizontales
- Ordenados por unidades vendidas

✅ **Tabla de Productos:**

- Datos detallados de cada producto
- Margen de ganancia en porcentaje

✅ **Exportar PDF:**

- Botón habilitado después de generar reporte
- Descarga archivo `reporte_YYYY-MM-DD.pdf`
- Verificar contenido del PDF

✅ **Limpiar:**

- Resetea filtros y oculta gráficas
- Botón de exportar se deshabilita

### 6. Probar Endpoints API Directamente

**Ventas:**

```
GET http://localhost:5000/api/reportes/ventas?fecha_inicio=2025-01-01&fecha_fin=2025-11-17
```

**Ganancias:**

```
GET http://localhost:5000/api/reportes/ganancias?fecha_inicio=2025-01-01&fecha_fin=2025-11-17
```

**Productos:**

```
GET http://localhost:5000/api/reportes/detalle-productos?fecha_inicio=2025-01-01&fecha_fin=2025-11-17&limite=10
```

**General:**

```
GET http://localhost:5000/api/reportes/general?fecha_inicio=2025-01-01&fecha_fin=2025-11-17
```

### 7. Casos de Error a Validar

❌ **Sin Fechas:**

- No seleccionar fechas → Debe mostrar alerta

❌ **Fecha Inicio > Fecha Fin:**

- Invertir fechas → Debe mostrar alerta

❌ **Sin Datos:**

- Seleccionar período sin ventas → Debe mostrar mensaje apropiado

❌ **Sin Permisos:**

- Intentar acceder como Cajero → Debe redirigir a error

### 8. Verificar en Base de Datos

```sql
-- Verificar que la tabla reporte existe
\d reporte

-- Ver órdenes con sus productos y costos
SELECT
    o.id,
    o.fecha,
    o.total,
    o.empleado,
    p.nombre,
    p.precio,
    p.costo,
    op.cantidad,
    (op.cantidad * p.costo) as inversion
FROM ordenes o
JOIN orden_producto op ON o.id = op.orden_id
JOIN producto p ON op.producto_id = p.id
WHERE o.pagada = TRUE
ORDER BY o.fecha DESC
LIMIT 10;

-- Calcular totales
SELECT
    SUM(o.total) as total_ingresos,
    SUM(op.cantidad * p.costo) as total_costos,
    SUM(o.total) - SUM(op.cantidad * p.costo) as ganancia_neta
FROM ordenes o
JOIN orden_producto op ON o.id = op.orden_id
JOIN producto p ON op.producto_id = p.id
WHERE o.pagada = TRUE
AND DATE(o.fecha) BETWEEN '2025-01-01' AND '2025-11-17';
```

---

## 🐛 Problemas Comunes y Soluciones

### Problema: Gráficas no aparecen

**Solución:** Verificar que Chart.js carga correctamente (consola del navegador)

### Problema: "No se encontraron datos"

**Solución:** Verificar que existen órdenes pagadas en el período seleccionado

### Problema: Error 500 en API

**Solución:** Revisar logs de Flask, verificar conexión a PostgreSQL

### Problema: PDF no descarga

**Solución:** Verificar que jsPDF carga, probar en otro navegador

---

## ✅ Checklist Final

- [ ] Migración aplicada correctamente
- [ ] Servidor Flask iniciado sin errores
- [ ] Login como administrador funciona
- [ ] Ruta `/reportes` accesible
- [ ] Empleados cargan en el selector
- [ ] Reporte se genera correctamente
- [ ] 4 indicadores muestran datos
- [ ] 3 gráficas se renderizan
- [ ] Tabla de productos se llena
- [ ] Exportar PDF funciona
- [ ] Limpiar resetea todo
- [ ] Protección de rutas funciona (cajero no accede)

---

## 📸 Capturas Esperadas

1. **Vista Principal:** Filtros + 4 indicadores coloridos
2. **Gráficas:** 3 gráficas interactivas con datos reales
3. **Tabla:** Productos ordenados por ventas
4. **PDF:** Documento profesional descargado

---

## 🚀 Siguientes Pasos

Una vez verificado que todo funciona:

1. Agregar enlace a Reportes en el dashboard del administrador
2. Implementar caché de reportes (Redis) para mejorar rendimiento
3. Agregar más filtros (por categoría de producto)
4. Implementar comparación entre períodos
5. Agregar envío de reportes por email
6. Gráficas adicionales (tendencias, proyecciones)

---

**Última actualización:** 17/11/2025
