from flask import request
from services import conductor_service
from utils.response import success, error

def get_all():
    return success(conductor_service.get_all())

def get_one(conductor_id):
    try:
        return success(conductor_service.get_by_id(conductor_id))
    except ValueError as e:
        return error(str(e), 404)

def get_by_documento():
    documento = request.args.get("documento", "").strip()
    if not documento:
        return error("Parámetro 'documento' requerido")
    try:
        return success(conductor_service.get_by_documento(documento))
    except ValueError as e:
        return error(str(e), 404)

def create():
    body = request.get_json()
    try:
        return success(conductor_service.create(body), "Conductor creado", 201)
    except ValueError as e:
        return error(str(e), errors=e.args[0] if isinstance(e.args[0], dict) else None)

def update(conductor_id):
    body = request.get_json()
    try:
        return success(conductor_service.update(conductor_id, body))
    except ValueError as e:
        return error(str(e))

def delete(conductor_id):
    try:
        conductor_service.delete(conductor_id)
        return success(message="Conductor eliminado")
    except ValueError as e:
        return error(str(e), 404)
