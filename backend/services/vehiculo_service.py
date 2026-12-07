from models.vehiculo import Vehiculo, TIPOS_VALIDOS
from models.conductor import Conductor
from schemas.vehiculo_schema import vehiculo_schema, vehiculos_schema
from config.db import db
from marshmallow import ValidationError

LIMITE_VEHICULOS_POR_CONDUCTOR = 3

def get_all():
    return vehiculos_schema.dump(Vehiculo.query.all())

def get_by_id(vehiculo_id):
    v = Vehiculo.query.get(vehiculo_id)
    if not v:
        raise ValueError("Vehículo no encontrado")
    return vehiculo_schema.dump(v)

def create(data):
    try:
        vehiculo = vehiculo_schema.load(data, session=db.session)
    except ValidationError as e:
        raise ValueError(e.messages)

    if not Conductor.query.get(vehiculo.conductor_id):
        raise ValueError(f"No existe un conductor con ID {vehiculo.conductor_id}")

    if vehiculo.tipo in ["carro", "moto"] and not vehiculo.placa:
        raise ValueError("Carros y motos deben tener placa")
    if vehiculo.placa and Vehiculo.query.filter_by(placa=vehiculo.placa).first():
        raise ValueError("Ya existe un vehículo con esa placa")

    total = Vehiculo.query.filter_by(conductor_id=vehiculo.conductor_id).count()
    if total >= LIMITE_VEHICULOS_POR_CONDUCTOR:
        raise ValueError(
            f"El conductor ya tiene {total} vehículo(s) registrado(s). "
            f"El límite máximo es {LIMITE_VEHICULOS_POR_CONDUCTOR}."
        )

    db.session.add(vehiculo)
    db.session.commit()
    return vehiculo_schema.dump(vehiculo)

def update(vehiculo_id, data):
    vehiculo = Vehiculo.query.get(vehiculo_id)
    if not vehiculo:
        raise ValueError("Vehículo no encontrado")
    if "placa" in data and data["placa"] != vehiculo.placa:
        if Vehiculo.query.filter_by(placa=data["placa"]).first():
            raise ValueError("Ya existe un vehículo con esa placa")
    try:
        vehiculo = vehiculo_schema.load(data, instance=vehiculo, partial=True, session=db.session)
    except ValidationError as e:
        raise ValueError(e.messages)
    db.session.commit()
    return vehiculo_schema.dump(vehiculo)

def delete(vehiculo_id):
    vehiculo = Vehiculo.query.get(vehiculo_id)
    if not vehiculo:
        raise ValueError("Vehículo no encontrado")
    db.session.delete(vehiculo)
    db.session.commit()
