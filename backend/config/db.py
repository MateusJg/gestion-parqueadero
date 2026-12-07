import os
from flask_sqlalchemy import SQLAlchemy
from flask_marshmallow import Marshmallow
from flask_migrate import Migrate
from flask_cors import CORS
from flask_mail import Mail
from dotenv import load_dotenv
from sqlalchemy import event
from sqlalchemy.engine import Engine

load_dotenv()

db      = SQLAlchemy()
ma      = Marshmallow()
migrate = Migrate()
mail    = Mail()


@event.listens_for(Engine, "connect")
def _activar_foreign_keys_sqlite(dbapi_connection, connection_record):
    """
    SQLite NO valida llaves foráneas por defecto (a diferencia de MySQL).
    Sin esto, se pueden insertar filas con un ID de padre inexistente
    (p. ej. un vehículo con un conductor_id que no existe) sin ningún error.
    """
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()

def init_db(app):
    # SQLite local, persistido en el volumen /app/database (ver compose.yaml)
    db_path = os.getenv("DB_PATH", "/app/database/parqueo.db")
    os.makedirs(os.path.dirname(db_path), exist_ok=True)

    app.config["SQLALCHEMY_DATABASE_URI"] = f"sqlite:///{db_path}"
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["SECRET_KEY"] = os.getenv("SECRET_KEY")

    # CORS: permitir todos los orígenes (desarrollo con Docker)
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    # Flask-Mail
    app.config["MAIL_SERVER"]         = os.getenv("MAIL_SERVER", "smtp.gmail.com")
    app.config["MAIL_PORT"]           = int(os.getenv("MAIL_PORT", 587))
    app.config["MAIL_USE_TLS"]        = os.getenv("MAIL_USE_TLS", "True") == "True"
    app.config["MAIL_USERNAME"]       = os.getenv("MAIL_USERNAME")
    app.config["MAIL_PASSWORD"]       = os.getenv("MAIL_PASSWORD")
    app.config["MAIL_DEFAULT_SENDER"] = os.getenv("MAIL_DEFAULT_SENDER")

    db.init_app(app)
    ma.init_app(app)
    migrate.init_app(app, db)
    mail.init_app(app)