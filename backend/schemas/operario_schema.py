from config.db import ma
from models.operario import Operario
from marshmallow import fields, validate, pre_load
from marshmallow_sqlalchemy import SQLAlchemyAutoSchema

class OperarioSchema(SQLAlchemyAutoSchema):
    class Meta:
        model = Operario
        load_instance = True
        exclude = ("password_hash", "accesos")

    nombre    = fields.Str(required=True, validate=validate.Length(min=2, max=100))
    documento = fields.Str(required=True, validate=validate.Length(min=5, max=20))
    telefono  = fields.Str(required=True, validate=validate.Length(min=7, max=15))
    rol       = fields.Str(validate=validate.OneOf(["administrador", "operario"]))
    # password solo en entrada, nunca en salida
    password  = fields.Str(required=True, load_only=True, validate=validate.Length(min=6))

class OperarioLoginSchema(ma.Schema):
    documento = fields.Str(required=True)
    password  = fields.Str(required=True)

operario_schema       = OperarioSchema()
operarios_schema      = OperarioSchema(many=True)
operario_login_schema = OperarioLoginSchema()
