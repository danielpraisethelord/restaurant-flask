d -- Migración: Relacionar órdenes con cierres de caja
-- Fecha: 2025-11-14

-- 1. Agregar columna cierre_caja_id a la tabla ordenes
ALTER TABLE ordenes 
ADD COLUMN IF NOT EXISTS cierre_caja_id INTEGER REFERENCES cierre_caja(id);

-- 2. Modificar tabla cierre_caja: eliminar columna ordenes (JSON) y agregar campos nuevos
-- Primero, crear columnas nuevas si no existen
ALTER TABLE cierre_caja 
ADD COLUMN IF NOT EXISTS total_ordenes INTEGER DEFAULT 0;

ALTER TABLE cierre_caja 
ADD COLUMN IF NOT EXISTS session_id VARCHAR(200);

-- 3. Opcional: Si quieres eliminar la columna ordenes (que tiene JSON)
-- ADVERTENCIA: Esto eliminará los datos JSON antiguos
-- Descomenta la siguiente línea solo si estás seguro:
-- ALTER TABLE cierre_caja DROP COLUMN IF EXISTS ordenes;

-- 4. Crear índice para mejorar consultas
CREATE INDEX IF NOT EXISTS idx_ordenes_cierre_caja 
ON ordenes(cierre_caja_id);

CREATE INDEX IF NOT EXISTS idx_cierre_caja_session 
ON cierre_caja(session_id);

-- 5. Verificar cambios
\d ordenes
\d cierre_caja
