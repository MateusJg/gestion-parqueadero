# Gestión de Parqueadero UPK

Aplicación para registrar conductores y vehículos, controlar entradas y salidas y consultar los cupos disponibles. La versión actual funciona en el mismo equipo con **Docker Compose, Flask y SQLite**. Sustituye la edición PHP del proyecto, pero no migra automáticamente su base de datos.

## Funcionalidades

| Módulo | Qué permite hacer |
| --- | --- |
| Administración | Iniciar sesión con documento y contraseña, registrar y consultar conductores y vehículos, gestionar operarios, ajustar los cupos y consultar el historial de accesos. |
| Operación | Consultar la disponibilidad y registrar entradas y salidas. La interfaz permite escanear códigos QR con la cámara del equipo, si el navegador tiene permiso. |
| Códigos QR | Generar un código por vehículo asociado a un conductor, consultar y desactivar códigos y enviarlos por correo cuando SMTP esté configurado. Al generar códigos nuevos se desactivan los anteriores de esos vehículos. |
| Cupos | Controlar por separado carros, motos, bicicletas eléctricas, patinetas y bicicletas. La entrada descuenta un cupo y se rechaza si no hay disponibilidad; la salida lo devuelve. |
| Historial | Consultar conductor, vehículo, horas de entrada y salida, duración y estado del acceso. |
| Excel y Google Sheets | Revisar registros de conductores y vehículos desde Excel, corregirlos en la vista previa y confirmar la sincronización. Opcionalmente, actualizar el Excel local a partir de una hoja de Google. |

## Arranque local con Docker

Necesitas Docker con Compose. En Windows puedes usar Docker Desktop.

1. Copia [`backend/.env.example`](backend/.env.example) a `backend/.env`. Define un `SECRET_KEY` propio y, si la base de datos es nueva, completa `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_DOCUMENT`, `INITIAL_ADMIN_PHONE` e `INITIAL_ADMIN_PASSWORD`. No hay usuario ni contraseña iniciales predefinidos.
2. Desde la raíz del repositorio, ejecuta:

   ```bash
   docker compose up -d --build
   docker compose ps
   ```

3. Abre <http://localhost:8080> e inicia sesión con el documento y la contraseña configurados. Antes de operar, revisa los cupos de cada tipo de vehículo.
4. Para comprobar el backend, abre <http://localhost:5000/>. Debe mostrar un estado `ok`.

La base se crea en `database/parqueo.db` y se conserva al detener o reconstruir los contenedores. El administrador inicial solo se crea si todavía no hay operarios; cambiar las variables de entorno no restablece contraseñas existentes.

## Importar registros

- **Excel local:** coloca el archivo en `database/imports/parqueo-upk (Responses).xlsx`. La primera hoja debe incluir encabezados de documento, nombre, teléfono y correo. Para incluir vehículos, agrega tipo, marca, color y, para carro o moto, placa.
- **Desde la interfaz:** abre **Sincronizar Excel**, revisa la vista previa y usa **Confirmar y sincronizar** para aplicar los cambios. La carga puede crear o actualizar registros.
- **Desde Google Sheets (opcional):** configura `GOOGLE_SHEET_ID` y una cuenta de servicio con acceso de lector, según la [guía de credenciales](secrets/README.md). El proceso programado actualiza solamente el Excel local cada 15 minutos por defecto; también puedes pedir una actualización desde la interfaz. Si dejas el ID vacío, no se activa esta integración.

**Importante:** el backend intenta importar el Excel local al arrancar si ya está en esa ruta. Si quieres revisar un archivo antes de importarlo, colócalo después del arranque y usa la vista previa. Haz una copia de SQLite antes de una carga masiva.

## Correo y datos privados

Para el envío de QR, configura las variables `MAIL_*` del archivo de entorno. Las credenciales de Google, el archivo `backend/.env`, la base de datos y el Excel de respuestas no se publican en Git.

**Úsala solo en el equipo local.** Docker vincula los puertos a `127.0.0.1`. Aunque la interfaz distingue entre administrador y operario, la API aún no aplica autenticación y permisos en todas sus rutas. No la expongas a la red ni a Internet con datos reales.

## Estructura

- [`frontend/`](frontend/): interfaz HTML, CSS y JavaScript servida por Nginx.
- [`backend/`](backend/): API Flask, modelos, servicios y lógica de importación.
- [`database/`](database/): SQLite local y esquema MySQL anterior, conservado solo como referencia.
- [`compose.yaml`](compose.yaml): servicios y volúmenes de Docker.
