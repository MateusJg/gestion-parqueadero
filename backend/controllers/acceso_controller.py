from flask import request
from services import acceso_service
from utils.response import success, error

def entrada():
    body = request.get_json()
    if not body or not body.get("vehiculo_id") or not body.get("operario_id"):
        return error("vehiculo_id y operario_id son requeridos")
    try:
        return success(acceso_service.registrar_entrada(body["vehiculo_id"], body["operario_id"]), status=201)
    except ValueError as e:
        return error(str(e))

def salida():
    body = request.get_json()
    if not body or not body.get("vehiculo_id"):
        return error("vehiculo_id es requerido")
    try:
        return success(acceso_service.registrar_salida(body["vehiculo_id"]))
    except ValueError as e:
        return error(str(e))

def entrada_qr():
    body = request.get_json()
    if not body or not body.get("codigo_qr") or not body.get("operario_id"):
        return error("codigo_qr y operario_id son requeridos")
    try:
        return success(acceso_service.entrada_por_qr(body["codigo_qr"], body["operario_id"]), status=201)
    except ValueError as e:
        return error(str(e))

def historial():
    vehiculo_id = request.args.get("vehiculo_id", type=int)
    return success(acceso_service.get_historial(vehiculo_id))
