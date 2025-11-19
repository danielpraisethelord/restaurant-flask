-- Script de migración: Crear tabla descuento
-- Fecha: 2024-01-15
-- Descripción: Tabla para gestión de descuentos (porcentaje/monto fijo, aplicable a global/categoría/producto)

-- Crear ENUM para tipo de descuento
CREATE TYPE tipo_descuento_enum AS ENUM ('porcentaje', 'monto_fijo');

-- Crear ENUM para aplicabilidad
CREATE TYPE aplicable_a_enum AS ENUM ('global', 'categoria', 'producto');

-- Crear tabla descuento
CREATE TABLE IF NOT EXISTS descuento (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    tipo tipo_descuento_enum NOT NULL,
    valor DECIMAL(10, 2) NOT NULL CHECK (valor >= 0),
    aplicable_a aplicable_a_enum NOT NULL,
    categoria VARCHAR(50),
    producto_id INTEGER REFERENCES producto(id) ON DELETE CASCADE,
    fecha_inicio TIMESTAMP NOT NULL,
    fecha_fin TIMESTAMP NOT NULL,
    activo BOOLEAN DEFAULT TRUE,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Validaciones
    CONSTRAINT check_fecha_valida CHECK (fecha_fin > fecha_inicio),
    CONSTRAINT check_porcentaje_rango CHECK (
        tipo != 'porcentaje' OR (valor >= 0 AND valor <= 100)
    ),
    CONSTRAINT check_categoria_producto CHECK (
        (aplicable_a = 'global' AND categoria IS NULL AND producto_id IS NULL) OR
        (aplicable_a = 'categoria' AND categoria IS NOT NULL AND producto_id IS NULL) OR
        (aplicable_a = 'producto' AND categoria IS NULL AND producto_id IS NOT NULL)
    )
);

-- Índices para optimizar consultas
CREATE INDEX idx_descuento_activo ON descuento(activo);
CREATE INDEX idx_descuento_categoria ON descuento(categoria) WHERE categoria IS NOT NULL;
CREATE INDEX idx_descuento_producto_id ON descuento(producto_id) WHERE producto_id IS NOT NULL;
CREATE INDEX idx_descuento_fecha_inicio ON descuento(fecha_inicio);
CREATE INDEX idx_descuento_fecha_fin ON descuento(fecha_fin);
CREATE INDEX idx_descuento_aplicable_a ON descuento(aplicable_a);

-- Comentarios
COMMENT ON TABLE descuento IS 'Tabla para gestión de descuentos aplicables a productos, categorías o globalmente';
COMMENT ON COLUMN descuento.tipo IS 'Tipo de descuento: porcentaje (0-100) o monto_fijo (valor absoluto)';
COMMENT ON COLUMN descuento.aplicable_a IS 'Ámbito del descuento: global, categoria, producto';
COMMENT ON COLUMN descuento.categoria IS 'Categoría del producto (solo si aplicable_a = categoria)';
COMMENT ON COLUMN descuento.producto_id IS 'ID del producto (solo si aplicable_a = producto)';
COMMENT ON COLUMN descuento.fecha_inicio IS 'Fecha y hora de inicio de vigencia del descuento';
COMMENT ON COLUMN descuento.fecha_fin IS 'Fecha y hora de fin de vigencia del descuento';
COMMENT ON COLUMN descuento.activo IS 'Indica si el descuento está activo (puede ser desactivado manualmente)';

-- Insertar descuentos de ejemplo (opcional, comentado por defecto)
-- INSERT INTO descuento (nombre, descripcion, tipo, valor, aplicable_a, categoria, producto_id, fecha_inicio, fecha_fin, activo)
-- VALUES 
--     ('Descuento Global 10%', 'Descuento general del 10% en todos los productos', 'porcentaje', 10.00, 'global', NULL, NULL, NOW(), NOW() + INTERVAL '30 days', TRUE),
--     ('Descuento Bebidas 15%', 'Descuento del 15% en categoría de bebidas', 'porcentaje', 15.00, 'categoria', 'Bebidas', NULL, NOW(), NOW() + INTERVAL '7 days', TRUE),
--     ('Descuento Fijo Hamburguesa', 'Descuento de $20 en hamburguesa clásica', 'monto_fijo', 20.00, 'producto', NULL, 1, NOW(), NOW() + INTERVAL '15 days', TRUE);

COMMIT;
