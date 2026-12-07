from config.db import ma
from models.cupo import Cupo
from marshmallow import fields
from marshmallow_sqlalchemy import SQLAlchemyAutoSchema

class CupoSchema(SQLAlchemyAutoSchema):
    class Meta:
        model = Cupo
        load_instance = True

    cupo_carro               = fields.Int()
    cupo_moto                = fields.Int()
    cupo_bicicleta_electrica = fields.Int()
    cupo_patineta            = fields.Int()
    cupo_bicicleta           = fields.Int()

cupo_schema = CupoSchema()
