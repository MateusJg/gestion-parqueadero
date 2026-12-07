from flask import Blueprint
from controllers import vehiculo_controller

vehiculo_bp = Blueprint("vehiculo", __name__)

vehiculo_bp.get("")(vehiculo_controller.get_all)
vehiculo_bp.get("/<int:vehiculo_id>")(vehiculo_controller.get_one)
vehiculo_bp.post("")(vehiculo_controller.create)
vehiculo_bp.put("/<int:vehiculo_id>")(vehiculo_controller.update)
vehiculo_bp.delete("/<int:vehiculo_id>")(vehiculo_controller.delete)
