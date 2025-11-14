from marshmallow import Schema, fields, validates, ValidationError


class ProductoSchema(Schema):
    categoria = fields.Str(required=True)
    nombre = fields.Str(required=True)
    costo = fields.Float(required=True)
    precio = fields.Float(required=True)
    descripcion = fields.Str(allow_none=True)
    img = fields.Str(allow_none=True)
    status = fields.Str(required=True)

    @validates("costo")
    def validate_costo(self, value):
        if value < 0:
            raise ValidationError("El costo debe ser mayor o igual a 0")

    @validates("precio")
    def validate_precio(self, value):
        if value < 0:
            raise ValidationError("El precio debe ser mayor o igual a 0")
