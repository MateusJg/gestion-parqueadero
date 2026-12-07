from config.db import db

TIPOS_VALIDOS = ["carro", "moto", "bicicleta", "bicicleta_electrica", "patineta"]

class Vehiculo(db.Model):
    __tablename__ = "vehiculo"

    vehiculo_id  = db.Column(db.Integer, primary_key=True, autoincrement=True)
    tipo         = db.Column(db.Enum(*TIPOS_VALIDOS), nullable=False)
    marca        = db.Column(db.String(50), nullable=False)
    color        = db.Column(db.String(30), nullable=False)
    placa        = db.Column(db.String(20), unique=True, nullable=True)
    conductor_id = db.Column(db.Integer, db.ForeignKey("conductor.conductor_id"), nullable=False)

    asignaciones = db.relationship("AsignacionQR", backref="vehiculo", lazy=True)
    accesos      = db.relationship("Acceso", backref="vehiculo", lazy=True)
