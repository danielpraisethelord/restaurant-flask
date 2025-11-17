mi# Migración: Relación entre Órdenes y Cierres de Caja

## Problema Identificado

Anteriormente, la tabla `cierre_caja` guardaba todas las órdenes como un JSON completo en la columna `ordenes`, lo cual:

- Duplicaba información ya almacenada en la tabla `ordenes`
- Dificultaba las consultas y reportes
- No permitía relacionar órdenes con sus cierres de forma estructurada

## Solución Implementada

### 1. Modelo de Datos Mejorado

**Tabla `cierre_caja`:**

- ✅ `total_ordenes`: Cantidad de órdenes en el cierre
- ✅ `session_id`: ID único de la sesión de caja
- ❌ `ordenes` (JSON): Ya no se usa

**Tabla `ordenes`:**

- ✅ `cierre_caja_id`: FK que relaciona cada orden con su cierre

### 2. Flujo Actualizado

1. **Al pagar una orden**: Se guarda en la tabla `ordenes` (como antes)
2. **Al cerrar caja**:
   - Se crea un registro en `cierre_caja` con el resumen
   - Se actualiza `cierre_caja_id` en todas las órdenes pagadas de esa sesión

### 3. Beneficios

✅ **Normalización**: Evita duplicación de datos  
✅ **Consultas SQL**: Fácil obtener órdenes de un cierre con JOIN  
✅ **Reportes**: Filtrar por cierre, empleado, fecha, etc.  
✅ **Auditoría**: Trazabilidad completa de cada orden

## Aplicar Migración

```bash
psql -U postgres -d Restaurant -f migrations/add_cierre_orden_relation.sql
```

## Consultas Útiles

```sql
-- Ver cierres con sus órdenes
SELECT
    c.id AS cierre_id,
    c.empleado,
    c.fecha AS fecha_cierre,
    c.monto_inicial,
    c.monto_final,
    c.total_ordenes,
    COUNT(o.id) AS ordenes_asociadas
FROM cierre_caja c
LEFT JOIN ordenes o ON o.cierre_caja_id = c.id
GROUP BY c.id;

-- Ver órdenes de un cierre específico
SELECT * FROM ordenes WHERE cierre_caja_id = 1;

-- Ver órdenes sin cierre (aún en sesión activa)
SELECT * FROM ordenes WHERE cierre_caja_id IS NULL;
```

## Compatibilidad

El código sigue funcionando con cierres antiguos que tienen JSON en `ordenes`, pero los nuevos cierres usarán la relación normalizada.
