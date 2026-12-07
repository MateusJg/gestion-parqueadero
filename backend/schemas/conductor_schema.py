from config.db import ma
from models.conductor import Conductor
from marshmallow import fields, validate, validates, ValidationError
from marshmallow_sqlalchemy import SQLAlchemyAutoSchema

class ConductorSchema(SQLAlchemyAutoSchema):
    class Meta:
        model = Conductor
        load_instance = True
        exclude = ("vehiculos",)

    documento = fields.Str(required=True, validate=validate.Length(min=5, max=20))
    nombre    = fields.Str(required=True, validate=validate.Length(min=2, max=100))
    telefono  = fields.Str(required=True, validate=validate.Length(min=7, max=20))
    correo    = fields.Email(required=True)

conductor_schema  = ConductorSchema()
conductores_schema = ConductorSchema(many=True)
