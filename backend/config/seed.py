import os

from config.db import db
from models.cupo import Cupo
from models.operario import Operario
from utils.security import hash_password


def seed_initial_data():
    """Prepara un cupo y, si se configuró, el administrador inicial."""
    if Operario.query.first() is None:
        fields = {
            key: os.getenv(f"INITIAL_ADMIN_{key}", "").strip()
            for key in ("NAME", "DOCUMENT", "PHONE")
        }
        password = os.getenv("INITIAL_ADMIN_PASSWORD", "")
        if any(fields.values()) or password:
            if not all(fields.values()) or not password:
                raise ValueError("Completa las cuatro variables INITIAL_ADMIN_*.")
            db.session.add(Operario(
                nombre=fields["NAME"],
                documento=fields["DOCUMENT"],
                telefono=fields["PHONE"],
                password_hash=hash_password(password),
                rol="administrador",
            ))
    if db.session.get(Cupo, 1) is None:
        db.session.add(Cupo(cupo_id=1))
    db.session.commit()
