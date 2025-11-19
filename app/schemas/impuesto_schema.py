from marshmallow import Schema, fields, validate, validates, ValidationError


class ImpuestoSchema(Schema):
    """Schema de validación para impuestos"""
    
    id = fields.Int(dump_only=True)
    nombre = fields.Str(
        required=True, 
        validate=validate.Length(min=1, max=100),
        error_messages={"required": "El nombre es requerido"}
    )
    porcentaje = fields.Float(
        required=True,
        validate=validate.Range(min=0, max=100),
        error_messages={
            "required": "El porcentaje es requerido",
            "invalid": "El porcentaje debe estar entre 0 y 100"
        }
    )
    aplicacion = fields.Str(
        required=True,
        validate=validate.OneOf(['global', 'producto', 'categoria']),
        error_messages={
            "required": "El tipo de aplicación es requerido",
            "invalid": "La aplicación debe ser: global, producto o categoria"
        }
    )
    producto_id = fields.Int(allow_none=True)
    categoria = fields.Str(allow_none=True, validate=validate.Length(max=100))
    activo = fields.Bool(load_default=True)

    @validates('porcentaje')
    def validate_porcentaje(self, value, **kwargs):
        """Valida que el porcentaje esté en rango válido"""
        if value < 0 or value > 100:
            raise ValidationError("El porcentaje debe estar entre 0 y 100")

    class Meta:
        ordered = True
