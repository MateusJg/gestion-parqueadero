import os
from flask import Flask
from flask_cors import CORS
from config.db import init_db, db
from config.seed import seed_initial_data

# Importar modelos para que Flask-Migrate los detecte
import models.conductor
import models.vehiculo
import models.operario
import models.asignacion_qr
import models.acceso
import models.cupo

# Blueprints
from routes.conductor_routes import conductor_bp
from routes.vehiculo_routes  import vehiculo_bp
from routes.operario_routes  import operario_bp
from routes.acceso_routes    import acceso_bp
from routes.qr_routes        import qr_bp
from routes.cupo_routes      import cupo_bp
from routes.import_routes    import import_bp
from services import import_service, gsheets_sync_service
from apscheduler.schedulers.background import BackgroundScheduler
from datetime import datetime

def create_app():
    app = Flask(__name__)

    # CORS: leer orígenes permitidos desde variable de entorno
    cors_origins_raw = os.getenv("CORS_ORIGINS", "*")
    cors_origins = [o.strip() for o in cors_origins_raw.split(",") if o.strip()]
    CORS(app, origins=cors_origins, supports_credentials=True)

    init_db(app)

    # Crea las tablas si no existen y siembra los datos iniciales (SQLite)
    with app.app_context():
        db.create_all()
        seed_initial_data()
        # Auto-importa el Excel del formulario de Google si ya hay datos ahí.
        # Es "best effort": si el archivo no existe o está vacío, no rompe el arranque.
        try:
            import_service.sincronizar_excel()
        except ValueError:
            pass

    app.register_blueprint(conductor_bp, url_prefix="/api/conductores")
    app.register_blueprint(vehiculo_bp,  url_prefix="/api/vehiculos")
    app.register_blueprint(operario_bp,  url_prefix="/api/operarios")
    app.register_blueprint(acceso_bp,    url_prefix="/api/accesos")
    app.register_blueprint(qr_bp,        url_prefix="/api/qr")
    app.register_blueprint(cupo_bp,      url_prefix="/api/cupos")
    app.register_blueprint(import_bp,    url_prefix="/api/import")

    # Sincronización automática con el Google Sheet del formulario: solo
    # refresca el archivo Excel local, cada N minutos. Aplicar los cambios a
    # la base de datos sigue siendo manual, con el botón "Sincronizar Excel".
    if os.getenv("GOOGLE_SHEET_ID"):
        minutos = int(os.getenv("GOOGLE_SYNC_MINUTES", "15"))
        scheduler = BackgroundScheduler(daemon=True)
        scheduler.add_job(
            gsheets_sync_service.actualizar_excel_desde_google_sheets,
            "interval", minutes=minutos, next_run_time=datetime.now(),
            id="sync_google_sheets",
        )
        scheduler.start()

    @app.get("/")
    def health():
        # Solo para verificar rápido que el backend está arriba;
        # la API real vive bajo /api/...
        return {"status": "ok", "service": "parqueo-upk-backend"}, 200

    return app

if __name__ == "__main__":
    app = create_app()
    app.run(host="0.0.0.0", port=5000, debug=False)
