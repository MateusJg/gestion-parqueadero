from flask import request
from services import vehiculo_service
from utils.response import success, error

def get_all():
    return success(vehiculo_service.get_all())

def get_one(vehiculo_id):
    try:
        return success(vehiculo_service.get_by_id(vehiculo_id))
    except ValueError as e:
        return error(str(e), 404)

def create():
    body = request.get_json()
    try:
        return success(vehiculo_service.create(body), "Vehículo creado", 201)
    except ValueError as e:
        return error(str(e), errors=e.args[0] if isinstance(e.args[0], dict) else None)

def update(vehiculo_id):
    body = request.get_json()
    try:
        return success(vehiculo_service.update(vehiculo_id, body))
    except ValueError as e:
        return error(str(e))

def delete(vehiculo_id):
    try:
        vehiculo_service.delete(vehiculo_id)
        return success(message="Vehículo eliminado")
    except ValueError as e:
        return error(str(e), 404)
