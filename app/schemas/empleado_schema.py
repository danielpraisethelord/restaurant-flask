from marshmallow import Schema, fields, validates, ValidationError


class EmpleadoCodigoSchema(Schema):
    codigo = fields.Str(required=True)

    @validates("codigo")
    def validate_codigo_field(self, value, **kwargs):
        if not value.isdigit() or len(value) != 4:
            raise ValidationError("El código debe tener 4 dígitos numéricos")

