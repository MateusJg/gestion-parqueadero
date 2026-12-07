from config.db import db

TIPOS_CUPO = {
    "carro":               "cupo_carro",
    "moto":                "cupo_moto",
    "bicicleta_electrica": "cupo_bicicleta_electrica",
    "patineta":            "cupo_patineta",
    "bicicleta":           "cupo_bicicleta",
}

class Cupo(db.Model):
    __tablename__ = "cupo"

    cupo_id                  = db.Column(db.Integer, primary_key=True, default=1)
    cupo_carro               = db.Column(db.Integer, nullable=False, default=20)
    cupo_moto                = db.Column(db.Integer, nullable=False, default=100)
    cupo_bicicleta_electrica = db.Column(db.Integer, nullable=False, default=50)
    cupo_patineta            = db.Column(db.Integer, nullable=False, default=30)
    cupo_bicicleta           = db.Column(db.Integer, nullable=False, default=100)

    @classmethod
    def get(cls):
        """Retorna el único registro de cupos."""
        return cls.query.get(1)

    def disponible(self, tipo):
        """Retorna el cupo disponible para un tipo de vehículo."""
        campo = TIPOS_CUPO.get(tipo)
        return getattr(self, campo, 0) if campo else 0

    def decrementar(self, tipo):
        campo = TIPOS_CUPO.get(tipo)
        if campo:
            valor = getattr(self, campo)
            if valor <= 0:
                raise ValueError(f"No hay cupos disponibles para {tipo}")
            setattr(self, campo, valor - 1)

    def incrementar(self, tipo):
        campo = TIPOS_CUPO.get(tipo)
        if campo:
            setattr(self, campo, getattr(self, campo) + 1)
