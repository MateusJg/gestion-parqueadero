from flask import Blueprint
from controllers import qr_controller

qr_bp = Blueprint("qr", __name__)

# Generación y envío por conductor
qr_bp.post("/conductor/generar")(qr_controller.generar_conductor)
qr_bp.post("/conductor/enviar-email")(qr_controller.enviar_email)

# Validación al escanear
qr_bp.post("/validar")(qr_controller.validar)

# Gestión por vehículo
qr_bp.get("/vehiculo/<int:vehiculo_id>")(qr_controller.listar_por_vehiculo)
qr_bp.delete("/<int:qr_id>")(qr_controller.desactivar)
