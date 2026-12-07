# Credenciales locales de Google Sheets

Si vas a sincronizar una hoja, guarda la clave como `google-service-account.json`
en esta carpeta y configura `GOOGLE_SHEET_ID` en `backend/.env`. Comparte la hoja
con la cuenta de servicio con permiso de lector. Deja el ID en blanco para
deshabilitar la sincronización. No subas la clave ni los datos a Git.
