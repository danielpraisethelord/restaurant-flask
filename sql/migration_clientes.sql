-- ==============================================
-- SCRIPT COMPLETO DE MIGRACIÓN: CLIENTES Y PUNTOS
-- ==============================================

-- 1. Crear tabla cliente
CREATE TABLE IF NOT EXISTS cliente (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(200) NOT NULL,
    correo VARCHAR(200) UNIQUE,
    telefono VARCHAR(20),
    puntos INTEGER DEFAULT 0,
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    activo BOOLEAN DEFAULT TRUE
);

-- 2. Agregar campo cliente_id a ordenes
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name='ordenes' AND column_name='cliente_id'
    ) THEN
        ALTER TABLE ordenes ADD COLUMN cliente_id INTEGER REFERENCES cliente(id);
    END IF;
END $$;

-- 3. Crear índices para mejorar rendimiento
CREATE INDEX IF NOT EXISTS idx_ordenes_cliente ON ordenes(cliente_id);
CREATE INDEX IF NOT EXISTS idx_cliente_correo ON cliente(correo);
CREATE INDEX IF NOT EXISTS idx_cliente_activo ON cliente(activo);

-- 4. Agregar comentarios
COMMENT ON TABLE cliente IS 'Tabla de clientes para programa de lealtad';
COMMENT ON COLUMN cliente.puntos IS 'Puntos acumulados (5% de cada compra)';
COMMENT ON COLUMN ordenes.cliente_id IS 'Cliente asociado a la orden (opcional)';

-- 5. Insertar datos de prueba (opcional)
INSERT INTO cliente (nombre, correo, telefono, puntos, activo) VALUES
    ('Juan Pérez', 'juan.perez@example.com', '5551234567', 0, TRUE),
    ('María García', 'maria.garcia@example.com', '5559876543', 50, TRUE),
    ('Carlos López', 'carlos.lopez@example.com', '5555555555', 100, TRUE)
ON CONFLICT (correo) DO NOTHING;

-- 6. Verificar estructura
SELECT 'Tabla cliente creada:' AS resultado, COUNT(*) AS registros FROM cliente;
SELECT 'Campo cliente_id en ordenes:' AS resultado, 
    EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name='ordenes' AND column_name='cliente_id'
    ) AS existe;

COMMIT;
