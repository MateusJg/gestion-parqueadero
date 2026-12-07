from config.db import ma
from models.vehiculo import Vehiculo, TIPOS_VALIDOS
from marshmallow import fields, validate
from marshmallow_sqlalchemy import SQLAlchemyAutoSchema

class VehiculoSchema(SQLAlchemyAutoSchema):
    class Meta:
        model = Vehiculo
        load_instance = True
        include_fk = True  # le dice a Marshmallow que incluya las llaves foráneas
        exclude = ("asignaciones", "accesos")

    tipo  = fields.Str(required=True, validate=validate.OneOf(TIPOS_VALIDOS))
    marca = fields.Str(required=True, validate=validate.Length(min=1, max=50))
    color = fields.Str(required=True, validate=validate.Length(min=1, max=30))
    placa = fields.Str(allow_none=True, validate=validate.Length(max=20))

vehiculo_schema  = VehiculoSchema()
vehiculos_schema = VehiculoSchema(many=True)
