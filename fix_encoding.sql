-- Script to fix encoding issues in PostgreSQL
-- Run this script to fix existing data and set proper encoding
-- Usage: psql -U postgres -d Restaurant -f fix_encoding.sql

-- Set client encoding to UTF-8
SET client_encoding = 'UTF8';

-- Delete existing products with encoding issues (optional - solo si quieres empezar de nuevo)
-- DELETE FROM producto;

-- Update existing records with encoding issues

-- Fix empleados (employees) table
-- Fix "Juan Pérez"
UPDATE empleado 
SET nombre = 'Juan Pérez'
WHERE nombre LIKE '%Juan P%' 
   OR nombre LIKE '%Juan P├®rez%' 
   OR nombre LIKE '%Juan PÃ©rez%';

-- Fix "María García"
UPDATE empleado 
SET nombre = 'María García'
WHERE nombre LIKE '%Mar├¡a%' 
   OR nombre LIKE '%MarÃ­a%'
   OR nombre LIKE '%Garc├¡a%'
   OR nombre LIKE '%GarcÃ­a%';

-- Fix "Carlos López"
UPDATE empleado 
SET nombre = 'Carlos López'
WHERE nombre LIKE '%Carlos L%' 
   OR nombre LIKE '%L├│pez%' 
   OR nombre LIKE '%LÃ³pez%';

-- Fix "Ana Martínez"
UPDATE empleado 
SET nombre = 'Ana Martínez'
WHERE nombre LIKE '%Ana Mart%' 
   OR nombre LIKE '%Mart├¡nez%' 
   OR nombre LIKE '%MartÃ­nez%';

-- Fix all employee names with encoding issues
UPDATE empleado 
SET nombre = REPLACE(nombre, '├®', 'é')
WHERE nombre LIKE '%├®%';

UPDATE empleado 
SET nombre = REPLACE(nombre, '├í', 'á')
WHERE nombre LIKE '%├í%';

UPDATE empleado 
SET nombre = REPLACE(nombre, '├│', 'ó')
WHERE nombre LIKE '%├│%';

UPDATE empleado 
SET nombre = REPLACE(nombre, '├¡', 'í')
WHERE nombre LIKE '%├¡%';

UPDATE empleado 
SET nombre = REPLACE(nombre, 'Ã©', 'é')
WHERE nombre LIKE '%Ã©%';

UPDATE empleado 
SET nombre = REPLACE(nombre, 'Ã¡', 'á')
WHERE nombre LIKE '%Ã¡%';

UPDATE empleado 
SET nombre = REPLACE(nombre, 'Ã³', 'ó')
WHERE nombre LIKE '%Ã³%';

UPDATE empleado 
SET nombre = REPLACE(nombre, 'Ã­', 'í')
WHERE nombre LIKE '%Ã­%';

-- Fix productos (products) table
-- Fix "Café Americano" - busca el patrón corrupto
UPDATE producto 
SET nombre = 'Café Americano', 
    descripcion = 'Café americano caliente'
WHERE nombre LIKE '%Caf%' OR nombre LIKE '%Caf├®%' OR nombre LIKE '%CafÃ©%';

-- Fix "Ensalada César"
UPDATE producto 
SET nombre = 'Ensalada César'
WHERE nombre LIKE '%César%' OR nombre LIKE '%Cesar%' OR nombre LIKE '%C├®sar%' OR nombre LIKE '%CÃ©sar%';

-- Fix "Flan Napolitano"
UPDATE producto 
SET nombre = 'Flan Napolitano'
WHERE nombre LIKE '%Napolitano%' OR nombre LIKE '%Napolit├íno%' OR nombre LIKE '%NapolitÃ¡no%';

-- Fix "Sopa del Día"
UPDATE producto 
SET nombre = 'Sopa del Día'
WHERE nombre LIKE '%Sopa del D%' 
   OR nombre LIKE '%Sopa del DÃ­a%' 
   OR nombre LIKE '%Sopa del D├¡a%';

-- Fix all descriptions that might have encoding issues
UPDATE producto 
SET descripcion = REPLACE(descripcion, '├®', 'é')
WHERE descripcion LIKE '%├®%';

UPDATE producto 
SET descripcion = REPLACE(descripcion, '├í', 'á')
WHERE descripcion LIKE '%├í%';

UPDATE producto 
SET descripcion = REPLACE(descripcion, '├│', 'ó')
WHERE descripcion LIKE '%├│%';

UPDATE producto 
SET descripcion = REPLACE(descripcion, '├║', 'ú')
WHERE descripcion LIKE '%├║%';

UPDATE producto 
SET descripcion = REPLACE(descripcion, '├▒', 'ñ')
WHERE descripcion LIKE '%├▒%';

UPDATE producto 
SET descripcion = REPLACE(descripcion, '├¡', 'í')
WHERE descripcion LIKE '%├¡%';

UPDATE producto 
SET nombre = REPLACE(nombre, '├¡', 'í')
WHERE nombre LIKE '%├¡%';

UPDATE producto 
SET descripcion = REPLACE(descripcion, 'Ã­', 'í')
WHERE descripcion LIKE '%Ã­%';

UPDATE producto 
SET nombre = REPLACE(nombre, 'Ã­', 'í')
WHERE nombre LIKE '%Ã­%';

-- Verify encoding
SHOW client_encoding;

-- Check database encoding
SELECT datname, pg_encoding_to_char(encoding) 
FROM pg_database 
WHERE datname IN ('Restaurant', 'restaurant');

-- Show updated employees
SELECT id, nombre, rol, codigo FROM empleado;

-- Show updated products
SELECT id, nombre, descripcion FROM producto 
WHERE nombre LIKE '%Café%' 
   OR nombre LIKE '%César%' 
   OR nombre LIKE '%Día%';

