from marshmallow import Schema, fields, validates, ValidationError


class OrdenProductoSchema(Schema):
    producto_id = fields.Int(required=True)
    cantidad = fields.Int(required=True)
    precio = fields.Float(required=True, data_key="precio_unitario")

    @validates("cantidad")
    def validate_cantidad(self, value, **kwargs):
        if value <= 0:
            raise ValidationError("La cantidad debe ser mayor a 0")

    @validates("precio")
    def validate_precio(self, value, **kwargs):
        if value <= 0:
            raise ValidationError("El precio debe ser mayor a 0")


class OrdenSchema(Schema):
    productos = fields.List(fields.Nested(OrdenProductoSchema), required=True)
