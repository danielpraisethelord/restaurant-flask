from marshmallow import Schema, fields, validates, ValidationError
import re


class ClienteSchema(Schema):
    nombre = fields.Str(required=True)
    correo = fields.Email(required=True)
    telefono = fields.Str(required=False, allow_none=True)

    @validates("nombre")
    def validate_nombre(self, value, **kwargs):
        if not value or len(value.strip()) < 2:
            raise ValidationError("El nombre debe tener al menos 2 caracteres")
        if len(value) > 100:
            raise ValidationError("El nombre no puede exceder 100 caracteres")

    @validates("telefono")
    def validate_telefono(self, value, **kwargs):
        if value and value.strip():
            # Permitir solo números, espacios, guiones y paréntesis
            if not re.match(r"^[\d\s\-\(\)]+$", value):
                raise ValidationError(
                    "El teléfono solo puede contener números, espacios, guiones y paréntesis"
                )
            if len(value) > 20:
                raise ValidationError("El teléfono no puede exceder 20 caracteres")


class ClienteUpdateSchema(Schema):
    nombre = fields.Str(required=False)
    correo = fields.Email(required=False)
    telefono = fields.Str(required=False, allow_none=True)
    activo = fields.Bool(required=False)

    @validates("nombre")
    def validate_nombre(self, value, **kwargs):
        if value and len(value.strip()) < 2:
            raise ValidationError("El nombre debe tener al menos 2 caracteres")
        if value and len(value) > 100:
            raise ValidationError("El nombre no puede exceder 100 caracteres")

    @validates("telefono")
    def validate_telefono(self, value, **kwargs):
        if value and value.strip():
            if not re.match(r"^[\d\s\-\(\)]+$", value):
                raise ValidationError(
                    "El teléfono solo puede contener números, espacios, guiones y paréntesis"
                )
            if len(value) > 20:
                raise ValidationError("El teléfono no puede exceder 20 caracteres")


class PuntosSchema(Schema):
    puntos = fields.Int(required=True)

    @validates("puntos")
    def validate_puntos(self, value, **kwargs):
        if value <= 0:
            raise ValidationError("Los puntos deben ser mayor a 0")
        if value > 10000:
            raise ValidationError("Los puntos no pueden exceder 10000")
