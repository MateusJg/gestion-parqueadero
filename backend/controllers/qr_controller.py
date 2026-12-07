from flask import request
from services import qr_service
from utils.response import success, error

def generar_conductor():
    """Genera un QR por cada vehículo del conductor y los persiste en asignacion_qr."""
    body = request.get_json()
    if not body or not body.get("conductor_id"):
        return error("conductor_id es requerido")
    try:
        resultado = qr_service.generar_qrs_conductor(body["conductor_id"])
        return success(resultado, status=200)
    except ValueError as e:
        return error(str(e), 404)
    except Exception as e:
        return error(str(e))

def enviar_email():
    """Genera QRs por vehículo y los envía al correo del conductor."""
    body = request.get_json()
    if not body or not body.get("conductor_id"):
        return error("conductor_id es requerido")
    try:
        resultado = qr_service.enviar_qrs_por_email(body["conductor_id"])
        return success(resultado, message=f"QR enviado correctamente — {resultado['qrs_enviados']} vehículo(s)")
    except ValueError as e:
        return error(str(e), 400)
    except Exception as e:
        return error(f"Error al enviar correo: {str(e)}", 500)

def validar():
    """Valida un código QR escaneado por el operario."""
    body = request.get_json()
    if not body or not body.get("codigo_qr"):
        return error("codigo_qr es requerido")
    try:
        datos = qr_service.validar_qr(body["codigo_qr"])
        return success(datos)
    except ValueError as e:
        return error(str(e), 400)

def listar_por_vehiculo(vehiculo_id):
    """Lista todos los QRs de un vehículo."""
    return success(qr_service.listar_qrs_vehiculo(vehiculo_id))

def desactivar(qr_id):
    """Desactiva un QR específico."""
    try:
        qr_service.desactivar_qr(qr_id)
        return success(message="QR desactivado")
    except ValueError as e:
        return error(str(e), 404)
