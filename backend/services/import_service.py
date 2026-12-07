import os
import unicodedata
import openpyxl

from models.conductor import Conductor
from models.vehiculo import Vehiculo
from services import conductor_service, vehiculo_service

# Ruta del Excel dentro del contenedor (vive en el volumen ./database, junto al parqueo.db)
IMPORT_PATH = os.getenv("EXCEL_IMPORT_PATH", "/app/database/imports/parqueo-upk (Responses).xlsx")

# Palabras clave (ya normalizadas: minúsculas, sin tildes) para reconocer cada
# columna sin importar el texto exacto de la pregunta del formulario de Google.
# Se revisan en orden, de más específica a más genérica.
CAMPOS = {
    "documento": ["numero de identidad", "numero de documento", "documento de identidad",
                  "cedula", "identificacion", "identidad", "documento"],
    "nombre":    ["nombre completo", "nombres y apellidos", "nombre"],
    "telefono":  ["numero de celular", "numero de telefono", "whatsapp", "celular", "telefono"],
    "correo":    ["correo electronico", "correo", "e-mail", "email"],
    "tipo":      ["tipo de vehiculo", "tipo vehiculo"],
    "marca":     ["marca del vehiculo", "marca"],
    "color":     ["color del vehiculo", "color"],
}
# La placa puede venir en más de una columna (ej. "Placa de la moto" y
# "Placa del carro" por separado, según cómo esté armado el formulario).
PALABRAS_PLACA = ["placa"]

TIPO_ALIAS = {
    "carro": "carro", "auto": "carro", "automovil": "carro", "coche": "carro", "camioneta": "carro",
    "moto": "moto", "motocicleta": "moto",
    "bicicleta": "bicicleta", "bici": "bicicleta",
    "bicicleta electrica": "bicicleta_electrica", "bici electrica": "bicicleta_electrica",
    "electrica": "bicicleta_electrica",
    "patineta": "patineta", "monopatin": "patineta", "scooter": "patineta",
}


def _normalizar(txt):
    if txt is None:
        return ""
    txt = str(txt).strip().lower()
    return "".join(c for c in unicodedata.normalize("NFD", txt) if unicodedata.category(c) != "Mn")


def _normalizar_tipo(valor):
    # Los valores de un desplegable de Google Forms a veces llegan con "_"
    # en vez de espacio (ej. "Bicicleta_electrica").
    return TIPO_ALIAS.get(_normalizar(valor).replace("_", " "))


def _texto(valor):
    """Convierte el valor crudo de una celda a texto limpio. Excel/Sheets
    suele exportar documentos y celulares como número decimal (12345.0),
    así que se evita dejar el '.0' pegado."""
    if valor is None or valor == "":
        return ""
    if isinstance(valor, float):
        return str(int(valor)) if valor.is_integer() else str(valor)
    return str(valor).strip()


def _detectar_columnas(headers):
    """Empareja cada encabezado del Excel con uno de nuestros campos, sin
    depender del texto exacto (el formulario de Google puede cambiar la
    redacción de la pregunta)."""
    normalizados = [_normalizar(h) for h in headers]
    usadas = set()
    resultado = {}
    for campo, variantes in CAMPOS.items():
        encontrado = None
        for variante in variantes:
            for i, h in enumerate(normalizados):
                if i in usadas:
                    continue
                if campo == "marca" and "temporal" in h:
                    continue  # evita confundir con "Marca temporal" (timestamp de Google Forms)
                if variante in h:
                    encontrado = i
                    break
            if encontrado is not None:
                break
        if encontrado is not None:
            resultado[campo] = encontrado
            usadas.add(encontrado)

    # Placa: puede haber varias columnas (una por tipo de vehículo). Se
    # guardan todos los índices que contengan "placa" en el encabezado.
    resultado["placa_cols"] = [
        i for i, h in enumerate(normalizados)
        if i not in usadas and any(p in h for p in PALABRAS_PLACA)
    ]
    return resultado


def _leer_excel():
    """Abre el Excel, detecta columnas y devuelve las filas de datos crudas
    (sin la fila de encabezados). Lanza ValueError con un mensaje claro si
    algo no cuadra."""
    if not os.path.exists(IMPORT_PATH):
        raise ValueError(f"No se encontró el archivo de importación en {IMPORT_PATH}")

    try:
        wb = openpyxl.load_workbook(IMPORT_PATH, data_only=True)
    except Exception as e:
        raise ValueError(f"No se pudo leer el archivo Excel: {e}")

    ws = wb.worksheets[0]
    filas = list(ws.iter_rows(values_only=True))
    if not filas or all(v in (None, "") for v in filas[0]):
        raise ValueError("El archivo de Excel está vacío")

    headers = filas[0]
    columnas = _detectar_columnas(headers)

    requeridos = ["documento", "nombre", "telefono", "correo"]
    faltantes = [c for c in requeridos if c not in columnas]
    if faltantes:
        raise ValueError(
            "No se pudieron identificar estas columnas en el Excel: "
            f"{', '.join(faltantes)}. Encabezados encontrados: {list(headers)}"
        )

    return columnas, filas[1:]


def _fila_a_dict(fila, columnas, idx):
    def _val(campo):
        i = columnas.get(campo)
        if i is None or i >= len(fila):
            return ""
        return _texto(fila[i])

    def _val_placa():
        for i in columnas.get("placa_cols", []):
            if i < len(fila):
                v = _texto(fila[i])
                if v:
                    return v
        return ""

    return {
        "fila": idx,
        "documento": _val("documento"),
        "nombre": _val("nombre"),
        "telefono": _val("telefono"),
        "correo": _val("correo"),
        "tipo": _val("tipo"),
        "marca": _val("marca"),
        "color": _val("color"),
        "placa": _val_placa(),
    }


def _buscar_vehiculo_existente(conductor_id, tipo, placa):
    """Identifica si el vehículo ya existe. Con placa, se busca por placa
    (única). Sin placa (bicis/patinetas), se busca por conductor+tipo —
    NUNCA por marca/color, porque esos son justo los campos que el
    administrador puede estar corrigiendo."""
    if placa:
        return Vehiculo.query.filter_by(placa=placa.upper()).first()
    return Vehiculo.query.filter_by(conductor_id=conductor_id, tipo=tipo).first()


def previsualizar_excel():
    """Lee el Excel y clasifica cada fila (conductor nuevo/sin cambios,
    vehículo nuevo/ya registrado) SIN escribir nada en la base de datos.
    Para mostrarle al administrador qué va a pasar antes de confirmar.

    IMPORTANTE: cuando el conductor o el vehículo YA EXISTEN, los campos
    editables se prellenan con lo que ya está guardado en la base de datos
    (no con el texto crudo del Excel) — así, si el administrador ya corrigió
    algo en una sincronización anterior, reabrir el panel y confirmar sin
    tocar nada NUNCA revierte esa corrección. El Excel de Google Forms nunca
    cambia solo, así que NO se compara contra él para decidir el estado —
    eso generaría una alerta de "actualiza" para siempre en cualquier
    registro ya corregido, aunque no haya nada pendiente de verdad.
    """
    columnas, filas_crudas = _leer_excel()
    tiene_vehiculo = all(c in columnas for c in ["tipo", "marca", "color"])

    filas = []
    for idx, fila in enumerate(filas_crudas, start=2):
        if fila is None or all(v in (None, "") for v in fila):
            continue

        d = _fila_a_dict(fila, columnas, idx)
        destacar = False

        if not (d["documento"] and d["nombre"] and d["telefono"] and d["correo"]):
            d["estado_conductor"] = "error"
            d["mensaje"] = "Faltan datos obligatorios del conductor"
            d["estado_vehiculo"] = None
            d["destacar"] = True
            filas.append(d)
            continue

        conductor = Conductor.query.filter_by(documento=d["documento"]).first()
        if not conductor:
            d["estado_conductor"] = "nuevo"
            destacar = True
        else:
            d["estado_conductor"] = "sin_cambios"
            # Prellenar con lo que YA está guardado (seguro), no con el crudo del Excel
            d["nombre"], d["telefono"], d["correo"] = conductor.nombre, conductor.telefono, conductor.correo

        d["estado_vehiculo"] = None
        if tiene_vehiculo and d["tipo"] and d["marca"] and d["color"]:
            tipo_norm = _normalizar_tipo(d["tipo"])
            if not tipo_norm:
                d["estado_vehiculo"] = "tipo_invalido"
                destacar = True
            elif not conductor:
                d["estado_vehiculo"] = "nuevo"
                destacar = True
            else:
                existente = _buscar_vehiculo_existente(conductor.conductor_id, tipo_norm, d["placa"])
                if not existente:
                    d["estado_vehiculo"] = "nuevo"
                    destacar = True
                else:
                    d["estado_vehiculo"] = "ya_registrado"
                    # Prellenar con lo que YA está guardado (seguro), no con el crudo del Excel
                    d["tipo"], d["marca"], d["color"] = existente.tipo, existente.marca, existente.color
                    if existente.placa:
                        d["placa"] = existente.placa

        d["destacar"] = destacar
        filas.append(d)

    return {
        "tiene_vehiculo": tiene_vehiculo,
        "filas": filas,
        "pendientes": sum(1 for f in filas if f["destacar"]),
    }


def _aplicar_fila(d, resumen, tiene_vehiculo):
    idx = d.get("fila", "?")
    documento = _texto(d.get("documento"))
    nombre    = _texto(d.get("nombre"))
    telefono  = _texto(d.get("telefono"))
    correo    = _texto(d.get("correo"))

    if not (documento and nombre and telefono and correo):
        resumen["errores"].append(f"Fila {idx}: faltan datos obligatorios del conductor, se omitió")
        return

    conductor = Conductor.query.filter_by(documento=documento).first()
    try:
        if conductor:
            if (conductor.nombre, conductor.telefono, conductor.correo) != (nombre, telefono, correo):
                conductor_service.update(conductor.conductor_id, {
                    "nombre": nombre, "telefono": telefono, "correo": correo,
                })
                resumen["conductores_actualizados"] += 1
        else:
            nuevo = conductor_service.create({
                "documento": documento, "nombre": nombre,
                "telefono": telefono, "correo": correo,
            })
            conductor = Conductor.query.get(nuevo["conductor_id"])
            resumen["conductores_creados"] += 1
    except ValueError as e:
        resumen["errores"].append(f"Fila {idx} ({documento}): {e}")
        return

    if not tiene_vehiculo:
        return

    tipo_raw = _texto(d.get("tipo"))
    marca    = _texto(d.get("marca"))
    color    = _texto(d.get("color"))
    placa    = _texto(d.get("placa"))

    if not (tipo_raw and marca and color):
        return

    tipo = _normalizar_tipo(tipo_raw)
    if not tipo:
        resumen["errores"].append(f"Fila {idx} ({documento}): tipo de vehículo \"{tipo_raw}\" no reconocido")
        return

    existente = _buscar_vehiculo_existente(conductor.conductor_id, tipo, placa)

    if existente:
        cambios = {}
        if existente.marca != marca: cambios["marca"] = marca
        if existente.color != color: cambios["color"] = color
        if existente.tipo  != tipo:  cambios["tipo"]  = tipo
        if placa and existente.placa != placa.upper(): cambios["placa"] = placa.upper()
        if cambios:
            try:
                vehiculo_service.update(existente.vehiculo_id, cambios)
                resumen["vehiculos_actualizados"] += 1
            except ValueError as e:
                resumen["errores"].append(f"Fila {idx} ({documento}): vehículo no actualizado — {e}")
        return  # ya existía (con o sin cambios aplicados), no se crea de nuevo

    try:
        vehiculo_service.create({
            "tipo": tipo, "marca": marca, "color": color,
            "placa": placa.upper() if placa else None,
            "conductor_id": conductor.conductor_id,
        })
        resumen["vehiculos_creados"] += 1
    except ValueError as e:
        resumen["errores"].append(f"Fila {idx} ({documento}): vehículo no creado — {e}")


def sincronizar_excel(filas_editadas=None):
    """Aplica los datos a la base de datos. Si el administrador ya revisó y
    corrigió la vista previa, se le pasan esas filas editadas (filas_editadas);
    si no, se relee el Excel tal cual está en disco."""
    resumen = {
        "filas_leidas": 0,
        "conductores_creados": 0,
        "conductores_actualizados": 0,
        "vehiculos_creados": 0,
        "vehiculos_actualizados": 0,
        "errores": [],
    }

    if filas_editadas is not None:
        for d in filas_editadas:
            resumen["filas_leidas"] += 1
            _aplicar_fila(d, resumen, tiene_vehiculo=True)
        return resumen

    columnas, filas_crudas = _leer_excel()
    tiene_vehiculo = all(c in columnas for c in ["tipo", "marca", "color"])

    for idx, fila in enumerate(filas_crudas, start=2):
        if fila is None or all(v in (None, "") for v in fila):
            continue
        resumen["filas_leidas"] += 1
        d = _fila_a_dict(fila, columnas, idx)
        _aplicar_fila(d, resumen, tiene_vehiculo)

    return resumen
