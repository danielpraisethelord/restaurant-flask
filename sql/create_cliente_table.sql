-- Tabla de clientes para sistema de puntos
CREATE TABLE cliente (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    correo VARCHAR(150) UNIQUE NOT NULL,
    telefono VARCHAR(20),
    puntos INTEGER NOT NULL DEFAULT 0,
    fecha_registro TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

-- Índices para mejorar búsquedas
CREATE INDEX idx_cliente_correo ON cliente(correo);
CREATE INDEX idx_cliente_activo ON cliente(activo);
CREATE INDEX idx_cliente_nombre ON cliente(nombre);

-- Comentarios de tabla y columnas
COMMENT ON TABLE cliente IS 'Tabla de clientes del sistema de puntos';
COMMENT ON COLUMN cliente.puntos IS 'Puntos acumulados del cliente';
COMMENT ON COLUMN cliente.activo IS 'Indica si el cliente está activo (soft delete)';
