-- Script para agregar campos de puntos y descuentos a la tabla ordenes
-- Nota: En desarrollo se borra toda la información, así que esto es solo referencia
-- Actualizado: Cambio de descuento_id (FK) a descuentos_aplicados (JSONB) para soportar múltiples descuentos

-- Agregar columna puntos_utilizados
ALTER TABLE ordenes ADD COLUMN IF NOT EXISTS puntos_utilizados INTEGER DEFAULT 0;

-- Agregar columna descuentos_aplicados como JSONB para almacenar array de descuentos
ALTER TABLE ordenes ADD COLUMN IF NOT EXISTS descuentos_aplicados JSONB;

-- Comentarios
COMMENT ON COLUMN ordenes.puntos_utilizados IS 'Cantidad de puntos del cliente utilizados para pagar esta orden';
COMMENT ON COLUMN ordenes.descuentos_aplicados IS 'Array JSON de descuentos aplicados a los productos de esta orden. Formato: [{id, nombre, tipo, valor, monto_total_aplicado}]';

-- Índice para mejorar consultas en JSONB
CREATE INDEX IF NOT EXISTS idx_ordenes_puntos_utilizados ON ordenes(puntos_utilizados) WHERE puntos_utilizados > 0;
CREATE INDEX IF NOT EXISTS idx_ordenes_descuentos_gin ON ordenes USING gin(descuentos_aplicados);
