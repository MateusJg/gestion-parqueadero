from flask import Blueprint
from controllers import operario_controller

operario_bp = Blueprint("operario", __name__)

operario_bp.get("")(operario_controller.get_all)
operario_bp.get("/<int:operario_id>")(operario_controller.get_one)
operario_bp.post("")(operario_controller.create)
operario_bp.post("/login")(operario_controller.login)
operario_bp.put("/<int:operario_id>")(operario_controller.update)
