from config.db import ma
from models.asignacion_qr import AsignacionQR
from marshmallow import fields
from marshmallow_sqlalchemy import SQLAlchemyAutoSchema

class AsignacionQRSchema(SQLAlchemyAutoSchema):
    class Meta:
        model = AsignacionQR
        load_instance = True
        include_fk = True

    fecha_asignacion = fields.DateTime(dump_only=True)
    fecha_expiracion = fields.DateTime(allow_none=True)
    activo           = fields.Boolean()

qr_schema  = AsignacionQRSchema()
qrs_schema = AsignacionQRSchema(many=True)
