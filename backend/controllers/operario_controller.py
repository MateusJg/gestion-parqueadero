from flask import request
from services import operario_service
from utils.response import success, error

def get_all():
    return success(operario_service.get_all())

def get_one(operario_id):
    try:
        return success(operario_service.get_by_id(operario_id))
    except ValueError as e:
        return error(str(e), 404)

def create():
    body = request.get_json()
    try:
        return success(operario_service.create(body), "Operario creado", 201)
    except ValueError as e:
        return error(str(e), errors=e.args[0] if isinstance(e.args[0], dict) else None)

def login():
    body = request.get_json()
    if not body or not body.get("documento") or not body.get("password"):
        return error("documento y password son requeridos")
    try:
        return success(operario_service.login(body["documento"], body["password"]))
    except ValueError as e:
        return error(str(e), 401)

def update(operario_id):
    body = request.get_json()
    try:
        return success(operario_service.update(operario_id, body))
    except ValueError as e:
        return error(str(e))
