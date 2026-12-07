from config.db import db
from datetime import datetime

class Acceso(db.Model):
    __tablename__ = "acceso"

    acceso_id     = db.Column(db.Integer, primary_key=True, autoincrement=True)
    vehiculo_id   = db.Column(db.Integer, db.ForeignKey("vehiculo.vehiculo_id"), nullable=False)
    operario_id   = db.Column(db.Integer, db.ForeignKey("operario.operario_id"), nullable=False)
    fecha_entrada = db.Column(db.DateTime, nullable=False, server_default=db.func.current_timestamp())
    fecha_salida  = db.Column(db.DateTime, nullable=True)
    estado        = db.Column(db.Enum("adentro", "afuera"), nullable=False, default="adentro")
