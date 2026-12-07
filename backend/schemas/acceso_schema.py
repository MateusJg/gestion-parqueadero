from config.db import ma
from models.acceso import Acceso
from models.vehiculo import Vehiculo
from models.conductor import Conductor
from marshmallow import fields
from marshmallow_sqlalchemy import SQLAlchemyAutoSchema

class VehiculoNestedSchema(ma.Schema):
    vehiculo_id = fields.Int()
    tipo        = fields.Str()
    marca       = fields.Str()
    color       = fields.Str()
    placa       = fields.Str(allow_none=True)
    conductor   = fields.Method("get_conductor")

    def get_conductor(self, vehiculo):
        c = Conductor.query.get(vehiculo.conductor_id)
        return {"nombre": c.nombre, "documento": c.documento} if c else {}

class AccesoSchema(SQLAlchemyAutoSchema):
    class Meta:
        model = Acceso
        load_instance = True
        include_fk = True

    fecha_entrada = fields.DateTime(dump_only=True)
    fecha_salida  = fields.DateTime(allow_none=True, dump_only=True)

    # Datos enriquecidos del vehículo (para el historial)
    vehiculo_info = fields.Method("get_vehiculo_info", dump_only=True)

    def get_vehiculo_info(self, acceso):
        v = Vehiculo.query.get(acceso.vehiculo_id)
        if not v:
            return None
        c = Conductor.query.get(v.conductor_id)
        return {
            "vehiculo_id": v.vehiculo_id,
            "tipo":        v.tipo,
            "marca":       v.marca,
            "color":       v.color,
            "placa":       v.placa,
            "conductor":   {"nombre": c.nombre, "documento": c.documento} if c else {},
        }

acceso_schema  = AccesoSchema()
accesos_schema = AccesoSchema(many=True)
