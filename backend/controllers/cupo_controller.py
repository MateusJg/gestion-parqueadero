from flask import request
from services import cupo_service
from utils.response import success, error

def get_cupos():
    try:
        return success(cupo_service.get_cupos())
    except ValueError as e:
        return error(str(e), 404)

def actualizar_cupos():
    body = request.get_json()
    try:
        return success(cupo_service.actualizar_cupos(body), "Cupos actualizados")
    except ValueError as e:
        return error(str(e))
