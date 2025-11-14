# Solución de Problemas de Codificación UTF-8 en PostgreSQL

## Problema

Los caracteres especiales (como é, á, í, etc.) se muestran incorrectamente (ej: "Caf├®" en lugar de "Café").

## Solución

### 1. Verificar la codificación de la base de datos

```sql
-- Conectarse a PostgreSQL
psql -U postgres

-- Verificar la codificación de la base de datos
SELECT datname, pg_encoding_to_char(encoding)
FROM pg_database
WHERE datname = 'Restaurant';
```

La codificación debería ser `UTF8`. Si no lo es, necesitas recrear la base de datos.

### 2. Recrear la base de datos con UTF-8 (si es necesario)

```sql
-- Eliminar la base de datos existente (¡CUIDADO! Esto eliminará todos los datos)
DROP DATABASE IF EXISTS "Restaurant";

-- Crear la base de datos con codificación UTF-8
-- Para Linux/Mac:
CREATE DATABASE "Restaurant"
WITH ENCODING 'UTF8'
LC_COLLATE='es_ES.UTF-8'
LC_CTYPE='es_ES.UTF-8'
TEMPLATE=template0;

-- Para Windows:
CREATE DATABASE "Restaurant"
WITH ENCODING 'UTF8';
```

### 3. Ejecutar el script de corrección

```bash
# Desde la línea de comandos
psql -U postgres -d Restaurant -f fix_encoding.sql
```

### 4. Volver a insertar los datos

```bash
# Ejecutar el script de creación de tablas
psql -U postgres -d Restaurant -f create_tables.sql
```

### 5. Verificar la configuración del cliente

Cuando ejecutes scripts SQL, asegúrate de que el cliente esté configurado para UTF-8:

```sql
-- En psql, ejecutar:
SET client_encoding = 'UTF8';

-- Verificar:
SHOW client_encoding;
```

### 6. Configurar la conexión desde Python

La aplicación Flask ya está configurada para usar UTF-8 en `config.py` y `database.py`.

## Verificación

Después de aplicar los cambios, verifica que los datos se muestren correctamente:

```sql
SELECT nombre, descripcion FROM producto WHERE nombre LIKE '%Café%';
```

Deberías ver "Café Americano" correctamente.

## Notas Adicionales

- Si usas Windows, es posible que necesites instalar las locales UTF-8
- Asegúrate de que tu terminal/consola también esté configurada para UTF-8
- Si usas pgAdmin, verifica que la codificación del cliente esté en UTF-8

## Comandos Útiles

```sql
-- Ver todas las bases de datos y sus codificaciones
SELECT datname, pg_encoding_to_char(encoding) FROM pg_database;

-- Ver la codificación actual del cliente
SHOW client_encoding;

-- Cambiar la codificación del cliente
SET client_encoding = 'UTF8';

-- Ver la codificación de una tabla específica
SELECT c.relname, pg_encoding_to_char(c.relencoding)
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE c.relname = 'producto';
```
