-- Agregar campo cliente_id a la tabla ordenes
ALTER TABLE ordenes ADD COLUMN cliente_id INTEGER REFERENCES cliente(id);

-- Crear índice para mejorar consultas
CREATE INDEX idx_ordenes_cliente ON ordenes(cliente_id);

-- Comentario
COMMENT ON COLUMN ordenes.cliente_id IS 'Cliente asociado a la orden (opcional)';
