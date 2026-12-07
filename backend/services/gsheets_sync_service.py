"""
Sincronización automática con el Google Sheet de respuestas del formulario.

Este módulo SOLO refresca el archivo Excel local (database/imports/...xlsx)
con lo que haya en la hoja de Google. NO toca la base de datos — eso sigue
pasando únicamente cuando el administrador revisa y confirma con el botón
"Sincronizar Excel" (ver import_service.py).

Requiere una cuenta de servicio de Google (Google Cloud Console) con acceso
de lector a la hoja de cálculo. Configuración por variables de entorno:

  GOOGLE_SHEET_ID              ID de la hoja (de la URL de Google Sheets)
  GOOGLE_SERVICE_ACCOUNT_FILE  Ruta al JSON de la cuenta de servicio
                                (por defecto /app/secrets/google-service-account.json)
  GOOGLE_SHEET_RANGE           Rango/hoja a leer (por defecto se autodetecta
                                la primera hoja completa)
"""
import os
import openpyxl
from datetime import datetime

from google.oauth2 import service_account
from googleapiclient.discovery import build

from services.import_service import IMPORT_PATH

SCOPES = ["https://www.googleapis.com/auth/spreadsheets.readonly"]

SHEET_ID     = os.getenv("GOOGLE_SHEET_ID", "")
CRED_FILE    = os.getenv("GOOGLE_SERVICE_ACCOUNT_FILE", "/app/secrets/google-service-account.json")
SHEET_RANGE  = os.getenv("GOOGLE_SHEET_RANGE", "")  # vacío = autodetectar


def _obtener_servicio():
    creds = service_account.Credentials.from_service_account_file(CRED_FILE, scopes=SCOPES)
    return build("sheets", "v4", credentials=creds, cache_discovery=False)


def _detectar_rango(servicio):
    """Si no se configuró GOOGLE_SHEET_RANGE, toma el nombre de la primera
    hoja del documento y arma un rango que la cubra por completo."""
    meta = servicio.spreadsheets().get(spreadsheetId=SHEET_ID).execute()
    primera_hoja = meta["sheets"][0]["properties"]["title"]
    return f"'{primera_hoja}'"


def actualizar_excel_desde_google_sheets():
    """Descarga los valores actuales del Google Sheet y sobreescribe el
    Excel local con ellos. Pensado para llamarse periódicamente desde un
    scheduler; nunca lanza excepciones hacia afuera (para no tumbar el job)."""
    if not SHEET_ID:
        return {"ok": False, "mensaje": "GOOGLE_SHEET_ID no está configurado"}
    if not os.path.exists(CRED_FILE):
        return {"ok": False, "mensaje": f"No se encontró el archivo de credenciales en {CRED_FILE}"}

    try:
        servicio = _obtener_servicio()
        rango = SHEET_RANGE or _detectar_rango(servicio)

        resultado = servicio.spreadsheets().values().get(
            spreadsheetId=SHEET_ID, range=rango
        ).execute()
        filas = resultado.get("values", [])

        if not filas:
            return {"ok": False, "mensaje": "El Google Sheet no devolvió filas"}

        wb = openpyxl.Workbook()
        ws = wb.active
        max_cols = max(len(f) for f in filas)
        for fila in filas:
            fila_completa = fila + [""] * (max_cols - len(fila))
            ws.append(fila_completa)

        os.makedirs(os.path.dirname(IMPORT_PATH), exist_ok=True)
        wb.save(IMPORT_PATH)

        return {
            "ok": True,
            "mensaje": "Excel actualizado desde Google Sheets",
            "filas": len(filas) - 1,
            "hora": datetime.now().isoformat(timespec="seconds"),
        }
    except Exception as e:
        return {"ok": False, "mensaje": f"Error consultando Google Sheets: {e}"}
