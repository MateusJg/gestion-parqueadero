from models.cupo import Cupo
from schemas.cupo_schema import cupo_schema
from config.db import db

def get_cupos():
    """Retorna el estado actual de todos los cupos."""
    cupo = Cupo.get()
    if not cupo:
        raise ValueError("Registro de cupos no encontrado")
    return cupo_schema.dump(cupo)

def actualizar_cupos(data):
    """Permite al administrador actualizar los cupos máximos."""
    cupo = Cupo.get()
    if not cupo:
        raise ValueError("Registro de cupos no encontrado")

    campos_validos = [
        "cupo_carro", "cupo_moto", "cupo_bicicleta_electrica",
        "cupo_patineta", "cupo_bicicleta"
    ]
    for campo in campos_validos:
        if campo in data:
            valor = int(data[campo])
            if valor < 0:
                raise ValueError(f"{campo} no puede ser negativo")
            setattr(cupo, campo, valor)

    db.session.commit()
    return cupo_schema.dump(cupo)

def decrementar(tipo, session=None):
    """Descuenta un cupo al registrar entrada. Lanza error si no hay cupos."""
    s = session or db.session
    cupo = Cupo.get()
    if not cupo:
        raise ValueError("Registro de cupos no encontrado")
    cupo.decrementar(tipo)  # lanza ValueError si cupo == 0

def incrementar(tipo, session=None):
    """Suma un cupo al registrar salida."""
    cupo = Cupo.get()
    if cupo:
        cupo.incrementar(tipo)
