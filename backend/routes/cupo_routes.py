from flask import Blueprint
from controllers import cupo_controller

cupo_bp = Blueprint("cupo", __name__)

cupo_bp.get("/")(cupo_controller.get_cupos)
cupo_bp.put("/")(cupo_controller.actualizar_cupos)
