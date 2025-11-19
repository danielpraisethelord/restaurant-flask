-- Migración: Agregar estado_cocina a tabla ordenes
-- Fecha: 2025-11-18

-- 1. Crear enum para estado_cocina
CREATE TYPE estado_cocina_enum AS ENUM ('pendiente', 'en_preparacion', 'lista', 'entregada');

-- 2. Agregar columna a tabla ordenes
ALTER TABLE ordenes 
ADD COLUMN estado_cocina estado_cocina_enum DEFAULT 'pendiente' NOT NULL;

-- 3. Verificar cambios
SELECT column_name, data_type, column_default 
FROM information_schema.columns 
WHERE table_name = 'ordenes' AND column_name = 'estado_cocina';
