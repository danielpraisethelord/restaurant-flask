from flask import session
from sqlalchemy import text, func
from datetime import datetime, date
from app.database import db
from app.repositories.reporte_repository import ReporteRepository
from decimal import Decimal


class ReporteService:
    def __init__(self):
        self.repo = ReporteRepository()

    def generar_reporte_ventas(self, fecha_inicio, fecha_fin, empleado_id=None):
        """
        Genera reporte de ventas con desglose diario.

        Args:
            fecha_inicio (str): Fecha inicio en formato YYYY-MM-DD
            fecha_fin (str): Fecha fin en formato YYYY-MM-DD
            empleado_id (int, optional): ID del empleado para filtrar

        Returns:
            dict: Datos del reporte de ventas
        """
        try:
            # Convertir strings a objetos date
            if isinstance(fecha_inicio, str):
                fecha_inicio = datetime.strptime(fecha_inicio, "%Y-%m-%d").date()
            if isinstance(fecha_fin, str):
                fecha_fin = datetime.strptime(fecha_fin, "%Y-%m-%d").date()

            # Query base para ventas por día
            query = """
                SELECT 
                    DATE(fecha) as dia,
                    COUNT(DISTINCT id) as total_ordenes,
                    SUM(total) as ingresos_dia,
                    AVG(total) as ticket_promedio
                FROM ordenes
                WHERE DATE(fecha) BETWEEN :fecha_inicio AND :fecha_fin
                AND pagada = TRUE
            """

            params = {"fecha_inicio": fecha_inicio, "fecha_fin": fecha_fin}

            # Filtrar por empleado si se proporciona
            if empleado_id:
                # Buscar nombre del empleado
                empleado_query = text("SELECT nombre FROM empleado WHERE id = :emp_id")
                empleado_result = db.session.execute(
                    empleado_query, {"emp_id": empleado_id}
                ).fetchone()
                if empleado_result:
                    empleado_nombre = empleado_result[0]
                    query += " AND empleado = :empleado"
                    params["empleado"] = empleado_nombre

            query += " GROUP BY DATE(fecha) ORDER BY dia"

            result = db.session.execute(text(query), params).fetchall()

            # Formatear resultados
            ventas_por_dia = []
            total_ingresos = 0
            total_ordenes = 0

            for row in result:
                dia_data = {
                    "fecha": row[0].isoformat() if row[0] else None,
                    "total_ordenes": int(row[1]) if row[1] else 0,
                    "ingresos": float(row[2]) if row[2] else 0.0,
                    "ticket_promedio": float(row[3]) if row[3] else 0.0,
                }
                ventas_por_dia.append(dia_data)
                total_ingresos += dia_data["ingresos"]
                total_ordenes += dia_data["total_ordenes"]

            # Calcular ticket promedio general
            ticket_promedio_general = (
                total_ingresos / total_ordenes if total_ordenes > 0 else 0
            )

            return {
                "success": True,
                "fecha_inicio": fecha_inicio.isoformat(),
                "fecha_fin": fecha_fin.isoformat(),
                "ventas_por_dia": ventas_por_dia,
                "resumen": {
                    "total_ingresos": round(total_ingresos, 2),
                    "total_ordenes": total_ordenes,
                    "ticket_promedio": round(ticket_promedio_general, 2),
                },
            }

        except Exception as e:
            return {"success": False, "message": f"Error al generar reporte: {str(e)}"}

    def calcular_ganancias(self, fecha_inicio, fecha_fin, empleado_id=None):
        """
        Calcula ganancias (ingresos - inversiones simuladas).
        Inversión = costo del producto × cantidad vendida.

        Args:
            fecha_inicio (str): Fecha inicio en formato YYYY-MM-DD
            fecha_fin (str): Fecha fin en formato YYYY-MM-DD
            empleado_id (int, optional): ID del empleado para filtrar

        Returns:
            dict: Datos de ganancias con desglose
        """
        try:
            # Convertir strings a objetos date
            if isinstance(fecha_inicio, str):
                fecha_inicio = datetime.strptime(fecha_inicio, "%Y-%m-%d").date()
            if isinstance(fecha_fin, str):
                fecha_fin = datetime.strptime(fecha_fin, "%Y-%m-%d").date()

            # Query para calcular ingresos, costos y ganancias
            query = """
                SELECT 
                    DATE(o.fecha) as dia,
                    SUM(o.total) as ingresos_dia,
                    SUM(op.cantidad * p.costo) as costos_dia,
                    SUM(o.total) - SUM(op.cantidad * p.costo) as ganancia_dia,
                    COUNT(DISTINCT o.id) as ordenes_dia
                FROM ordenes o
                JOIN orden_producto op ON o.id = op.orden_id
                JOIN producto p ON op.producto_id = p.id
                WHERE DATE(o.fecha) BETWEEN :fecha_inicio AND :fecha_fin
                AND o.pagada = TRUE
            """

            params = {"fecha_inicio": fecha_inicio, "fecha_fin": fecha_fin}

            # Filtrar por empleado si se proporciona
            if empleado_id:
                empleado_query = text("SELECT nombre FROM empleado WHERE id = :emp_id")
                empleado_result = db.session.execute(
                    empleado_query, {"emp_id": empleado_id}
                ).fetchone()
                if empleado_result:
                    empleado_nombre = empleado_result[0]
                    query += " AND o.empleado = :empleado"
                    params["empleado"] = empleado_nombre

            query += " GROUP BY DATE(o.fecha) ORDER BY dia"

            result = db.session.execute(text(query), params).fetchall()

            # Formatear resultados
            ganancias_por_dia = []
            total_ingresos = 0
            total_costos = 0
            total_ganancias = 0

            for row in result:
                ingresos = float(row[1]) if row[1] else 0.0
                costos = float(row[2]) if row[2] else 0.0
                ganancia = float(row[3]) if row[3] else 0.0

                dia_data = {
                    "fecha": row[0].isoformat() if row[0] else None,
                    "ingresos": round(ingresos, 2),
                    "costos": round(costos, 2),
                    "ganancia": round(ganancia, 2),
                    "margen": (
                        round((ganancia / ingresos) * 100, 2) if ingresos > 0 else 0
                    ),
                    "ordenes": int(row[4]) if row[4] else 0,
                }
                ganancias_por_dia.append(dia_data)

                total_ingresos += ingresos
                total_costos += costos
                total_ganancias += ganancia

            # Calcular margen de ganancia general
            margen_general = (
                (total_ganancias / total_ingresos) * 100 if total_ingresos > 0 else 0
            )

            return {
                "success": True,
                "fecha_inicio": fecha_inicio.isoformat(),
                "fecha_fin": fecha_fin.isoformat(),
                "ganancias_por_dia": ganancias_por_dia,
                "resumen": {
                    "total_ingresos": round(total_ingresos, 2),
                    "total_costos": round(total_costos, 2),
                    "total_ganancias": round(total_ganancias, 2),
                    "margen_ganancia": round(margen_general, 2),
                },
            }

        except Exception as e:
            return {
                "success": False,
                "message": f"Error al calcular ganancias: {str(e)}",
            }

    def obtener_inversiones(self, fecha_inicio, fecha_fin, empleado_id=None):
        """
        Calcula inversiones simuladas (costo × cantidad vendida).

        Args:
            fecha_inicio (str): Fecha inicio en formato YYYY-MM-DD
            fecha_fin (str): Fecha fin en formato YYYY-MM-DD
            empleado_id (int, optional): ID del empleado para filtrar

        Returns:
            dict: Datos de inversiones
        """
        try:
            # Convertir strings a objetos date
            if isinstance(fecha_inicio, str):
                fecha_inicio = datetime.strptime(fecha_inicio, "%Y-%m-%d").date()
            if isinstance(fecha_fin, str):
                fecha_fin = datetime.strptime(fecha_fin, "%Y-%m-%d").date()

            # Query para calcular inversiones por categoría
            query = """
                SELECT 
                    p.categoria,
                    SUM(op.cantidad * p.costo) as inversion_categoria,
                    SUM(op.cantidad) as unidades_vendidas
                FROM ordenes o
                JOIN orden_producto op ON o.id = op.orden_id
                JOIN producto p ON op.producto_id = p.id
                WHERE DATE(o.fecha) BETWEEN :fecha_inicio AND :fecha_fin
                AND o.pagada = TRUE
            """

            params = {"fecha_inicio": fecha_inicio, "fecha_fin": fecha_fin}

            # Filtrar por empleado si se proporciona
            if empleado_id:
                empleado_query = text("SELECT nombre FROM empleado WHERE id = :emp_id")
                empleado_result = db.session.execute(
                    empleado_query, {"emp_id": empleado_id}
                ).fetchone()
                if empleado_result:
                    empleado_nombre = empleado_result[0]
                    query += " AND o.empleado = :empleado"
                    params["empleado"] = empleado_nombre

            query += " GROUP BY p.categoria ORDER BY inversion_categoria DESC"

            result = db.session.execute(text(query), params).fetchall()

            # Formatear resultados
            inversiones_por_categoria = []
            total_inversion = 0

            for row in result:
                inversion = float(row[1]) if row[1] else 0.0
                categoria_data = {
                    "categoria": row[0],
                    "inversion": round(inversion, 2),
                    "unidades": int(row[2]) if row[2] else 0,
                }
                inversiones_por_categoria.append(categoria_data)
                total_inversion += inversion

            return {
                "success": True,
                "fecha_inicio": fecha_inicio.isoformat(),
                "fecha_fin": fecha_fin.isoformat(),
                "inversiones_por_categoria": inversiones_por_categoria,
                "total_inversion": round(total_inversion, 2),
            }

        except Exception as e:
            return {
                "success": False,
                "message": f"Error al obtener inversiones: {str(e)}",
            }

    def obtener_productos_mas_vendidos(
        self, fecha_inicio, fecha_fin, limite=10, empleado_id=None
    ):
        """
        Obtiene los productos más vendidos en el período.

        Args:
            fecha_inicio (str): Fecha inicio en formato YYYY-MM-DD
            fecha_fin (str): Fecha fin en formato YYYY-MM-DD
            limite (int): Cantidad de productos a retornar (default 10)
            empleado_id (int, optional): ID del empleado para filtrar

        Returns:
            dict: Lista de productos más vendidos
        """
        try:
            # Convertir strings a objetos date
            if isinstance(fecha_inicio, str):
                fecha_inicio = datetime.strptime(fecha_inicio, "%Y-%m-%d").date()
            if isinstance(fecha_fin, str):
                fecha_fin = datetime.strptime(fecha_fin, "%Y-%m-%d").date()

            # Query para productos más vendidos
            query = """
                SELECT 
                    p.nombre,
                    p.categoria,
                    SUM(op.cantidad) as unidades_vendidas,
                    SUM(op.cantidad * op.precio_unitario) as ingresos_producto,
                    SUM(op.cantidad * p.costo) as costo_producto,
                    SUM(op.cantidad * op.precio_unitario) - SUM(op.cantidad * p.costo) as ganancia_producto
                FROM ordenes o
                JOIN orden_producto op ON o.id = op.orden_id
                JOIN producto p ON op.producto_id = p.id
                WHERE DATE(o.fecha) BETWEEN :fecha_inicio AND :fecha_fin
                AND o.pagada = TRUE
            """

            params = {
                "fecha_inicio": fecha_inicio,
                "fecha_fin": fecha_fin,
                "limite": limite,
            }

            # Filtrar por empleado si se proporciona
            if empleado_id:
                empleado_query = text("SELECT nombre FROM empleado WHERE id = :emp_id")
                empleado_result = db.session.execute(
                    empleado_query, {"emp_id": empleado_id}
                ).fetchone()
                if empleado_result:
                    empleado_nombre = empleado_result[0]
                    query += " AND o.empleado = :empleado"
                    params["empleado"] = empleado_nombre

            query += """
                GROUP BY p.nombre, p.categoria
                ORDER BY unidades_vendidas DESC
                LIMIT :limite
            """

            result = db.session.execute(text(query), params).fetchall()

            # Formatear resultados
            productos = []
            for row in result:
                ingresos = float(row[3]) if row[3] else 0.0
                costo = float(row[4]) if row[4] else 0.0
                ganancia = float(row[5]) if row[5] else 0.0

                producto_data = {
                    "nombre": row[0],
                    "categoria": row[1],
                    "unidades_vendidas": int(row[2]) if row[2] else 0,
                    "ingresos": round(ingresos, 2),
                    "costo": round(costo, 2),
                    "ganancia": round(ganancia, 2),
                    "margen": (
                        round((ganancia / ingresos) * 100, 2) if ingresos > 0 else 0
                    ),
                }
                productos.append(producto_data)

            return {
                "success": True,
                "fecha_inicio": fecha_inicio.isoformat(),
                "fecha_fin": fecha_fin.isoformat(),
                "productos": productos,
            }

        except Exception as e:
            return {
                "success": False,
                "message": f"Error al obtener productos: {str(e)}",
            }

    def obtener_ventas_por_empleado(self, fecha_inicio, fecha_fin):
        """
        Obtiene estadísticas de ventas agrupadas por empleado.

        Args:
            fecha_inicio (str): Fecha inicio en formato YYYY-MM-DD
            fecha_fin (str): Fecha fin en formato YYYY-MM-DD

        Returns:
            dict: Datos de ventas por empleado
        """
        try:
            # Convertir strings a objetos date
            if isinstance(fecha_inicio, str):
                fecha_inicio = datetime.strptime(fecha_inicio, "%Y-%m-%d").date()
            if isinstance(fecha_fin, str):
                fecha_fin = datetime.strptime(fecha_fin, "%Y-%m-%d").date()

            # Query para obtener ventas por empleado
            query = """
                SELECT 
                    e.id,
                    e.nombre,
                    e.rol,
                    COUNT(DISTINCT o.id) as total_ordenes,
                    COALESCE(SUM(o.total), 0) as total_ingresos
                FROM empleado e
                LEFT JOIN ordenes o ON o.empleado = e.nombre
                    AND DATE(o.fecha) BETWEEN :fecha_inicio AND :fecha_fin
                    AND o.pagada = TRUE
                GROUP BY e.id, e.nombre, e.rol
                ORDER BY total_ingresos DESC
            """

            params = {"fecha_inicio": fecha_inicio, "fecha_fin": fecha_fin}
            result = db.session.execute(text(query), params).fetchall()

            # Formatear resultados
            empleados = []
            total_ordenes_general = 0
            total_ingresos_general = 0

            for row in result:
                total_ordenes = int(row[3]) if row[3] else 0
                total_ingresos = float(row[4]) if row[4] else 0.0

                empleado_data = {
                    "id": int(row[0]),
                    "nombre": row[1],
                    "rol": row[2],
                    "total_ordenes": total_ordenes,
                    "total_ingresos": round(total_ingresos, 2),
                }
                empleados.append(empleado_data)

                total_ordenes_general += total_ordenes
                total_ingresos_general += total_ingresos

            return {
                "success": True,
                "fecha_inicio": fecha_inicio.isoformat(),
                "fecha_fin": fecha_fin.isoformat(),
                "empleados": empleados,
                "resumen": {
                    "total_empleados": len(empleados),
                    "total_ordenes": total_ordenes_general,
                    "total_ingresos": round(total_ingresos_general, 2),
                },
            }

        except Exception as e:
            return {
                "success": False,
                "message": f"Error al obtener ventas por empleado: {str(e)}",
            }

    def guardar_reporte_historial(
        self, tipo, fecha_inicio, fecha_fin, empleado_filtro=None, datos_json=None
    ):
        """
        Guarda un registro del reporte generado en el historial.

        Args:
            tipo (str): Tipo de reporte (ventas, ganancias, productos, general)
            fecha_inicio (date): Fecha inicio del reporte
            fecha_fin (date): Fecha fin del reporte
            empleado_filtro (str, optional): Empleado filtrado
            datos_json (dict, optional): Snapshot de los datos

        Returns:
            Reporte: Objeto del reporte guardado
        """
        empleado_generador = session.get("empleado_nombre", "Sistema")

        reporte = self.repo.crear_reporte(
            tipo=tipo,
            fecha_inicio=fecha_inicio,
            fecha_fin=fecha_fin,
            empleado_generador=empleado_generador,
            empleado_filtro=empleado_filtro,
            datos_json=datos_json,
        )

        return reporte
