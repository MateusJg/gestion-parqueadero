-- ============================================================
--  BASE DE DATOS: parqueo
--  Generado para MySQL Workbench
--
--  NOTA (migración a SQLite): este script YA NO se ejecuta
--  automáticamente. Se conserva solo como referencia histórica
--  del esquema original en MySQL. Con SQLite, las tablas se
--  crean con db.create_all() y los datos iniciales (operarios
--  y cupos) se siembran desde backend/config/seed.py al
--  arrancar la app.
-- ============================================================

CREATE DATABASE IF NOT EXISTS parqueo
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE parqueo;

-- ------------------------------------------------------------
--  TABLA: conductor
-- ------------------------------------------------------------
CREATE TABLE conductor (
    conductor_id      INT           AUTO_INCREMENT PRIMARY KEY,
    documento         VARCHAR(20)   NOT NULL UNIQUE,
    nombre            VARCHAR(100)  NOT NULL,
    telefono          VARCHAR(20)   NOT NULL,
    correo            VARCHAR(100)  NOT NULL UNIQUE,
    fecha_registro    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    conductor_activo  BOOLEAN       NOT NULL DEFAULT TRUE
);

-- ------------------------------------------------------------
--  TABLA: vehiculo
-- ------------------------------------------------------------
CREATE TABLE vehiculo (
    vehiculo_id   INT          AUTO_INCREMENT PRIMARY KEY,
    tipo          ENUM('carro', 'moto', 'bicicleta_electrica', 'patineta', 'bicicleta') NOT NULL,
    marca         VARCHAR(50)  NOT NULL,
    color         VARCHAR(30)  NOT NULL,
    placa         VARCHAR(20)  UNIQUE NULL,
    conductor_id  INT          NOT NULL,

    CONSTRAINT fk_vehiculo_conductor
        FOREIGN KEY (conductor_id)
        REFERENCES conductor(conductor_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT chk_placa_tipo
        CHECK (
            (tipo IN ('carro', 'moto') AND placa IS NOT NULL)
            OR (tipo IN ('bicicleta', 'bicicleta_electrica', 'patineta'))
        )
);

-- ------------------------------------------------------------
--  TABLA: operario
-- ------------------------------------------------------------
CREATE TABLE operario (
    operario_id      INT           AUTO_INCREMENT PRIMARY KEY,
    nombre           VARCHAR(100)  NOT NULL,
    documento        VARCHAR(20)   NOT NULL UNIQUE,
    password_hash    VARCHAR(255)  NOT NULL,
    telefono         VARCHAR(15)   NOT NULL,
    rol              ENUM('administrador', 'operario') NOT NULL DEFAULT 'operario',
    operario_activo  BOOLEAN       NOT NULL DEFAULT TRUE
);

-- ------------------------------------------------------------
--  TABLA: asignacion_qr
-- ------------------------------------------------------------
CREATE TABLE asignacion_qr (
    qr_id              INT           AUTO_INCREMENT PRIMARY KEY,
    codigo_qr          VARCHAR(248)  NOT NULL UNIQUE,
    vehiculo_id        INT           NOT NULL,
    fecha_asignacion   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_expiracion   DATETIME      NULL,

    CONSTRAINT fk_qr_vehiculo
        FOREIGN KEY (vehiculo_id)
        REFERENCES vehiculo(vehiculo_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT chk_fechas_qr
        CHECK (fecha_expiracion IS NULL OR fecha_expiracion >= fecha_asignacion)
);

-- ------------------------------------------------------------
--  TABLA: acceso
-- ------------------------------------------------------------
CREATE TABLE acceso (
    acceso_id      INT       AUTO_INCREMENT PRIMARY KEY,
    vehiculo_id    INT       NOT NULL,
    operario_id    INT       NOT NULL,
    fecha_entrada  DATETIME  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_salida   DATETIME  NULL,
    estado         ENUM('adentro', 'afuera') NOT NULL DEFAULT 'adentro',

    CONSTRAINT fk_acceso_vehiculo
        FOREIGN KEY (vehiculo_id)
        REFERENCES vehiculo(vehiculo_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_acceso_operario
        FOREIGN KEY (operario_id)
        REFERENCES operario(operario_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT chk_fechas
        CHECK (fecha_salida IS NULL OR fecha_salida >= fecha_entrada)
);
