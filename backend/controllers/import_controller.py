from flask import request
from services import import_service
from utils.response import success, error


def previsualizar():
    try:
        resultado = import_service.previsualizar_excel()
        return success(resultado, "Vista previa generada")
    except ValueError as e:
        return error(str(e))


def sincronizar():
    body = request.get_json(silent=True) or {}
    filas_editadas = body.get("filas")  # opcional: filas ya revisadas/corregidas en la vista previa
    try:
        resumen = import_service.sincronizar_excel(filas_editadas=filas_editadas)
        return success(resumen, "Sincronización completada")
    except ValueError as e:
        return error(str(e))


def refrescar_desde_google():
    from services import gsheets_sync_service
    resultado = gsheets_sync_service.actualizar_excel_desde_google_sheets()
    if resultado["ok"]:
        return success(resultado, resultado["mensaje"])
    return error(resultado["mensaje"])
