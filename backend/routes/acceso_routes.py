from flask import Blueprint
from controllers import acceso_controller

acceso_bp = Blueprint("acceso", __name__)

acceso_bp.post("/entrada")(acceso_controller.entrada)
acceso_bp.post("/salida")(acceso_controller.salida)
acceso_bp.post("/entrada-qr")(acceso_controller.entrada_qr)
acceso_bp.get("/historial")(acceso_controller.historial)
