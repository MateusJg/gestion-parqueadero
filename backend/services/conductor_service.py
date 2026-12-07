from models.conductor import Conductor
from models.vehiculo import Vehiculo
from schemas.conductor_schema import conductor_schema, conductores_schema
from config.db import db
from marshmallow import ValidationError

def get_all():
    return conductores_schema.dump(
        Conductor.query.order_by(Conductor.fecha_registro.desc()).all()
    )

def get_by_id(conductor_id):
    conductor = Conductor.query.get(conductor_id)
    if not conductor:
        raise ValueError("Conductor no encontrado")
    return conductor_schema.dump(conductor)

def get_by_documento(documento):
    """Busca conductor por documento e incluye sus vehículos."""
    conductor = Conductor.query.filter_by(
        documento=documento.strip(), conductor_activo=True
    ).first()
    if not conductor:
        raise ValueError("No se encontró un conductor activo con ese documento")

    vehiculos = Vehiculo.query.filter_by(conductor_id=conductor.conductor_id).all()
    return {
        **conductor_schema.dump(conductor),
        "vehiculos": [
            {
                "vehiculo_id": v.vehiculo_id,
                "tipo":        v.tipo,
                "marca":       v.marca,
                "color":       v.color,
                "placa":       v.placa or "—",
            }
            for v in vehiculos
        ],
    }

def create(data):
    try:
        conductor = conductor_schema.load(data, session=db.session)
    except ValidationError as e:
        raise ValueError(e.messages)

    if Conductor.query.filter_by(documento=conductor.documento).first():
        raise ValueError("Ya existe un conductor con ese documento")
    if Conductor.query.filter_by(correo=conductor.correo).first():
        raise ValueError("Ya existe un conductor con ese correo")

    db.session.add(conductor)
    db.session.commit()
    return conductor_schema.dump(conductor)

def update(conductor_id, data):
    conductor = Conductor.query.get(conductor_id)
    if not conductor:
        raise ValueError("Conductor no encontrado")
    if "documento" in data and data["documento"] != conductor.documento:
        if Conductor.query.filter_by(documento=data["documento"]).first():
            raise ValueError("Ya existe un conductor con ese documento")
    if "correo" in data and data["correo"] != conductor.correo:
        if Conductor.query.filter_by(correo=data["correo"]).first():
            raise ValueError("Ya existe un conductor con ese correo")
    try:
        conductor = conductor_schema.load(data, instance=conductor, partial=True, session=db.session)
    except ValidationError as e:
        raise ValueError(e.messages)
    db.session.commit()
    return conductor_schema.dump(conductor)

def delete(conductor_id):
    conductor = Conductor.query.get(conductor_id)
    if not conductor:
        raise ValueError("Conductor no encontrado")
    Vehiculo.query.filter_by(conductor_id=conductor_id).delete()
    db.session.delete(conductor)
    db.session.commit()
