from marshmallow import Schema, fields, validates, ValidationError


class EmpleadoCodigoSchema(Schema):
    codigo = fields.Str(required=True)

    @validates("codigo")
    def validate_codigo_field(self, value, **kwargs):
        if not value.isdigit() or len(value) != 4:
            raise ValidationError("El código debe tener 4 dígitos numéricos")


class EmpleadoSchema(Schema):
    nombre = fields.Str(required=True)
    rol = fields.Str(required=True)
    codigo = fields.Str(required=True)

    @validates("nombre")
    def validate_nombre(self, value, **kwargs):
        if not value or len(value.strip()) < 3:
            raise ValidationError("El nombre debe tener al menos 3 caracteres")

    @validates("rol")
    def validate_rol(self, value, **kwargs):
        valid_roles = ["administrador", "gerente", "cajero", "cocinero"]
        if value not in valid_roles:
            raise ValidationError(
                f"Rol inválido. Debe ser: {', '.join(valid_roles)}"
            )

    @validates("codigo")
    def validate_codigo(self, value, **kwargs):
        if not value.isdigit() or len(value) != 4:
            raise ValidationError("El código debe tener exactamente 4 dígitos numéricos")

