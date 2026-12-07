from models.operario import Operario
from schemas.operario_schema import operario_schema, operarios_schema
from config.db import db
from utils.security import hash_password, verify_password
from marshmallow import ValidationError

def get_all():
    return operarios_schema.dump(Operario.query.all())

def get_by_id(operario_id):
    o = Operario.query.get(operario_id)
    if not o:
        raise ValueError("Operario no encontrado")
    return operario_schema.dump(o)

def create(data):
    try:
        # Validar con schema (incluye campo password)
        validated = operario_schema.load(data, session=db.session)
    except ValidationError as e:
        raise ValueError(e.messages)

    if Operario.query.filter_by(documento=validated.documento).first():
        raise ValueError("Ya existe un operario con ese documento")

    validated.password_hash = hash_password(data["password"])
    db.session.add(validated)
    db.session.commit()
    return operario_schema.dump(validated)

def login(documento, password):
    operario = Operario.query.filter_by(documento=documento, operario_activo=True).first()
    if not operario or not verify_password(password, operario.password_hash):
        raise ValueError("Credenciales inválidas")
    return operario_schema.dump(operario)

def update(operario_id, data):
    operario = Operario.query.get(operario_id)
    if not operario:
        raise ValueError("Operario no encontrado")
    try:
        operario = operario_schema.load(data, instance=operario, partial=True, session=db.session)
    except ValidationError as e:
        raise ValueError(e.messages)
    if "password" in data:
        operario.password_hash = hash_password(data["password"])
    db.session.commit()
    return operario_schema.dump(operario)
