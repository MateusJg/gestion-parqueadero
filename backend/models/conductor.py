from config.db import db
from datetime import datetime

class Conductor(db.Model):
    __tablename__ = "conductor"

    conductor_id     = db.Column(db.Integer, primary_key=True, autoincrement=True)
    documento        = db.Column(db.String(20), nullable=False, unique=True)
    nombre           = db.Column(db.String(100), nullable=False)
    telefono         = db.Column(db.String(20), nullable=False)
    correo           = db.Column(db.String(100), nullable=False, unique=True)
    fecha_registro   = db.Column(db.DateTime, nullable=False, default=datetime.now)
    conductor_activo = db.Column(db.Boolean, nullable=False, default=True)

    vehiculos = db.relationship("Vehiculo", backref="conductor", lazy=True)
