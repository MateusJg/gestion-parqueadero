import io
import uuid
import json
import base64
import segno
from datetime import datetime
from email.mime.image import MIMEImage
from flask_mail import Message
from config.db import db, mail
from models.conductor import Conductor
from models.vehiculo import Vehiculo
from models.asignacion_qr import AsignacionQR

# ─────────────────────────────────────────────────────────────
# Helpers internos
# ─────────────────────────────────────────────────────────────

def _datos_conductor(conductor_id: int) -> dict:
    conductor = Conductor.query.get(conductor_id)
    if not conductor:
        raise ValueError("Conductor no encontrado")
    vehiculos = Vehiculo.query.filter_by(conductor_id=conductor_id).all()
    return {
        "conductor_id": conductor.conductor_id,
        "nombre":       conductor.nombre,
        "documento":    conductor.documento,
        "telefono":     conductor.telefono,
        "correo":       conductor.correo,
        "vehiculos": [
            {
                "id":    v.vehiculo_id,
                "tipo":  v.tipo,
                "marca": v.marca,
                "color": v.color,
                "placa": v.placa or "—",
            }
            for v in vehiculos
        ],
    }


def _generar_bytes_qr(codigo: str) -> bytes:
    """Genera PNG del QR para el código dado."""
    qr  = segno.make(codigo, error="L")
    buf = io.BytesIO()
    qr.save(buf, kind="png", scale=10, border=2)
    return buf.getvalue()


def _codigo_vehiculo(vehiculo_id: int, token: str) -> str:
    """Formato del contenido del QR: identificable y único."""
    return f"PARQUEADERO:VEHICULO:{vehiculo_id}:{token}"


def _desactivar_qrs_vehiculo(vehiculo_id: int):
    """Desactiva todos los QR activos de un vehículo antes de crear uno nuevo."""
    AsignacionQR.query.filter_by(
        vehiculo_id=vehiculo_id, activo=True
    ).update({"activo": False})


# ─────────────────────────────────────────────────────────────
# Funciones públicas
# ─────────────────────────────────────────────────────────────

def generar_qrs_conductor(conductor_id: int) -> dict:
    """
    Genera un QR por cada vehículo del conductor.
    Guarda cada QR en asignacion_qr (desactivando los anteriores del mismo vehículo).
    Retorna datos del conductor + lista de QRs con imagen base64.
    """
    datos = _datos_conductor(conductor_id)
    if not datos["vehiculos"]:
        raise ValueError("El conductor no tiene vehículos registrados")

    qrs_generados = []
    for v in datos["vehiculos"]:
        token = uuid.uuid4().hex[:16]
        codigo = _codigo_vehiculo(v["id"], token)

        # Desactivar QRs anteriores del mismo vehículo
        _desactivar_qrs_vehiculo(v["id"])

        # Guardar nuevo QR en BD
        asignacion = AsignacionQR(
            codigo_qr   = codigo,
            vehiculo_id = v["id"],
            activo      = True,
        )
        db.session.add(asignacion)
        db.session.flush()  # obtener qr_id sin commit aún

        # Generar imagen
        qr_bytes = _generar_bytes_qr(codigo)
        qrs_generados.append({
            "qr_id":            asignacion.qr_id,
            "vehiculo_id":      v["id"],
            "tipo":             v["tipo"],
            "marca":            v["marca"],
            "color":            v["color"],
            "placa":            v["placa"],
            "codigo_qr":        codigo,
            "fecha_asignacion": asignacion.fecha_asignacion.isoformat(),
            "qr_imagen_base64": base64.b64encode(qr_bytes).decode("utf-8"),
        })

    db.session.commit()

    return {
        "conductor": datos,
        "qrs":       qrs_generados,
    }


def validar_qr(codigo_qr: str) -> dict:
    """
    Valida un QR escaneado por el operario.
    Retorna datos del vehículo y conductor si el QR es válido y activo.
    """
    asignacion = AsignacionQR.query.filter_by(
        codigo_qr=codigo_qr, activo=True
    ).first()

    if not asignacion:
        raise ValueError("QR no válido o ya fue desactivado")

    if asignacion.fecha_expiracion and asignacion.fecha_expiracion < datetime.now():
        raise ValueError("El QR ha expirado")

    vehiculo  = Vehiculo.query.get(asignacion.vehiculo_id)
    conductor = Conductor.query.get(vehiculo.conductor_id)

    return {
        "qr_id":      asignacion.qr_id,
        "vehiculo_id": vehiculo.vehiculo_id,
        "tipo":        vehiculo.tipo,
        "marca":       vehiculo.marca,
        "color":       vehiculo.color,
        "placa":       vehiculo.placa or "—",
        "conductor": {
            "conductor_id": conductor.conductor_id,
            "nombre":       conductor.nombre,
            "documento":    conductor.documento,
        }
    }


def listar_qrs_vehiculo(vehiculo_id: int) -> list:
    """Lista todos los QR (activos e inactivos) de un vehículo."""
    qrs = AsignacionQR.query.filter_by(
        vehiculo_id=vehiculo_id
    ).order_by(AsignacionQR.fecha_asignacion.desc()).all()
    return [q.to_dict() for q in qrs]


def desactivar_qr(qr_id: int):
    """Desactiva manualmente un QR específico."""
    qr = AsignacionQR.query.get(qr_id)
    if not qr:
        raise ValueError("QR no encontrado")
    qr.activo = False
    db.session.commit()


def _html_email(datos: dict, qrs: list) -> str:
    """HTML del correo con un QR por vehículo."""

    def vehiculo_block(q):
        tipo_cap = q["tipo"].replace("_", " ").title()
        placa    = q["placa"] if q["placa"] != "—" else "Sin placa"
        return f"""
        <tr>
          <td style="padding:20px 24px 0">
            <table width="100%" cellpadding="0" cellspacing="0"
                   style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;font-size:13px">
              <tr style="background:#f8fafc">
                <td style="padding:10px 14px">
                  <span style="font-size:10px;font-weight:700;letter-spacing:.08em;
                               text-transform:uppercase;color:#94a3b8">Vehículo</span><br/>
                  <strong style="font-size:14px;color:#1e293b">{tipo_cap}</strong>
                  &nbsp;·&nbsp;<span style="color:#64748b">{q['marca']} · {q['color']}</span>
                  &nbsp;·&nbsp;<span style="font-family:monospace;color:#e8a325;font-weight:700">{placa}</span>
                </td>
                <td align="right" style="padding:10px 14px;width:120px">
                  <img src="cid:qr_{q['vehiculo_id']}"
                       width="110" height="110"
                       alt="QR vehículo {q['vehiculo_id']}"
                       style="display:block;border-radius:8px;border:2px solid #e2e8f0"/>
                </td>
              </tr>
            </table>
          </td>
        </tr>"""

    vehiculos_html = "".join(vehiculo_block(q) for q in qrs)

    return f"""<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"/></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,sans-serif;color:#1e293b">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:40px 20px">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0"
             style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.1)">

        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#e8a325,#b87d10);padding:28px 32px">
            <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:.12em;
                      text-transform:uppercase;color:rgba(0,0,0,.55)">Sistema Parqueadero</p>
            <h1 style="margin:6px 0 0;font-size:22px;font-weight:800;color:#0d1117">
              Códigos QR de Acceso
            </h1>
          </td>
        </tr>

        <!-- Datos conductor -->
        <tr>
          <td style="padding:24px 24px 0">
            <p style="margin:0 0 4px;font-size:10px;font-weight:700;letter-spacing:.1em;
                      text-transform:uppercase;color:#94a3b8">Conductor</p>
            <p style="margin:0 0 2px;font-size:18px;font-weight:700;color:#1e293b">{datos['nombre']}</p>
            <p style="margin:0;font-size:13px;color:#64748b">
              Doc: <strong style="color:#e8a325">{datos['documento']}</strong>
            </p>
          </td>
        </tr>

        <!-- Un bloque por vehículo -->
        {vehiculos_html}

        <!-- Nota -->
        <tr>
          <td style="padding:20px 24px">
            <div style="padding:14px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px">
              <p style="margin:0;font-size:12px;color:#64748b;line-height:1.6">
                Cada código QR corresponde a un vehículo registrado.
                Preséntelo al operario del parqueadero para registrar la entrada o salida del vehículo correspondiente.
              </p>
            </div>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="padding:16px 32px;border-top:1px solid #e2e8f0;background:#f8fafc">
            <p style="margin:0;font-size:11px;color:#94a3b8;text-align:center">
              Sistema de Control de Accesos · Parqueadero v1.0
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>"""


def enviar_qrs_por_email(conductor_id: int) -> dict:
    """
    Genera QRs de todos los vehículos del conductor y los envía por correo.
    Cada vehículo tiene su propio QR adjunto como imagen inline (CID).
    """
    resultado = generar_qrs_conductor(conductor_id)
    datos     = resultado["conductor"]
    qrs       = resultado["qrs"]

    if not datos["correo"]:
        raise ValueError("El conductor no tiene correo registrado")

    msg = Message(
        subject    = f"Códigos QR de acceso — Parqueadero",
        recipients = [datos["correo"]],
        html       = _html_email(datos, qrs),
    )

    # Adjuntar un QR por vehículo con CID único
    for q in qrs:
        qr_bytes = _generar_bytes_qr(q["codigo_qr"])
        msg.attach(
            filename     = f"qr_vehiculo_{q['vehiculo_id']}.png",
            content_type = "image/png",
            data         = qr_bytes,
            disposition  = "inline",
            headers      = {
                "Content-ID":       f"<qr_{q['vehiculo_id']}>",
                "X-Attachment-Id":  f"qr_{q['vehiculo_id']}",
            },
        )

    mail.send(msg)

    return {
        "enviado_a":   datos["correo"],
        "conductor":   datos["nombre"],
        "qrs_enviados": len(qrs),
    }
