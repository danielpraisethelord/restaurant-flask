-- Migración: Agregar valor 'cocinero' al enum rol_enum
-- Fecha: 2025-11-18

-- Agregar nuevo valor al enum existente
ALTER TYPE rol_enum ADD VALUE 'cocinero';

-- Verificar que se agregó correctamente
SELECT enumlabel FROM pg_enum WHERE enumtypid = 'rol_enum'::regtype ORDER BY enumlabel;
