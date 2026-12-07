from flask import Blueprint
from controllers import conductor_controller

conductor_bp = Blueprint("conductor", __name__)

# IMPORTANTE: /buscar debe ir ANTES de /<int:conductor_id>
# Se usa add_url_rule para mayor control sobre la ruta
conductor_bp.add_url_rule("",                    view_func=conductor_controller.get_all,           methods=["GET"])
conductor_bp.add_url_rule("/buscar",             view_func=conductor_controller.get_by_documento,  methods=["GET"])
conductor_bp.add_url_rule("/<int:conductor_id>", view_func=conductor_controller.get_one,           methods=["GET"])
conductor_bp.add_url_rule("",                    view_func=conductor_controller.create,            methods=["POST"])
conductor_bp.add_url_rule("/<int:conductor_id>", view_func=conductor_controller.update,            methods=["PUT"])
conductor_bp.add_url_rule("/<int:conductor_id>", view_func=conductor_controller.delete,            methods=["DELETE"])
