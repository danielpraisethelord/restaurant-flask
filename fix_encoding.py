#!/usr/bin/env python3
"""
Script para corregir problemas de codificación UTF-8 en PostgreSQL
Ejecutar: python fix_encoding.py
"""

import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT
from config import Config
import sys


def fix_encoding():
    """Fix encoding issues in PostgreSQL database"""
    try:
        # Connect to PostgreSQL
        conn = psycopg2.connect(
            host=Config.POSTGRES_HOST,
            port=Config.POSTGRES_PORT,
            user=Config.POSTGRES_USER,
            password=Config.POSTGRES_PASSWORD,
            database="postgres",  # Connect to default database first
        )
        conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
        cur = conn.cursor()

        # Check database encoding
        print("Verificando codificación de la base de datos...")
        cur.execute(
            """
            SELECT datname, pg_encoding_to_char(encoding) 
            FROM pg_database 
            WHERE datname IN ('Restaurant', 'restaurant')
        """
        )
        result = cur.fetchone()

        if result:
            db_name, encoding = result
            print(f"Base de datos encontrada: {db_name}")
            print(f"Codificación actual: {encoding}")

            if encoding != "UTF8":
                print(f"⚠️  ADVERTENCIA: La base de datos no está en UTF-8")
                print("   Se recomienda recrear la base de datos con UTF-8")
                print("   Ejecuta: psql -U postgres -f recreate_database.sql")
            else:
                print("✅ La base de datos está en UTF-8")
        else:
            print("⚠️  No se encontró la base de datos 'Restaurant' o 'restaurant'")
            print("   Asegúrate de que la base de datos existe")
            return

        # Connect to the Restaurant database
        cur.close()
        conn.close()

        conn = psycopg2.connect(
            host=Config.POSTGRES_HOST,
            port=Config.POSTGRES_PORT,
            user=Config.POSTGRES_USER,
            password=Config.POSTGRES_PASSWORD,
            database=Config.POSTGRES_DB,
        )
        conn.set_client_encoding("UTF8")
        cur = conn.cursor()

        # Fix corrupted data
        print("\nCorrigiendo datos con problemas de codificación...")

        # Fix empleados (employees)
        print("\n--- Corrigiendo tabla empleado ---")

        # Fix "Juan Pérez"
        cur.execute(
            """
            UPDATE empleado 
            SET nombre = 'Juan Pérez'
            WHERE nombre LIKE '%Juan P%' 
               OR nombre LIKE '%Juan P├®rez%' 
               OR nombre LIKE '%Juan PÃ©rez%'
        """
        )
        print(f"  - Registros de 'Juan Pérez' actualizados: {cur.rowcount}")

        # Fix "María García"
        cur.execute(
            """
            UPDATE empleado 
            SET nombre = 'María García'
            WHERE (nombre LIKE '%Mar├¡a%' OR nombre LIKE '%MarÃ­a%')
               AND (nombre LIKE '%Garc├¡a%' OR nombre LIKE '%GarcÃ­a%' OR nombre LIKE '%Garcia%')
        """
        )
        if cur.rowcount == 0:
            # Try individual fixes
            cur.execute(
                """
                UPDATE empleado 
                SET nombre = REPLACE(REPLACE(nombre, 'Mar├¡a', 'María'), 'MarÃ­a', 'María')
                WHERE nombre LIKE '%Mar%'
            """
            )
            cur.execute(
                """
                UPDATE empleado 
                SET nombre = REPLACE(REPLACE(nombre, 'Garc├¡a', 'García'), 'GarcÃ­a', 'García')
                WHERE nombre LIKE '%Garc%'
            """
            )
        print(f"  - Registros de 'María García' actualizados: {cur.rowcount}")

        # Fix "Carlos López"
        cur.execute(
            """
            UPDATE empleado 
            SET nombre = 'Carlos López'
            WHERE nombre LIKE '%Carlos L%' 
               OR nombre LIKE '%L├│pez%' 
               OR nombre LIKE '%LÃ³pez%'
        """
        )
        print(f"  - Registros de 'Carlos López' actualizados: {cur.rowcount}")

        # Fix "Ana Martínez"
        cur.execute(
            """
            UPDATE empleado 
            SET nombre = 'Ana Martínez'
            WHERE nombre LIKE '%Ana Mart%' 
               OR nombre LIKE '%Mart├¡nez%' 
               OR nombre LIKE '%MartÃ­nez%'
        """
        )
        print(f"  - Registros de 'Ana Martínez' actualizados: {cur.rowcount}")

        # Fix all employee names with encoding issues
        employee_replacements = [
            ("├®", "é"),
            ("├í", "á"),
            ("├│", "ó"),
            ("├¡", "í"),
            ("Ã©", "é"),
            ("Ã¡", "á"),
            ("Ã³", "ó"),
            ("Ã­", "í"),
        ]

        for old_char, new_char in employee_replacements:
            cur.execute(
                f"""
                UPDATE empleado 
                SET nombre = REPLACE(nombre, '{old_char}', '{new_char}')
                WHERE nombre LIKE '%{old_char}%'
            """
            )
            if cur.rowcount > 0:
                print(
                    f"  - Empleados: Reemplazado '{old_char}' por '{new_char}': {cur.rowcount} registros"
                )

        # Fix productos (products)
        print("\n--- Corrigiendo tabla producto ---")

        # Fix Café
        cur.execute(
            """
            UPDATE producto 
            SET nombre = 'Café Americano', 
                descripcion = 'Café americano caliente'
            WHERE nombre LIKE '%Caf%' 
               OR nombre LIKE '%Caf├®%' 
               OR nombre LIKE '%CafÃ©%'
        """
        )
        print(f"  - Registros de 'Café' actualizados: {cur.rowcount}")

        # Fix César
        cur.execute(
            """
            UPDATE producto 
            SET nombre = 'Ensalada César'
            WHERE nombre LIKE '%César%' 
               OR nombre LIKE '%Cesar%' 
               OR nombre LIKE '%C├®sar%' 
               OR nombre LIKE '%CÃ©sar%'
        """
        )
        print(f"  - Registros de 'César' actualizados: {cur.rowcount}")

        # Fix "Sopa del Día"
        cur.execute(
            """
            UPDATE producto 
            SET nombre = 'Sopa del Día'
            WHERE nombre LIKE '%Sopa del D%' 
               OR nombre LIKE '%Sopa del DÃ­a%' 
               OR nombre LIKE '%Sopa del D├¡a%'
        """
        )
        print(f"  - Registros de 'Sopa del Día' actualizados: {cur.rowcount}")

        # Fix descriptions with encoding issues
        replacements = [
            ("├®", "é"),
            ("├í", "á"),
            ("├│", "ó"),
            ("├║", "ú"),
            ("├▒", "ñ"),
            ("├¡", "í"),
            ("Ã©", "é"),
            ("Ã¡", "á"),
            ("Ã³", "ó"),
            ("Ãº", "ú"),
            ("Ã±", "ñ"),
            ("Ã­", "í"),
        ]

        for old_char, new_char in replacements:
            cur.execute(
                f"""
                UPDATE producto 
                SET descripcion = REPLACE(descripcion, '{old_char}', '{new_char}'),
                    nombre = REPLACE(nombre, '{old_char}', '{new_char}')
                WHERE descripcion LIKE '%{old_char}%' 
                   OR nombre LIKE '%{old_char}%'
            """
            )
            if cur.rowcount > 0:
                print(
                    f"  - Reemplazado '{old_char}' por '{new_char}': {cur.rowcount} registros"
                )

        conn.commit()

        # Verify fixes
        print("\n--- Verificando correcciones ---")

        # Verify employees
        print("\nEmpleados:")
        cur.execute("SELECT id, nombre, rol, codigo FROM empleado ORDER BY id")
        employees = cur.fetchall()
        for row in employees:
            print(f"  ID: {row[0]}, Nombre: {row[1]}, Rol: {row[2]}, Código: {row[3]}")

        # Verify products
        print("\nProductos con caracteres especiales:")
        cur.execute(
            "SELECT id, nombre, descripcion FROM producto WHERE nombre LIKE '%Café%' OR nombre LIKE '%César%' OR nombre LIKE '%Día%'"
        )
        results = cur.fetchall()

        if results:
            for row in results:
                print(
                    f"  ID: {row[0]}, Nombre: {row[1]}, Descripción: {row[2][:50]}..."
                )

        # Check client encoding
        cur.execute("SHOW client_encoding")
        encoding = cur.fetchone()[0]
        print(f"\n✅ Codificación del cliente: {encoding}")

        cur.close()
        conn.close()

        print("\n✅ Proceso completado!")
        print("\nPróximos pasos:")
        print("1. Reinicia la aplicación Flask")
        print("2. Verifica que los productos se muestren correctamente")
        print("3. Si aún hay problemas, recrea la base de datos con UTF-8")

    except psycopg2.Error as e:
        print(f"❌ Error de PostgreSQL: {e}")
        sys.exit(1)
    except Exception as e:
        print(f"❌ Error: {e}")
        sys.exit(1)


if __name__ == "__main__":
    print("=" * 60)
    print("Script de Corrección de Codificación UTF-8")
    print("=" * 60)
    fix_encoding()
