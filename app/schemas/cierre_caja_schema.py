from marshmallow import Schema, fields, validates, ValidationError


class CierreCajaSchema(Schema):
    monto_inicial = fields.Float(required=True)
    monto_final = fields.Float(required=True)
    ordenes = fields.List(fields.Dict(), required=True)

    @validates("monto_inicial")
    def validate_monto_inicial(self, value):
        if value < 0:
            raise ValidationError("El monto inicial debe ser mayor o igual a 0")

    @validates("monto_final")
    def validate_monto_final(self, value):
        if value < 0:
            raise ValidationError("El monto final debe ser mayor o igual a 0")
