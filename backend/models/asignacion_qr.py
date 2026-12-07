from config.db import db
from datetime import datetime

class AsignacionQR(db.Model):
    __tablename__ = "asignacion_qr"

    qr_id            = db.Column(db.Integer, primary_key=True, autoincrement=True)
    codigo_qr        = db.Column(db.String(248), nullable=False, unique=True)
    vehiculo_id      = db.Column(db.Integer, db.ForeignKey("vehiculo.vehiculo_id",
                                  ondelete="RESTRICT", onupdate="CASCADE"), nullable=False)
    fecha_asignacion = db.Column(db.DateTime, nullable=False, default=datetime.now)
    fecha_expiracion = db.Column(db.DateTime, nullable=True)
    activo           = db.Column(db.Boolean, nullable=False, default=True)

    def to_dict(self):
        return {
            "qr_id":            self.qr_id,
            "codigo_qr":        self.codigo_qr,
            "vehiculo_id":      self.vehiculo_id,
            "fecha_asignacion": self.fecha_asignacion.isoformat(),
            "fecha_expiracion": self.fecha_expiracion.isoformat() if self.fecha_expiracion else None,
            "activo":           self.activo,
        }
