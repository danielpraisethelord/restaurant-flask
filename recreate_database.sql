-- Script para recrear la base de datos con codificación UTF-8 correcta
-- IMPORTANTE: Este script eliminará todos los datos existentes
-- Ejecutar como superusuario: psql -U postgres -f recreate_database.sql

-- Eliminar la base de datos existente (si existe)
DROP DATABASE IF EXISTS "Restaurant";

-- Crear la base de datos con codificación UTF-8
-- Para Windows:
CREATE DATABASE "Restaurant" 
WITH ENCODING 'UTF8'
OWNER = postgres;

-- Para Linux/Mac (descomentar si es necesario):
-- CREATE DATABASE "Restaurant" 
-- WITH ENCODING 'UTF8' 
-- LC_COLLATE='es_ES.UTF-8' 
-- LC_CTYPE='es_ES.UTF-8' 
-- TEMPLATE=template0
-- OWNER = postgres;

-- Conectarse a la nueva base de datos
\c "Restaurant"

-- Establecer codificación del cliente
SET client_encoding = 'UTF8';

-- Verificar la codificación
SELECT datname, pg_encoding_to_char(encoding) 
FROM pg_database 
WHERE datname = 'Restaurant';

-- Ahora ejecutar create_tables.sql desde esta base de datos
-- \i create_tables.sql

