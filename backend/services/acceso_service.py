from models.acceso import Acceso
from models.vehiculo import Vehiculo
from schemas.acceso_schema import acceso_schema, accesos_schema
from services import cupo_service
from services.qr_service import validar_qr
from config.db import db
from datetime import datetime

def registrar_entrada(vehiculo_id, operario_id):
    activo = Acceso.query.filter_by(vehiculo_id=vehiculo_id, estado="adentro").first()
    if activo:
        raise ValueError("El vehículo ya se encuentra dentro del parqueadero")

    vehiculo = Vehiculo.query.get(vehiculo_id)
    if not vehiculo:
        raise ValueError("Vehículo no encontrado")

    cupo_service.decrementar(vehiculo.tipo)

    acceso = Acceso(vehiculo_id=vehiculo_id, operario_id=operario_id, estado="adentro")
    db.session.add(acceso)
    db.session.commit()
    return acceso_schema.dump(acceso)

def registrar_salida(vehiculo_id):
    acceso = Acceso.query.filter_by(vehiculo_id=vehiculo_id, estado="adentro").first()
    if not acceso:
        raise ValueError("No hay un acceso activo para este vehículo")

    vehiculo = Vehiculo.query.get(vehiculo_id)
    if vehiculo:
        cupo_service.incrementar(vehiculo.tipo)

    acceso.fecha_salida = datetime.now()
    acceso.estado       = "afuera"
    db.session.commit()
    return acceso_schema.dump(acceso)

def entrada_por_qr(codigo_qr: str, operario_id: int):
    """Valida el QR contra la tabla asignacion_qr y registra entrada."""
    datos = validar_qr(codigo_qr)
    return registrar_entrada(datos["vehiculo_id"], operario_id)

def salida_por_qr(codigo_qr: str, operario_id: int):
    """Valida el QR contra la tabla asignacion_qr y registra salida."""
    datos = validar_qr(codigo_qr)
    return registrar_salida(datos["vehiculo_id"])

def get_historial(vehiculo_id=None):
    query = Acceso.query
    if vehiculo_id:
        query = query.filter_by(vehiculo_id=vehiculo_id)
    return accesos_schema.dump(query.order_by(Acceso.fecha_entrada.desc()).all())
