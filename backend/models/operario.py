from config.db import db

class Operario(db.Model):
    __tablename__ = "operario"

    operario_id     = db.Column(db.Integer, primary_key=True, autoincrement=True)
    nombre          = db.Column(db.String(100), nullable=False)
    documento       = db.Column(db.String(20), nullable=False, unique=True)
    password_hash   = db.Column(db.String(255), nullable=False)
    telefono        = db.Column(db.String(15), nullable=False)
    rol             = db.Column(db.Enum("administrador", "operario"), nullable=False, default="operario")
    operario_activo = db.Column(db.Boolean, nullable=False, default=True)

    accesos = db.relationship("Acceso", backref="operario", lazy=True)
