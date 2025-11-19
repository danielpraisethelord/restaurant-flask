-- =====================================================
-- Migración: Agregar Sistema de Impuestos (IVA, IEPS)
-- Fecha: 2025-11-19
-- Descripción: Crea tabla de impuestos y agrega campo a órdenes
-- =====================================================

-- Crear enum para tipo de aplicación del impuesto
DO $$ BEGIN
    CREATE TYPE aplicacion_enum AS ENUM ('global', 'producto', 'categoria');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Crear tabla de impuestos
CREATE TABLE IF NOT EXISTS impuesto (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    porcentaje NUMERIC(5, 2) NOT NULL CHECK (porcentaje >= 0 AND porcentaje <= 100),
    aplicacion aplicacion_enum NOT NULL,
    producto_id INTEGER REFERENCES producto(id) ON DELETE CASCADE,
    categoria VARCHAR(100),
    activo BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Validaciones: si aplicacion = 'producto', debe tener producto_id
    CONSTRAINT check_aplicacion_producto CHECK (
        (aplicacion = 'producto' AND producto_id IS NOT NULL) OR
        (aplicacion != 'producto')
    ),
    
    -- Validaciones: si aplicacion = 'categoria', debe tener categoria
    CONSTRAINT check_aplicacion_categoria CHECK (
        (aplicacion = 'categoria' AND categoria IS NOT NULL) OR
        (aplicacion != 'categoria')
    )
);

-- Agregar campo impuestos_aplicados a tabla ordenes
ALTER TABLE ordenes 
ADD COLUMN IF NOT EXISTS impuestos_aplicados JSONB;

-- Crear índices para optimizar consultas
CREATE INDEX IF NOT EXISTS idx_impuesto_activo ON impuesto(activo);
CREATE INDEX IF NOT EXISTS idx_impuesto_aplicacion ON impuesto(aplicacion);
CREATE INDEX IF NOT EXISTS idx_impuesto_categoria ON impuesto(categoria) WHERE aplicacion = 'categoria';
CREATE INDEX IF NOT EXISTS idx_impuesto_producto ON impuesto(producto_id) WHERE aplicacion = 'producto';

-- Agregar comentarios
COMMENT ON TABLE impuesto IS 'Configuración de impuestos (IVA, IEPS) aplicables a productos';
COMMENT ON COLUMN impuesto.nombre IS 'Nombre del impuesto (ej: IVA, IEPS Bebidas)';
COMMENT ON COLUMN impuesto.porcentaje IS 'Porcentaje del impuesto (16.0 = 16%)';
COMMENT ON COLUMN impuesto.aplicacion IS 'Tipo de aplicación: global, producto, categoria';
COMMENT ON COLUMN impuesto.producto_id IS 'ID del producto si aplicacion = producto';
COMMENT ON COLUMN impuesto.categoria IS 'Nombre de categoría si aplicacion = categoria';
COMMENT ON COLUMN impuesto.activo IS 'Si el impuesto está activo o no';

COMMENT ON COLUMN ordenes.impuestos_aplicados IS 'JSON con impuestos aplicados: [{"id": 1, "nombre": "IVA", "porcentaje": 16.0, "monto": 45.50}]';

-- Insertar IVA 16% global (inactivo por defecto, admin lo activa)
INSERT INTO impuesto (nombre, porcentaje, aplicacion, activo) 
VALUES ('IVA General 16%', 16.0, 'global', false)
ON CONFLICT DO NOTHING;

-- Mensaje de confirmación
DO $$ 
BEGIN 
    RAISE NOTICE 'Migración de impuestos completada exitosamente';
END $$;
