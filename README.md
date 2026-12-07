# Gestión de parqueadero (UPK)

Edición local con frontend estático, backend Flask y SQLite, administrada con
Docker Compose. No es una migración automática del código PHP ni de sus datos.

1. Copia `backend/.env.example` a `backend/.env` y genera un valor propio para
   `SECRET_KEY`. En una base nueva, configura las cuatro variables
   `INITIAL_ADMIN_*` para registrar el administrador inicial.
2. En la raíz del proyecto, ejecuta `docker compose up -d --build`.
3. Abre `http://localhost:8080` desde el mismo equipo.

SQLite se crea en `database/`. El repositorio no incluye registros ni
credenciales. Para la importación manual, ubica tu Excel local en
`database/imports/`; para Google Sheets consulta `secrets/README.md`.

Esta versión solo publica puertos en la interfaz local. No la expongas a una
red o a Internet sin incorporar autenticación y autorización en la API.
