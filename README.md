# Sistema de Restaurante

Aplicación web desarrollada con Flask, PostgreSQL y Redis para la gestión de un restaurante.

## Características

- Sistema de autenticación por código NIP (4 dígitos)
- Gestión de empleados con roles (gerente, cajero, administrador)
- Gestión de productos
- Inicialización de caja para cajeros
- Sesiones almacenadas en Redis con expiración de 15 minutos

## Requisitos

- Python 3.8+
- PostgreSQL 12+
- Redis 6+

## Instalación

1. Clonar el repositorio
2. Instalar dependencias:

```bash
pip install -r requirements.txt
```

3. Configurar PostgreSQL:

   - **IMPORTANTE: Crear la base de datos con codificación UTF-8**:

     ```sql
     -- Para Windows:
     CREATE DATABASE "Restaurant" WITH ENCODING 'UTF8';

     -- Para Linux/Mac:
     CREATE DATABASE "Restaurant"
     WITH ENCODING 'UTF8'
     LC_COLLATE='es_ES.UTF-8'
     LC_CTYPE='es_ES.UTF-8'
     TEMPLATE=template0;
     ```

     O usar el script proporcionado:

     ```bash
     psql -U postgres -f recreate_database.sql
     ```

   - Conectarse a la base de datos y ejecutar el script `create_tables.sql`:
     ```bash
     psql -U postgres -d Restaurant -f create_tables.sql
     ```
     O desde psql:
     ```sql
     \c Restaurant
     SET client_encoding = 'UTF8';
     \i create_tables.sql
     ```
   - **Si tienes problemas con caracteres especiales**, consulta `README_ENCODING.md`

4. Configurar variables de entorno (opcional):

   - Crear un archivo `.env` con las siguientes variables:

   ```
   POSTGRES_HOST=localhost
   POSTGRES_PORT=5432
   POSTGRES_USER=postgres
   POSTGRES_PASSWORD=postgres
   POSTGRES_DB=Restaurant
   REDIS_HOST=localhost
   REDIS_PORT=6379
   REDIS_DB=0
   SECRET_KEY=your-secret-key-here
   ```

5. Iniciar Redis:

```bash
redis-server
```

6. Iniciar la aplicación:

```bash
python app.py
```

7. Acceder a la aplicación en: `http://localhost:5000`

## Estructura del Proyecto

```
restaurant/
├── app.py                 # Aplicación Flask principal
├── config.py             # Configuración de la aplicación
├── database.py           # Configuración de base de datos y Redis
├── models.py             # Modelos de base de datos
├── requirements.txt      # Dependencias del proyecto
├── create_tables.sql     # Script SQL para crear tablas
├── templates/            # Plantillas HTML
│   ├── login.html       # Pantalla de login
│   ├── inicio_caja.html # Pantalla de inicio de caja
│   └── dashboard.html   # Dashboard principal
└── README.md            # Este archivo
```

## Uso

1. Ingresar el código NIP de 4 dígitos del empleado
2. Si el empleado es cajero, se solicitará el monto inicial de la caja
3. Los datos de sesión se guardan en Redis por 15 minutos
4. El monto de caja también se guarda en Redis por 15 minutos

## Códigos de Ejemplo

- Gerente: 1234
- Cajero: 5678
- Administrador: 9012
- Cajero: 3456

## Tecnologías

- Flask: Framework web de Python
- PostgreSQL: Base de datos relacional
- Redis: Almacenamiento en memoria para sesiones
- Tailwind CSS: Framework CSS para estilos
