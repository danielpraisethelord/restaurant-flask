-- ==============================================
-- MIGRACIÓN: Tabla de Reportes
-- ==============================================
-- Fecha: 2025-11-17
-- Descripción: Crea tabla para guardar historial de reportes generados

-- 1. Crear tabla reporte
CREATE TABLE IF NOT EXISTS reporte (
    id SERIAL PRIMARY KEY,
    tipo VARCHAR(50) NOT NULL CHECK (tipo IN ('ventas', 'ganancias', 'productos', 'general', 'inversiones')),
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE NOT NULL,
    empleado_generador VARCHAR(100) NOT NULL,
    empleado_filtro VARCHAR(100),
    datos_json JSONB,
    fecha_generacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 2. Crear índices para mejorar rendimiento
CREATE INDEX IF NOT EXISTS idx_reporte_tipo ON reporte(tipo);
CREATE INDEX IF NOT EXISTS idx_reporte_fechas ON reporte(fecha_inicio, fecha_fin);
CREATE INDEX IF NOT EXISTS idx_reporte_empleado_gen ON reporte(empleado_generador);
CREATE INDEX IF NOT EXISTS idx_reporte_fecha_gen ON reporte(fecha_generacion DESC);

-- 3. Agregar comentarios
COMMENT ON TABLE reporte IS 'Historial de reportes generados por el sistema';
COMMENT ON COLUMN reporte.tipo IS 'Tipo de reporte: ventas, ganancias, productos, general, inversiones';
COMMENT ON COLUMN reporte.fecha_inicio IS 'Fecha inicio del período del reporte';
COMMENT ON COLUMN reporte.fecha_fin IS 'Fecha fin del período del reporte';
COMMENT ON COLUMN reporte.empleado_generador IS 'Empleado que generó el reporte';
COMMENT ON COLUMN reporte.empleado_filtro IS 'Empleado usado como filtro en el reporte (opcional)';
COMMENT ON COLUMN reporte.datos_json IS 'Snapshot de los datos del reporte en formato JSON';
COMMENT ON COLUMN reporte.fecha_generacion IS 'Fecha y hora de generación del reporte';

-- 4. Verificar tabla creada
\d reporte
