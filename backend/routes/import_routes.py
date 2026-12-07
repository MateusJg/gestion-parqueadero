from flask import Blueprint
from controllers import import_controller

import_bp = Blueprint("import", __name__)

import_bp.get("/previsualizar")(import_controller.previsualizar)
import_bp.post("/sincronizar")(import_controller.sincronizar)
import_bp.post("/refrescar-google")(import_controller.refrescar_desde_google)
