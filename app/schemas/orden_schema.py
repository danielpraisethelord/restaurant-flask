from marshmallow import Schema, fields, validates, ValidationError


class OrdenProductoSchema(Schema):
    producto_id = fields.Int(required=True)
    cantidad = fields.Int(required=True)
    precio_unitario = fields.Float(required=True)
    precio_original = fields.Float(required=False, allow_none=True)
    descuento_id = fields.Int(required=False, allow_none=True)

    @validates("cantidad")
    def validate_cantidad(self, value, **kwargs):
        if value <= 0:
            raise ValidationError("La cantidad debe ser mayor a 0")

    @validates("precio_unitario")
    def validate_precio_unitario(self, value, **kwargs):
        if value <= 0:
            raise ValidationError("El precio debe ser mayor a 0")


class OrdenSchema(Schema):
    productos = fields.List(fields.Nested(OrdenProductoSchema), required=True)
    cliente_id = fields.Int(required=False, allow_none=True)
