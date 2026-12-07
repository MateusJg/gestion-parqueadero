// ── models/api.js ──
// models/api.js
const BACKEND_HOST = window.BACKEND_HOST || "localhost";
const API_BASE = `http://${BACKEND_HOST}:5000/api`;

const Api = {
  async post(endpoint, body) {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return res.json();
  },

  async get(endpoint) {
    const res = await fetch(`${API_BASE}${endpoint}`);
    return res.json();
  },

  async put(endpoint, body) {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return res.json();
  },
  async delete(endpoint) {
    const res = await fetch(`${API_BASE}${endpoint}`, { method: "DELETE" });
    return res.json();
  },
};

const Session = {
  operario: null,
  set(o)  { this.operario = o; sessionStorage.setItem("operario", JSON.stringify(o)); },
  get()   { if (this.operario) return this.operario; const s = sessionStorage.getItem("operario"); return s ? JSON.parse(s) : null; },
  clear() { this.operario = null; sessionStorage.removeItem("operario"); },
  isAdmin() { const o = this.get(); return o && o.rol === "administrador"; },
};


// ── controllers/auth_controller.js ──
// controllers/auth_controller.js
const AuthController = {
  async login(documento, password) {
    if (!documento || !password) throw new Error("Complete todos los campos");
    const result = await Api.post("/operarios/login", { documento, password });
    if (!result.success) throw new Error("Credenciales incorrectas");
    Session.set(result.data);
    return result.data;
  },
  redirigir(operario) {
    Router.navigate(operario.rol === "administrador" ? "registro" : "accesos");
  },
  logout() { Session.clear(); Router.navigate("login"); },
};

const Router = {
  navigate(vista) {
    document.querySelectorAll(".vista").forEach(v => v.classList.remove("activa"));
    const target = document.getElementById(`vista-${vista}`);
    if (target) { target.classList.add("activa"); target.dispatchEvent(new CustomEvent("vista:mounted")); }
  },
};


// ── controllers/registro_controller.js ──
// controllers/registro_controller.js
const RegistroController = {
  async crearConductor(data) {
    const r = await Api.post("/conductores", data);
    if (!r.success) throw new Error(r.message || "Error al crear conductor");
    return r.data;
  },
  async editarConductor(id, data) {
    const r = await Api.put(`/conductores/${id}`, data);
    if (!r.success) throw new Error(r.message || "Error al editar conductor");
    return r.data;
  },
  async eliminarConductor(id) {
    const r = await Api.delete(`/conductores/${id}`);
    if (!r.success) throw new Error(r.message || "Error al eliminar conductor");
    return r.data;
  },
  async crearVehiculo(data) {
    const r = await Api.post("/vehiculos", data);
    if (!r.success) throw new Error(r.message || "Error al crear vehículo");
    return r.data;
  },
  async editarVehiculo(id, data) {
    const r = await Api.put(`/vehiculos/${id}`, data);
    if (!r.success) throw new Error(r.message || "Error al editar vehículo");
    return r.data;
  },
  async eliminarVehiculo(id) {
    const r = await Api.delete(`/vehiculos/${id}`);
    if (!r.success) throw new Error(r.message || "Error al eliminar vehículo");
    return r.data;
  },
  async listarConductores() {
    const r = await Api.get("/conductores");
    return r.success ? r.data : [];
  },
  async listarVehiculos() {
    const r = await Api.get("/vehiculos");
    return r.success ? r.data : [];
  },
};


// ── controllers/acceso_controller.js ──
// controllers/acceso_controller.js
const AccesoController = {
  async registrarEntrada(vehiculo_id) {
    const op = Session.get();
    const r = await Api.post("/accesos/entrada", { vehiculo_id, operario_id: op.operario_id });
    if (!r.success) throw new Error(r.message || "Error al registrar entrada");
    return r.data;
  },
  async registrarSalida(vehiculo_id) {
    const r = await Api.post("/accesos/salida", { vehiculo_id });
    if (!r.success) throw new Error(r.message || "Error al registrar salida");
    return r.data;
  },
  async historial(vehiculo_id = null) {
    const url = vehiculo_id ? `/accesos/historial?vehiculo_id=${vehiculo_id}` : "/accesos/historial";
    const r = await Api.get(url);
    return r.success ? r.data : [];
  },
};

const CupoController = {
  async getCupos() {
    const r = await Api.get("/cupos");
    return r.success ? r.data : null;
  },
  async actualizarCupos(data) {
    const r = await Api.put("/cupos", data);
    if (!r.success) throw new Error(r.message || "Error al actualizar cupos");
    return r.data;
  },
};


// ── assets/js/app.js ──
// assets/js/app.js

let _historialData = [];
let _historialAdminData = [];
let _cuposMaximos = {};

function initApp() {
  document.getElementById("login-pass").addEventListener("keydown", e => {
    if (e.key === "Enter") handleLogin();
  });
  document.getElementById("vista-accesos").addEventListener("vista:mounted", () => {
    cargarDashboardOperario();
  });
  document.getElementById("vista-registro").addEventListener("vista:mounted", () => {
    cargarDashboardAdmin();
  });
  togglePlaca();
}

// ─── HELPERS ─────────────────────────────────────────────────
function mostrarMsg(id, texto, tipo) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = texto;
  el.className = `msg ${tipo}`;
  setTimeout(() => { el.className = "msg"; }, 4000);
}

function duracion(entrada, salida) {
  if (!salida) return '<span style="color:var(--muted)">—</span>';
  const diff = new Date(salida) - new Date(entrada);
  const min  = Math.floor(diff / 60000);
  if (min < 60) return `${min}m`;
  return `${Math.floor(min/60)}h ${min%60}m`;
}

function cupoColor(val, max) {
  const pct = max > 0 ? val / max : 0;
  if (pct > 0.5) return "ok";
  if (pct > 0.2) return "warning";
  return "danger";
}

// ─── LOGIN ───────────────────────────────────────────────────
async function handleLogin() {
  const doc    = document.getElementById("login-doc").value.trim();
  const pass   = document.getElementById("login-pass").value;
  const btn    = document.getElementById("btn-login");
  const alerta = document.getElementById("login-alert");
  alerta.className = "alert";
  btn.classList.add("loading");
  btn.textContent = "Verificando...";
  try {
    const operario = await AuthController.login(doc, pass);
    document.querySelectorAll("[id$='-nombre-usuario']").forEach(el => el.textContent = operario.nombre);
    AuthController.redirigir(operario);
  } catch (e) {
    alerta.textContent = e.message;
    alerta.className = "alert error";
  } finally {
    btn.classList.remove("loading");
    btn.innerHTML = `<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/></svg> Iniciar sesión`;
  }
}

// ─── TABS ADMIN ──────────────────────────────────────────────
function cambiarTab(nombre, btn) {
  document.querySelectorAll(".tab").forEach(t => t.classList.remove("activo"));
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("activo"));
  btn.classList.add("activo");
  document.getElementById(`tab-${nombre}`).classList.add("activo");
}

function togglePlaca() {
  const tipo  = document.getElementById("v-tipo");
  const campo = document.getElementById("campo-placa");
  if (!tipo || !campo) return;
  campo.style.display = ["carro","moto"].includes(tipo.value) ? "flex" : "none";
}

// ─── SWITCH ENTRADA/SALIDA ───────────────────────────────────
function switchAccion(tipo) {
  const esEntrada = tipo === "entrada";
  const esSalida  = tipo === "salida";
  const esQR      = tipo === "qr";

  document.getElementById("panel-entrada").style.display   = esEntrada ? "flex" : "none";
  document.getElementById("panel-salida").style.display    = esSalida  ? "flex" : "none";
  document.getElementById("panel-qr-scan").style.display   = esQR      ? "flex" : "none";

  document.getElementById("tab-entrada-btn").classList.toggle("activo-accion", esEntrada);
  document.getElementById("tab-salida-btn").classList.toggle("activo-accion", esSalida);
  const tabQR = document.getElementById("tab-qr-btn");
  if (tabQR) tabQR.style.background = esQR ? "rgba(167,139,250,.15)" : "";

  if (!esQR) detenerScanner();
  // La cámara NO arranca automática — el operario pulsa "Activar cámara"
  if (esQR) {
    // Resetear estado del panel
    document.getElementById("qr-scan-resultado").style.display = "none";
    document.getElementById("qr-scan-acciones").style.display  = "none";
    document.getElementById("qr-camara-area").style.display    = "none";
    document.getElementById("qr-estado-camara").style.display  = "flex";
    document.getElementById("msg-qr-scan").className = "msg";
    const inp = document.getElementById("qr-manual-input");
    if (inp) {
      inp.value = "";
      // Enfocar el input para que el lector de códigos pueda escribir en él
      setTimeout(() => inp.focus(), 100);
    }
  }
}

// ─── CUPOS ───────────────────────────────────────────────────
const CUPO_LABELS = {
  cupo_carro:               { label: "Carro",         max: 20  },
  cupo_moto:                { label: "Moto",          max: 100 },
  cupo_bicicleta:           { label: "Bicicleta",     max: 100 },
  cupo_bicicleta_electrica: { label: "Bici. eléctrica", max: 50 },
  cupo_patineta:            { label: "Patineta",      max: 30  },
};

async function cargarCupos() {
  const data = await CupoController.getCupos();
  if (!data) return;

  // Guardar máximos actuales
  Object.keys(CUPO_LABELS).forEach(k => { _cuposMaximos[k] = data[k] ?? CUPO_LABELS[k].max; });

  // Renderizar grids
  const html = Object.entries(CUPO_LABELS).map(([key, cfg]) => {
    const val = data[key] ?? 0;
    const max = _cuposMaximos[key];
    const color = cupoColor(val, max);
    const pct   = max > 0 ? Math.round((val / max) * 100) : 0;
    return `
      <div class="cupo-item">
        <div class="cupo-item-top">
          <span class="cupo-tipo">${cfg.label}</span>
          <span class="cupo-num cupo-num--${color}">${val}</span>
        </div>
        <div class="cupo-bar"><div class="cupo-bar-fill cupo-bar-fill--${color}" style="width:${pct}%"></div></div>
        <span class="cupo-sub">de ${max} disponibles (${pct}%)</span>
      </div>`;
  }).join("");

  ["cupos-grid-admin", "cupos-grid-op"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  });

  // KPI cupos totales (admin)
  const total = Object.keys(CUPO_LABELS).reduce((s, k) => s + (data[k] ?? 0), 0);
  const kpiCupos = document.getElementById("adm-kpi-cupos");
  if (kpiCupos) kpiCupos.textContent = total;

  // Editor cupos (admin)
  const editor = document.getElementById("cupo-editor");
  if (editor) {
    editor.innerHTML = Object.entries(CUPO_LABELS).map(([key, cfg]) => `
      <div class="cupo-editor-item">
        <label>${cfg.label}</label>
        <input type="number" id="edit-${key}" value="${data[key] ?? 0}" min="0" />
      </div>`).join("");
  }
}

async function handleActualizarCupos() {
  try {
    const data = {};
    Object.keys(CUPO_LABELS).forEach(k => {
      const el = document.getElementById(`edit-${k}`);
      if (el) data[k] = parseInt(el.value) || 0;
    });
    await CupoController.actualizarCupos(data);
    mostrarMsg("msg-cupos", "✓ Cupos actualizados correctamente", "ok");
    await cargarCupos();
  } catch (e) {
    mostrarMsg("msg-cupos", `✗ ${e.message}`, "err");
  }
}

// ─── CONDUCTORES DASHBOARD ───────────────────────────────────
async function cargarConductoresDash() {
  const [conductores, vehiculos] = await Promise.all([
    RegistroController.listarConductores(),
    RegistroController.listarVehiculos(),
  ]);

  // Agrupar vehículos por conductor
  const mapa = {};
  vehiculos.forEach(v => {
    if (!mapa[v.conductor_id]) mapa[v.conductor_id] = [];
    mapa[v.conductor_id].push(v);
  });

  // ── Render ADMIN (con botones editar/borrar/QR) ──────────────
  const htmlAdmin = conductores.length ? conductores.map(c => {
    const vehs = mapa[c.conductor_id] || [];
    const chips = vehs.map(v => `
      <div class="vehiculo-row-item" style="display:flex;align-items:center;gap:6px;background:var(--surface3);border:1px solid var(--border);border-radius:7px;padding:5px 10px;transition:border-color .15s">
        <span class="chip-id" style="font-family:var(--mono);color:var(--accent);font-weight:700;font-size:.72rem">#${v.vehiculo_id}</span>
        <span style="font-size:.72rem;color:var(--muted)">${v.tipo}${v.placa ? ' · ' + v.placa : ''}</span>
        <div class="item-actions" style="margin-left:auto">
          <button class="btn-icon btn-icon--edit" title="Editar vehículo" onclick="abrirEditarVehiculo(${JSON.stringify(v).replace(/"/g,'&quot;')})">
            <svg viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            Editar
          </button>
          <button class="btn-icon btn-icon--del" title="Eliminar vehículo" onclick="confirmarBorrar('vehiculo', ${v.vehiculo_id}, '${v.tipo} ${v.placa || ''}')">
            <svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>
            Borrar
          </button>
        </div>
      </div>`).join("") || `<span style="font-size:.72rem;color:var(--muted)">Sin vehículos</span>`;
    return `
      <div class="conductor-item">
        <div class="conductor-item-top">
          <div>
            <div class="conductor-nombre">${c.nombre}</div>
            <div class="conductor-doc" style="font-family:var(--mono);font-size:.72rem;color:var(--muted)">${c.documento} &nbsp;·&nbsp; <span style="color:var(--accent);font-weight:700">ID #${c.conductor_id}</span></div>
            <div class="item-actions">
              <button class="btn-icon btn-icon--qr" title="Generar QR" onclick="abrirPanelQR(${JSON.stringify(c).replace(/"/g,'&quot;')})">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3z"/></svg>
                QR
              </button>
              <button class="btn-icon btn-icon--edit" title="Editar conductor" onclick="abrirEditarConductor(${JSON.stringify(c).replace(/"/g,'&quot;')})">
                <svg viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                Editar
              </button>
              <button class="btn-icon btn-icon--del" title="Eliminar conductor" onclick="confirmarBorrar('conductor', ${c.conductor_id}, '${c.nombre}')">
                <svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>
                Borrar
              </button>
            </div>
          </div>
        </div>
        <div class="vehiculos-row" style="flex-direction:column;gap:5px">${chips}</div>
      </div>`;
  }).join("") : `<div class="empty">No hay conductores registrados</div>`;

  // ── Render OPERARIO (solo lectura, sin editar/borrar) ─────────
  const htmlOp = conductores.length ? conductores.map(c => {
    const vehs = mapa[c.conductor_id] || [];
    const chips = vehs.map(v => `
      <span style="display:inline-flex;align-items:center;gap:5px;
                   background:var(--surface3);border:1px solid var(--border);
                   border-radius:7px;padding:3px 9px;font-size:.72rem">
        <span style="font-family:var(--mono);color:var(--accent);font-weight:700">#${v.vehiculo_id}</span>
        <span style="color:var(--muted);text-transform:capitalize">${v.tipo}${v.placa ? ' · ' + v.placa : ''}</span>
      </span>`).join("") || `<span style="font-size:.72rem;color:var(--muted)">Sin vehículos</span>`;
    return `
      <div class="conductor-item">
        <div class="conductor-item-top">
          <div>
            <div class="conductor-nombre">${c.nombre}</div>
            <div style="font-family:var(--mono);font-size:.72rem;color:var(--muted);display:flex;align-items:center;gap:6px">
              <span>${c.documento}</span>
              <span style="color:var(--border)">·</span>
              <span style="color:var(--accent);font-weight:700">ID #${c.conductor_id}</span>
            </div>
          </div>
          <span class="pill ${c.conductor_activo ? 'pill-active' : 'pill-out'}">${c.conductor_activo ? 'Activo' : 'Inactivo'}</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:4px">${chips}</div>
      </div>`;
  }).join("") : `<div class="empty">No hay conductores registrados</div>`;

  const elAdm = document.getElementById("adm-conductor-lista");
  if (elAdm) elAdm.innerHTML = htmlAdmin;
  const elOp  = document.getElementById("op-conductor-lista");
  if (elOp)  elOp.innerHTML  = htmlOp;
}

// ─── HISTORIAL ───────────────────────────────────────────────
function renderHistorial(lista, tbodyId) {
  const tbody = document.getElementById(tbodyId);
  if (!tbody) return;

  // Ambas tablas muestran la columna Conductor
  const mostrarConductor = true;
  const cols = 7;

  if (!lista.length) {
    tbody.innerHTML = `<tr><td colspan="${cols}" class="empty">Sin registros</td></tr>`;
    return;
  }

  tbody.innerHTML = lista.map(a => {
    const vi    = a.vehiculo_info || {};
    const cond  = vi.conductor   || {};
    const tipo  = vi.tipo  ? vi.tipo.replace(/_/g," ") : `#${a.vehiculo_id}`;
    const vDesc = vi.marca
      ? `<span style="text-transform:capitalize;font-weight:600">${tipo}</span>
         <span style="color:var(--muted);font-size:.75rem"> ${vi.marca} · ${vi.color}${vi.placa ? ' · <span style="font-family:var(--mono);color:var(--accent)">'+vi.placa+'</span>' : ''}</span>`
      : `<span style="font-family:var(--mono)">#${a.vehiculo_id}</span>`;

    const conductorCol = mostrarConductor
      ? `<td>
           <div style="font-size:.82rem;font-weight:600">${cond.nombre || "—"}</div>
           <div style="font-size:.7rem;font-family:var(--mono);color:var(--muted)">${cond.documento || ""}</div>
         </td>`
      : "";

    return `<tr>
      <td style="font-family:var(--mono);color:var(--muted)">${a.acceso_id}</td>
      ${conductorCol}
      <td>${vDesc}</td>
      <td style="font-size:.8rem">${new Date(a.fecha_entrada).toLocaleString("es-CO")}</td>
      <td style="font-size:.8rem">${a.fecha_salida ? new Date(a.fecha_salida).toLocaleString("es-CO") : '<span style="color:var(--muted)">—</span>'}</td>
      <td style="font-family:var(--mono);font-size:.75rem">${duracion(a.fecha_entrada, a.fecha_salida)}</td>
      <td><span class="pill ${a.estado === "adentro" ? "pill-in" : "pill-out"}">${a.estado}</span></td>
    </tr>`;
  }).join("");
}

async function cargarHistorial() {
  _historialData = await AccesoController.historial();
  renderHistorial(_historialData, "tbody-historial");
}

async function cargarHistorialAdmin() {
  _historialAdminData = await AccesoController.historial();
  renderHistorial(_historialAdminData, "adm-tbody-historial");
}

function filtrarHistorial() {
  const q = document.getElementById("filtro-historial").value.toLowerCase();
  const filtrado = _historialData.filter(a => {
    const vi   = a.vehiculo_info || {};
    const cond = vi.conductor    || {};
    return String(a.vehiculo_id).includes(q)
      || a.estado.includes(q)
      || (vi.tipo  || "").toLowerCase().includes(q)
      || (vi.marca || "").toLowerCase().includes(q)
      || (vi.placa || "").toLowerCase().includes(q)
      || (cond.nombre    || "").toLowerCase().includes(q)
      || (cond.documento || "").includes(q);
  });
  renderHistorial(filtrado, "tbody-historial");
}

function filtrarHistorialAdmin() {
  const q = document.getElementById("adm-filtro").value.toLowerCase();
  const filtrado = _historialAdminData.filter(a => {
    const vi   = a.vehiculo_info || {};
    const cond = vi.conductor    || {};
    return String(a.vehiculo_id).includes(q)
      || a.estado.includes(q)
      || (vi.tipo  || "").toLowerCase().includes(q)
      || (vi.marca || "").toLowerCase().includes(q)
      || (vi.placa || "").toLowerCase().includes(q)
      || (cond.nombre    || "").toLowerCase().includes(q)
      || (cond.documento || "").includes(q);
  });
  renderHistorial(filtrado, "adm-tbody-historial");
}

// ─── KPIs ────────────────────────────────────────────────────
async function cargarKPIs(prefix = "") {
  const [conductores, vehiculos, historial] = await Promise.all([
    RegistroController.listarConductores(),
    RegistroController.listarVehiculos(),
    AccesoController.historial(),
  ]);

  const hoy       = new Date().toDateString();
  const adentro   = historial.filter(a => a.estado === "adentro").length;
  const accesosHoy = historial.filter(a => new Date(a.fecha_entrada).toDateString() === hoy).length;

  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  set(`${prefix}kpi-conductores`, conductores.length);
  set(`${prefix}kpi-vehiculos`,   vehiculos.length);
  set(`${prefix}kpi-adentro`,     adentro);
  set(`${prefix}kpi-hoy`,         accesosHoy);
}

// ─── REGISTRO — CONDUCTOR ────────────────────────────────────
async function handleCrearConductor() {
  try {
    const data = {
      documento: document.getElementById("c-documento").value.trim(),
      nombre:    document.getElementById("c-nombre").value.trim(),
      telefono:  document.getElementById("c-telefono").value.trim(),
      correo:    document.getElementById("c-correo").value.trim(),
    };
    const res = await RegistroController.crearConductor(data);
    mostrarMsg("msg-conductor", `✓ Conductor registrado con ID: ${res.conductor_id}`, "ok");
    ["c-documento","c-nombre","c-telefono","c-correo"].forEach(id => document.getElementById(id).value = "");
    await cargarDashboardAdmin();
  } catch (e) { mostrarMsg("msg-conductor", `✗ ${e.message}`, "err"); }
}

// ─── REGISTRO — VEHÍCULO ─────────────────────────────────────
async function handleCrearVehiculo() {
  try {
    const tipo = document.getElementById("v-tipo").value;
    const data = {
      tipo,
      marca:        document.getElementById("v-marca").value.trim(),
      color:        document.getElementById("v-color").value.trim(),
      conductor_id: parseInt(document.getElementById("v-conductor-id").value),
    };
    if (["carro","moto"].includes(tipo)) data.placa = document.getElementById("v-placa").value.trim();
    const res = await RegistroController.crearVehiculo(data);
    mostrarMsg("msg-vehiculo", `✓ Vehículo registrado con ID: ${res.vehiculo_id}`, "ok");
    ["v-marca","v-color","v-placa","v-conductor"].forEach(id => document.getElementById(id).value = "");
    document.getElementById("v-conductor-id").value = "";
    const label = document.getElementById("conductor-sel-label");
    if (label) label.textContent = "";
    const dropdown = document.getElementById("v-conductor-sugerencias");
    if (dropdown) { dropdown.style.display = "none"; dropdown.innerHTML = ""; }
    document.getElementById("v-tipo").value = "";
    togglePlaca();
    await cargarDashboardAdmin();
  } catch (e) { mostrarMsg("msg-vehiculo", `✗ ${e.message}`, "err"); }
}

// ─── ACCESOS ─────────────────────────────────────────────────
// ─── ACCESO POR DOCUMENTO ────────────────────────────────────
async function buscarConductorAcceso(tipo) {
  const inputId = tipo + "-doc";
  const listaId = tipo + "-vehiculos-lista";
  const msgId   = "msg-" + tipo;
  const doc     = document.getElementById(inputId).value.trim();
  if (!doc) { mostrarMsg(msgId, "✗ Ingresa el documento del conductor", "err"); return; }
  mostrarMsg(msgId, "Buscando conductor...", "ok");
  document.getElementById(listaId).style.display = "none";
  try {
    const r = await Api.get("/conductores/buscar?documento=" + encodeURIComponent(doc));
    if (!r.success) throw new Error(r.message);
    const cond = r.data;
    if (!cond.vehiculos || !cond.vehiculos.length) {
      mostrarMsg(msgId, "✗ " + cond.nombre + " no tiene vehículos registrados", "err"); return;
    }
    const lista     = document.getElementById(listaId);
    const esEntrada = tipo === "entrada";
    const color     = esEntrada ? "#22c55e" : "#ef4444";
    const borderC   = esEntrada ? "rgba(34,197,94,.25)" : "rgba(239,68,68,.25)";
    const svgPath   = esEntrada
      ? '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/>'
      : '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>';

    lista.innerHTML = '<div style="font-size:.75rem;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.06em;margin-bottom:2px">'
      + cond.nombre + ' · ' + cond.vehiculos.length + ' vehículo(s)</div>'
      + cond.vehiculos.map(function(v) {
          var tl    = v.tipo.replace(/_/g," ");
          var placa = (v.placa && v.placa !== "—") ? " · " + v.placa : "";
          return '<button onclick="ejecutarAcceso(' + v.vehiculo_id + ',\'' + tipo + '\',this)"'
            + ' style="width:100%;text-align:left;padding:10px 13px;border-radius:9px;cursor:pointer;'
            + 'transition:all .18s;background:var(--surface2);border:1px solid ' + borderC + ';'
            + 'display:flex;align-items:center;gap:10px">'
            + '<div style="flex:1">'
            + '<div style="font-size:.84rem;font-weight:700;text-transform:capitalize;margin-bottom:2px">' + tl + ' · ' + v.marca + ' · ' + v.color + '</div>'
            + '<div style="font-size:.72rem;color:var(--muted);font-family:var(--mono)">#' + v.vehiculo_id + placa + '</div>'
            + '</div>'
            + '<svg viewBox="0 0 24 24" fill="none" stroke="' + color + '" stroke-width="2" style="width:18px;height:18px;flex-shrink:0">' + svgPath + '</svg>'
            + '</button>';
        }).join("");
    lista.style.display = "flex";
    document.getElementById(msgId).className = "msg";
  } catch(e) { mostrarMsg(msgId, "✗ " + e.message, "err"); }
}

async function ejecutarAcceso(vehiculo_id, tipo, btn) {
  var msgId = "msg-" + tipo;
  btn.style.opacity = ".5"; btn.style.pointerEvents = "none";
  try {
    if (tipo === "entrada") {
      await AccesoController.registrarEntrada(vehiculo_id);
      mostrarMsg(msgId, "✓ Entrada registrada — vehículo #" + vehiculo_id, "ok");
    } else {
      await AccesoController.registrarSalida(vehiculo_id);
      mostrarMsg(msgId, "✓ Salida registrada — vehículo #" + vehiculo_id, "ok");
    }
    document.getElementById(tipo + "-doc").value = "";
    document.getElementById(tipo + "-vehiculos-lista").style.display = "none";
    cargarHistorial(); cargarKPIs(); cargarCupos();
  } catch(e) {
    mostrarMsg(msgId, "✗ " + e.message, "err");
    btn.style.opacity = ""; btn.style.pointerEvents = "";
  }
}

async function handleEntrada() { buscarConductorAcceso("entrada"); }
async function handleSalida()  { buscarConductorAcceso("salida"); }


// ─── DASHBOARD COMPLETO ──────────────────────────────────────
async function cargarDashboardOperario() {
  const resultados = await Promise.allSettled([
    cargarKPIs(),
    cargarCupos(),
    cargarConductoresDash(),
    cargarHistorial(),
  ]);
  resultados.forEach(r => { if (r.status === "rejected") console.error("Error refrescando panel:", r.reason); });
}

async function cargarDashboardAdmin() {
  const resultados = await Promise.allSettled([
    cargarKPIs("adm-"),
    cargarCupos(),
    cargarConductoresDash(),
    cargarHistorialAdmin(),
    renderListaConductoresForm(),
  ]);
  resultados.forEach(r => { if (r.status === "rejected") console.error("Error refrescando panel:", r.reason); });
}

// Cache de la última lista de conductores cargada, para poder filtrar
// por ID o nombre en el campo del formulario de vehículo sin recargar.
let _conductoresListaForm = [];

function _filaConductorForm(c) {
  return `
    <div onclick="seleccionarConductor(${c.conductor_id}, '${c.nombre}')"
         id="cond-row-${c.conductor_id}"
         style="display:flex;align-items:center;justify-content:space-between;
                padding:8px 10px;border-radius:8px;cursor:pointer;
                background:var(--surface2);border:1px solid var(--border);
                transition:border-color .15s,background .15s"
         onmouseover="this.style.borderColor='var(--accent)';this.style.background='var(--surface3)'"
         onmouseout="this.style.borderColor='var(--border)';this.style.background='var(--surface2)'">
      <div style="display:flex;align-items:center;gap:10px">
        <span style="font-family:var(--mono);font-size:.75rem;font-weight:700;
                     background:var(--surface3);border:1px solid var(--border);
                     padding:2px 7px;border-radius:6px;color:var(--accent)">
          #${c.conductor_id}
        </span>
        <div>
          <div style="font-size:.84rem;font-weight:600">${c.nombre}</div>
          <div style="font-size:.7rem;color:var(--muted);font-family:var(--mono)">${c.documento}</div>
        </div>
      </div>
      <span class="pill ${c.conductor_activo ? 'pill-active' : 'pill-out'}" style="font-size:.68rem">
        ${c.conductor_activo ? 'Activo' : 'Inactivo'}
      </span>
    </div>`;
}

async function renderListaConductoresForm() {
  const el = document.getElementById("lista-conductores-form");
  if (!el) return;
  const lista = await RegistroController.listarConductores();
  _conductoresListaForm = lista;
  if (!lista.length) {
    el.innerHTML = '<div class="empty" style="padding:10px">No hay conductores aún</div>';
    return;
  }
  el.innerHTML = lista.map(_filaConductorForm).join("");
}

function filtrarConductoresForm(query) {
  const listaArriba = document.getElementById("lista-conductores-form");
  const dropdown     = document.getElementById("v-conductor-sugerencias");
  const idHidden      = document.getElementById("v-conductor-id");
  const q = query.trim().toLowerCase();

  // Si lo que se escribió es puramente numérico, se sigue aceptando como ID
  // directo (compatibilidad con el ingreso manual de siempre).
  if (idHidden) idHidden.value = /^\d+$/.test(query.trim()) ? query.trim() : "";

  if (!q) {
    if (listaArriba) listaArriba.innerHTML = _conductoresListaForm.map(_filaConductorForm).join("");
    if (dropdown) { dropdown.style.display = "none"; dropdown.innerHTML = ""; }
    return;
  }

  const filtrados = _conductoresListaForm.filter(c =>
    String(c.conductor_id) === q ||
    c.nombre.toLowerCase().includes(q) ||
    c.documento.toLowerCase().includes(q)
  );

  if (listaArriba) {
    listaArriba.innerHTML = filtrados.length
      ? filtrados.map(_filaConductorForm).join("")
      : `<div class="empty" style="padding:10px">Sin resultados para "${query}"</div>`;
  }

  if (dropdown) {
    if (!filtrados.length) {
      dropdown.innerHTML = `<div class="empty" style="padding:8px 10px;font-size:.78rem">Sin resultados para "${query}"</div>`;
    } else {
      dropdown.innerHTML = filtrados.map(c => `
        <div onclick="seleccionarConductor(${c.conductor_id}, '${c.nombre.replace(/'/g, "\\'")}')"
             style="padding:8px 10px;cursor:pointer;font-size:.82rem;border-bottom:1px solid var(--border)"
             onmouseover="this.style.background='var(--surface3)'"
             onmouseout="this.style.background=''">
          <strong>${c.nombre}</strong>
          <span style="color:var(--muted);font-family:var(--mono);font-size:.72rem"> &middot; #${c.conductor_id} &middot; ${c.documento}</span>
        </div>`).join("");
    }
    dropdown.style.display = "block";
  }
}

function seleccionarConductor(id, nombre) {
  const idHidden = document.getElementById("v-conductor-id");
  if (idHidden) idHidden.value = id;
  document.getElementById("v-conductor").value = `${nombre} (#${id})`;

  const label = document.getElementById("conductor-sel-label");
  if (label) label.textContent = `— ${nombre} (#${id})`;

  const dropdown = document.getElementById("v-conductor-sugerencias");
  if (dropdown) { dropdown.style.display = "none"; dropdown.innerHTML = ""; }

  // Restaurar el listado completo de arriba (por si estaba filtrado) y
  // luego resaltar la fila del conductor recién seleccionado.
  const listaArriba = document.getElementById("lista-conductores-form");
  if (listaArriba && _conductoresListaForm.length) {
    listaArriba.innerHTML = _conductoresListaForm.map(_filaConductorForm).join("");
  }
  document.querySelectorAll("[id^='cond-row-']").forEach(r => {
    r.style.borderColor = "var(--border)";
    r.style.background  = "var(--surface2)";
  });
  const row = document.getElementById(`cond-row-${id}`);
  if (row) {
    row.style.borderColor = "var(--accent)";
    row.style.background  = "var(--surface3)";
  }
}

// Ocultar el desplegable al hacer clic fuera del campo
document.addEventListener("click", (e) => {
  const campo     = document.getElementById("v-conductor");
  const dropdown  = document.getElementById("v-conductor-sugerencias");
  if (!campo || !dropdown) return;
  if (e.target !== campo && !dropdown.contains(e.target)) dropdown.style.display = "none";
});


// ─── PANEL UTILS ─────────────────────────────────────────────
function abrirPanel(id) {
  cerrarTodosLosPaneles();
  document.getElementById("panel-overlay").style.display = "block";
  document.getElementById(id).style.display = "flex";
  document.body.style.overflow = "hidden";
}
function cerrarPanel(id) {
  document.getElementById(id).style.display = "none";
  document.getElementById("panel-overlay").style.display = "none";
  document.body.style.overflow = "";
}
function cerrarTodosLosPaneles() {
  ["panel-conductor","panel-vehiculo","panel-confirmar","panel-qr","panel-sync"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = "none";
  });
  document.getElementById("panel-overlay").style.display = "none";
  document.body.style.overflow = "";
}
// ─── SINCRONIZAR EXCEL (formulario de Google) ────────────────
let _syncFilas = []; // filas de la vista previa actual, editables en memoria

function _escHtml(v) {
  return String(v ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

function handleSincronizarExcel() {
  document.getElementById("sync-resultado").style.display = "none";
  document.getElementById("sync-preview").style.display   = "none";
  document.getElementById("sync-errores-wrap").style.display = "none";
  document.getElementById("sync-msg").className = "msg";
  document.getElementById("btn-sync-run").style.display = "none";
  abrirPanel("panel-sync");
  cargarVistaPreviaExcel();
}

async function handleRefrescarDesdeGoogle() {
  const boton = document.getElementById("btn-refrescar-google");
  const loading = document.getElementById("sync-loading");
  boton.disabled = true;
  loading.style.display = "block";
  loading.textContent = "Consultando el Google Sheet…";
  document.getElementById("sync-msg").className = "msg";

  try {
    const r = await Api.post("/import/refrescar-google", {});
    boton.disabled = false;
    if (!r.success) {
      loading.style.display = "none";
      mostrarMsg("sync-msg", `✗ ${r.message}`, "err");
      return;
    }
    mostrarMsg("sync-msg", `✓ ${r.message} (${r.data.filas} fila(s))`, "ok");
    cargarVistaPreviaExcel();
  } catch (e) {
    boton.disabled = false;
    loading.style.display = "none";
    mostrarMsg("sync-msg", "✗ Error de conexión al consultar Google Sheets", "err");
  }
}

async function cargarVistaPreviaExcel() {
  const loading = document.getElementById("sync-loading");
  loading.style.display = "block";
  loading.textContent = "Cargando vista previa del Excel…";
  document.getElementById("sync-msg").className = "msg";

  try {
    const r = await Api.get("/import/previsualizar");
    loading.style.display = "none";

    if (!r.success) { mostrarMsg("sync-msg", `✗ ${r.message}`, "err"); return; }

    _syncFilas = r.data.filas;
    renderVistaPreviaExcel(r.data);

    document.getElementById("sync-preview").style.display = "flex";
    const btn = document.getElementById("btn-sync-run");
    btn.style.display = "inline-block";
    btn.disabled = false;
    btn.textContent = "Confirmar y sincronizar";
    btn.onclick = confirmarSincronizacion;
  } catch (e) {
    loading.style.display = "none";
    mostrarMsg("sync-msg", "✗ Error de conexión al cargar la vista previa", "err");
  }
}

const _BADGE_CONDUCTOR = {
  nuevo:       ["Conductor nuevo", "sync-badge--nuevo"],
  actualiza:   ["Conductor se actualiza", "sync-badge--actualiza"],
  sin_cambios: ["Sin cambios", "sync-badge--ok"],
  error:       ["Datos incompletos", "sync-badge--error"],
};
const _BADGE_VEHICULO = {
  nuevo:         ["Vehículo nuevo", "sync-badge--nuevo"],
  actualiza:     ["Vehículo se actualiza", "sync-badge--actualiza"],
  ya_registrado: ["Vehículo ya registrado", "sync-badge--ok"],
  tipo_invalido: ["Tipo de vehículo no reconocido", "sync-badge--error"],
};

function renderVistaPreviaExcel(data) {
  const resumen = document.getElementById("sync-preview-resumen");
  resumen.textContent = data.pendientes > 0
    ? `${data.pendientes} de ${data.filas.length} fila(s) son nuevas o tienen cambios — revisa lo resaltado`
    : `Las ${data.filas.length} fila(s) ya están sincronizadas, no hay cambios pendientes`;

  const cont = document.getElementById("sync-filas-lista");
  if (!data.filas.length) {
    cont.innerHTML = '<div class="empty" style="padding:14px">El Excel no tiene filas para importar</div>';
    return;
  }

  const campo = (i, campo, label, f) => `
    <label class="sync-campo">${label}
      <input data-i="${i}" data-campo="${campo}" value="${_escHtml(f[campo])}" />
    </label>`;

  cont.innerHTML = data.filas.map((f, i) => {
    const [ctxt, ccls] = _BADGE_CONDUCTOR[f.estado_conductor] || [f.estado_conductor, ""];
    const vBadge = f.estado_vehiculo
      ? (() => { const [vtxt, vcls] = _BADGE_VEHICULO[f.estado_vehiculo] || [f.estado_vehiculo, ""];
                 return `<span class="sync-badge ${vcls}">${vtxt}</span>`; })()
      : "";
    return `
    <div class="sync-fila ${f.destacar ? "sync-fila--destacada" : ""}">
      <div class="sync-fila-header">
        <span class="sync-fila-num">Fila ${f.fila}</span>
        <span class="sync-badge ${ccls}">${ctxt}</span>
        ${vBadge}
      </div>
      ${f.mensaje ? `<div class="sync-fila-msg">${_escHtml(f.mensaje)}</div>` : ""}
      <div class="sync-fila-grid">
        ${campo(i, "documento", "Documento", f)}
        ${campo(i, "nombre", "Nombre", f)}
        ${campo(i, "telefono", "Teléfono", f)}
        ${campo(i, "correo", "Correo", f)}
        ${campo(i, "tipo", "Tipo", f)}
        ${campo(i, "marca", "Marca", f)}
        ${campo(i, "color", "Color", f)}
        ${campo(i, "placa", "Placa", f)}
      </div>
    </div>`;
  }).join("");

  cont.querySelectorAll("input[data-campo]").forEach(inp => {
    inp.addEventListener("input", () => {
      _syncFilas[Number(inp.dataset.i)][inp.dataset.campo] = inp.value;
    });
  });
}

async function confirmarSincronizacion() {
  const btn = document.getElementById("btn-sync-run");
  btn.disabled = true;
  document.getElementById("sync-msg").className = "msg";

  try {
    const r = await Api.post("/import/sincronizar", { filas: _syncFilas });
    btn.disabled = false;

    if (!r.success) {
      mostrarMsg("sync-msg", `✗ ${r.message}`, "err");
      return;
    }

    const d = r.data;
    document.getElementById("sync-filas").textContent        = d.filas_leidas;
    document.getElementById("sync-cond-creados").textContent = d.conductores_creados;
    document.getElementById("sync-cond-act").textContent     = d.conductores_actualizados;
    document.getElementById("sync-veh-creados").textContent  = d.vehiculos_creados;
    document.getElementById("sync-veh-act").textContent      = d.vehiculos_actualizados;

    const wrap  = document.getElementById("sync-errores-wrap");
    const lista = document.getElementById("sync-errores");
    if (d.errores && d.errores.length) {
      lista.innerHTML = d.errores.map(e => `
        <div style="font-size:.76rem;color:var(--muted);background:var(--surface2);
                    border:1px solid var(--border);border-radius:6px;padding:6px 8px">${_escHtml(e)}</div>
      `).join("");
      wrap.style.display = "block";
    } else {
      wrap.style.display = "none";
    }

    document.getElementById("sync-preview").style.display   = "none";
    document.getElementById("sync-resultado").style.display = "flex";
    btn.style.display = "none";
    mostrarMsg("sync-msg", "✓ Sincronización completada", "ok");

    // Refrescar el panel para que aparezcan los conductores/vehículos nuevos
    if (typeof cargarDashboardAdmin === "function") cargarDashboardAdmin();
  } catch (e) {
    btn.disabled = false;
    mostrarMsg("sync-msg", "✗ Error de conexión al sincronizar", "err");
  }
}

// Cerrar con Escape
document.addEventListener("keydown", e => { if (e.key === "Escape") cerrarTodosLosPaneles(); });

// ─── EDITAR CONDUCTOR ─────────────────────────────────────────
function abrirEditarConductor(c) {
  document.getElementById("edit-c-id").value        = c.conductor_id;
  document.getElementById("edit-c-documento").value = c.documento;
  document.getElementById("edit-c-nombre").value    = c.nombre;
  document.getElementById("edit-c-telefono").value  = c.telefono;
  document.getElementById("edit-c-correo").value    = c.correo;
  document.getElementById("msg-edit-conductor").className = "msg";
  abrirPanel("panel-conductor");
}

async function handleEditarConductor() {
  const id = document.getElementById("edit-c-id").value;
  const data = {
    documento: document.getElementById("edit-c-documento").value.trim(),
    nombre:    document.getElementById("edit-c-nombre").value.trim(),
    telefono:  document.getElementById("edit-c-telefono").value.trim(),
    correo:    document.getElementById("edit-c-correo").value.trim(),
  };
  try {
    await RegistroController.editarConductor(id, data);
    cerrarPanel("panel-conductor");
    cargarDashboardAdmin();
    renderListaConductoresForm();
  } catch (e) {
    mostrarMsg("msg-edit-conductor", `✗ ${e.message}`, "err");
  }
}

// ─── EDITAR VEHÍCULO ──────────────────────────────────────────
function togglePlacaEdit() {
  const tipo  = document.getElementById("edit-v-tipo").value;
  const campo = document.getElementById("edit-campo-placa");
  if (campo) campo.style.display = ["carro","moto"].includes(tipo) ? "flex" : "none";
}

function abrirEditarVehiculo(v) {
  document.getElementById("edit-v-id").value    = v.vehiculo_id;
  document.getElementById("edit-v-tipo").value  = v.tipo;
  document.getElementById("edit-v-marca").value = v.marca;
  document.getElementById("edit-v-color").value = v.color;
  document.getElementById("edit-v-placa").value = v.placa || "";
  document.getElementById("msg-edit-vehiculo").className = "msg";
  togglePlacaEdit();
  abrirPanel("panel-vehiculo");
}

async function handleEditarVehiculo() {
  const id   = document.getElementById("edit-v-id").value;
  const tipo = document.getElementById("edit-v-tipo").value;
  const data = { tipo, marca: document.getElementById("edit-v-marca").value.trim(), color: document.getElementById("edit-v-color").value.trim() };
  if (["carro","moto"].includes(tipo)) data.placa = document.getElementById("edit-v-placa").value.trim();
  try {
    await RegistroController.editarVehiculo(id, data);
    cerrarPanel("panel-vehiculo");
    cargarDashboardAdmin();
  } catch (e) {
    mostrarMsg("msg-edit-vehiculo", `✗ ${e.message}`, "err");
  }
}

// ─── CONFIRMAR BORRAR ─────────────────────────────────────────
function confirmarBorrar(tipo, id, nombre) {
  const esConductor = tipo === "conductor";
  document.getElementById("panel-confirmar-titulo").textContent =
    esConductor ? "Eliminar conductor" : "Eliminar vehículo";
  document.getElementById("panel-confirmar-msg").textContent =
    esConductor
      ? `¿Estás seguro de que deseas eliminar al conductor "${nombre}" (#${id})?`
      : `¿Estás seguro de que deseas eliminar el vehículo "${nombre}" (#${id})?`;
  const warn = document.getElementById("panel-confirmar-warn");
  const warnTxt = document.getElementById("panel-confirmar-warn-txt");
  if (esConductor) {
    warn.style.display = "flex";
    warnTxt.textContent = "También se eliminarán todos los vehículos asociados a este conductor.";
  } else {
    warn.style.display = "none";
  }
  document.getElementById("panel-confirmar-btn").onclick = () => ejecutarBorrar(tipo, id);
  abrirPanel("panel-confirmar");
}

async function ejecutarBorrar(tipo, id) {
  try {
    if (tipo === "conductor") await RegistroController.eliminarConductor(id);
    else                      await RegistroController.eliminarVehiculo(id);
    cerrarTodosLosPaneles();
    cargarDashboardAdmin();
    renderListaConductoresForm();
  } catch (e) {
    alert(`Error: ${e.message}`);
  }
}


// ─── PANEL QR ─────────────────────────────────────────────────
let _qrConductorActual = null;
let _qrsGenerados      = [];

function abrirPanelQR(c) {
  _qrConductorActual = c;
  _qrsGenerados      = [];
  document.getElementById("qr-estado-inicial").style.display = "flex";
  document.getElementById("qr-resultado").style.display      = "none";
  document.getElementById("msg-qr").className = "msg";
  document.getElementById("qr-conductor-preview-nombre").textContent = c.nombre;
  document.getElementById("qr-conductor-preview-doc").textContent    = c.documento;
  abrirPanel("panel-qr");
}

async function handleGenerarQR() {
  if (!_qrConductorActual) return;
  mostrarMsg("msg-qr", "Generando QRs por vehículo...", "ok");
  try {
    const r = await fetch(`${API_BASE}/qr/conductor/generar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conductor_id: _qrConductorActual.conductor_id }),
    });
    const data = await r.json();
    if (!data.success) throw new Error(data.message);

    const { conductor, qrs } = data.data;
    _qrsGenerados = qrs;

    // Header conductor
    document.getElementById("qr-conductor-header").innerHTML =
      `<strong>${conductor.nombre}</strong> · Doc: ${conductor.documento} · ${qrs.length} vehículo(s)`;

    // Renderizar un bloque por vehículo
    document.getElementById("qr-vehiculos-grid").innerHTML = qrs.map((q, i) => {
      const tipoLabel = q.tipo.replace(/_/g," ");
      const placaHtml = q.placa !== "—"
        ? `<span class="qr-vehiculo-placa">${q.placa}</span>` : "";
      return `
        <div class="qr-vehiculo-block">
          <div class="qr-vehiculo-header">
            <div class="qr-vehiculo-title">
              <span style="font-family:var(--mono);color:var(--accent)">#${q.vehiculo_id}</span>
              <span style="text-transform:capitalize">${tipoLabel}</span>
              ${placaHtml}
            </div>
            <span class="qr-vehiculo-status pill-in">Activo</span>
          </div>
          <div class="qr-vehiculo-body">
            <img src="data:image/png;base64,${q.qr_imagen_base64}"
                 class="qr-vehiculo-img" alt="QR vehículo ${q.vehiculo_id}" />
            <div class="qr-vehiculo-info">
              <div class="qr-vehiculo-meta">${q.marca} · ${q.color}</div>
              <div class="qr-vehiculo-meta" style="font-size:.68rem;font-family:var(--mono);color:var(--border)">${q.codigo_qr}</div>
              <div class="qr-vehiculo-actions">
                <button class="btn-qr-sm btn-qr-sm-dl" onclick="descargarQRVehiculo(${i})">
                  <svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                  Descargar
                </button>
              </div>
            </div>
          </div>
        </div>`;
    }).join("");

    document.getElementById("btn-enviar-email").innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:15px;height:15px;flex-shrink:0">
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
        <polyline points="22,6 12,13 2,6"/>
      </svg>
      Enviar todos a ${conductor.correo}`;

    document.getElementById("qr-estado-inicial").style.display = "none";
    document.getElementById("qr-resultado").style.display      = "flex";
    document.getElementById("msg-qr").className = "msg";

  } catch (e) {
    mostrarMsg("msg-qr", `✗ ${e.message}`, "err");
  }
}

function descargarQRVehiculo(idx) {
  const q = _qrsGenerados[idx];
  if (!q) return;
  const a = document.createElement("a");
  a.href     = `data:image/png;base64,${q.qr_imagen_base64}`;
  a.download = `QR_vehiculo_${q.vehiculo_id}_${q.placa !== "—" ? q.placa : q.tipo}.png`;
  a.click();
}

async function handleEnviarQREmail() {
  if (!_qrConductorActual) return;
  const btn = document.getElementById("btn-enviar-email");
  const textoOriginal = btn.innerHTML;
  btn.style.opacity = ".6"; btn.style.pointerEvents = "none";
  btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:15px;height:15px"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg> Enviando...`;
  try {
    const r = await fetch(`${API_BASE}/qr/conductor/enviar-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conductor_id: _qrConductorActual.conductor_id }),
    });
    const data = await r.json();
    if (!data.success) throw new Error(data.message);
    mostrarMsg("msg-qr", `✓ ${data.message} — enviado a ${data.data.enviado_a}`, "ok");
  } catch (e) {
    mostrarMsg("msg-qr", `✗ ${e.message}`, "err");
  } finally {
    btn.style.opacity = ""; btn.style.pointerEvents = "";
    btn.innerHTML = textoOriginal;
  }
}


// ─── ESCÁNER QR con ZXing ────────────────────────────────────
let _scannerStream     = null;
let _zxingReader       = null;
let _qrDatosEscaneados = null;
let _scannerActivo     = false;

function detenerScanner() {
  _scannerActivo = false;
  if (_zxingReader) {
    try { _zxingReader.reset(); } catch(e) {}
    _zxingReader = null;
  }
  if (_scannerStream) {
    _scannerStream.getTracks().forEach(t => t.stop());
    _scannerStream = null;
  }
  const video = document.getElementById("qr-video");
  if (video) { video.srcObject = null; }
}

async function iniciarScanner() {
  const video = document.getElementById("qr-video");
  document.getElementById("qr-scan-resultado").style.display = "none";
  document.getElementById("qr-scan-acciones").style.display  = "none";
  document.getElementById("msg-qr-scan").className = "msg";
  _qrDatosEscaneados = null;
  _scannerActivo     = true;

  if (typeof ZXing === "undefined") {
    mostrarMsg("msg-qr-scan", "✗ Librería ZXing no cargada. Verifica tu conexión a internet y recarga.", "err");
    return;
  }

  try {
    _zxingReader = new ZXing.BrowserQRCodeReader();

    // API correcta para ZXing 0.19: listVideoInputDevices → listVideoInputDevices()
    // En 0.19 es método de instancia, no estático
    const devices = await _zxingReader.listVideoInputDevices();
    const device  = devices.find(d => /back|rear|environment/i.test(d.label)) || devices[0];
    const deviceId = device ? device.deviceId : undefined;

    mostrarMsg("msg-qr-scan", "✓ Cámara activa — acerca el QR al marco", "ok");

    await _zxingReader.decodeFromVideoDevice(deviceId, video, async (result, err) => {
      if (!_scannerActivo) return;
      if (result) {
        _scannerActivo = false;
        cerrarCamara();
        await _procesarQREscaneado(result.getText());
      }
    });

  } catch(e) {
    let msg = e.message || "Error desconocido";
    if (e.name === "NotAllowedError")  msg = "Permiso de cámara denegado. Permite el acceso en el candado de la barra de dirección.";
    if (e.name === "NotFoundError")    msg = "No se encontró ninguna cámara en este dispositivo.";
    if (e.name === "NotReadableError") msg = "La cámara está siendo usada por otra aplicación.";
    mostrarMsg("msg-qr-scan", "✗ " + msg, "err");
  }
}

async function _procesarImagenZXing(canvas) {
  if (typeof ZXing === "undefined") return null;
  try {
    const reader = new ZXing.BrowserQRCodeReader();
    const img    = new Image();
    img.src      = canvas.toDataURL("image/png");
    await new Promise(r => img.onload = r);
    const result = await reader.decodeFromImageElement(img);
    return result ? result.getText() : null;
  } catch { return null; }
}


async function _procesarQREscaneado(texto) {
  detenerScanner();

  // Formato esperado: "PARQUEADERO:VEHICULO:<id>:<token>"
  const match = texto.match(/^PARQUEADERO:VEHICULO:(\d+):.+$/);
  if (!match) {
    mostrarMsg("msg-qr-scan", "✗ QR inválido — no corresponde a un vehículo del parqueadero", "err");
    return;
  }

  mostrarMsg("msg-qr-scan", "Validando QR...", "ok");

  try {
    // Validar QR contra la tabla asignacion_qr
    const r = await fetch(`${API_BASE}/qr/validar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ codigo_qr: texto }),
    });
    const data = await r.json();
    if (!data.success) throw new Error(data.message);

    const v = data.data;
    _qrDatosEscaneados = v;   // { vehiculo_id, tipo, marca, color, placa, conductor }

    const tipoLabel = v.tipo.replace(/_/g, " ");
    document.getElementById("qr-scan-nombre").textContent  = v.conductor.nombre;
    document.getElementById("qr-scan-doc").textContent     = `Doc: ${v.conductor.documento}`;
    document.getElementById("qr-scan-vehiculos").innerHTML =
      `<span style="display:inline-flex;align-items:center;gap:6px;padding:4px 9px;
                    background:var(--surface3);border:1px solid var(--border);border-radius:6px;font-size:.78rem">
        <span style="color:var(--accent);font-family:var(--mono);font-weight:700">#${v.vehiculo_id}</span>
        <span style="text-transform:capitalize;font-weight:600">${tipoLabel}</span>
        <span style="color:var(--muted)">${v.marca} · ${v.color}</span>
        ${v.placa && v.placa !== '—' ? `<span style="font-family:var(--mono);color:var(--accent)">${v.placa}</span>` : ''}
      </span>`;

    document.getElementById("qr-scan-resultado").style.display = "block";
    document.getElementById("qr-scan-acciones").style.display  = "flex";
    mostrarMsg("msg-qr-scan", `✓ Vehículo identificado: ${tipoLabel} de ${v.conductor.nombre}`, "ok");

  } catch(e) {
    mostrarMsg("msg-qr-scan", `✗ ${e.message}`, "err");
  }
}

// reiniciarScanner definida más abajo

async function handleEntradaQR() {
  if (!_qrDatosEscaneados) return;
  const v = _qrDatosEscaneados;
  try {
    await AccesoController.registrarEntrada(v.vehiculo_id);
    mostrarMsg("msg-qr-scan",
      `✓ Entrada registrada — ${v.conductor.nombre} · vehículo #${v.vehiculo_id}`, "ok");
    cargarHistorial(); cargarKPIs(); cargarCupos();
    document.getElementById("qr-scan-acciones").style.display = "none";
  } catch(e) {
    mostrarMsg("msg-qr-scan", `✗ ${e.message}`, "err");
  }
}

async function handleSalidaQR() {
  if (!_qrDatosEscaneados) return;
  const v = _qrDatosEscaneados;
  try {
    await AccesoController.registrarSalida(v.vehiculo_id);
    mostrarMsg("msg-qr-scan",
      `✓ Salida registrada — ${v.conductor.nombre} · vehículo #${v.vehiculo_id}`, "ok");
    cargarHistorial(); cargarKPIs(); cargarCupos();
    document.getElementById("qr-scan-acciones").style.display = "none";
  } catch(e) {
    mostrarMsg("msg-qr-scan", `✗ ${e.message}`, "err");
  }
}


// ─── ACTIVAR CÁMARA EXPLÍCITO ─────────────────────────────────
async function activarCamara() {
  const btn = document.getElementById("btn-activar-camara");
  btn.textContent = "Activando...";
  btn.style.opacity = ".6";
  btn.style.pointerEvents = "none";

  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error("Tu navegador no soporta acceso a la cámara. Usa Chrome o Edge.");
    }
    if (typeof ZXing === "undefined") {
      throw new Error("Librería de escaneo no cargada. Verifica tu conexión a internet y recarga la página.");
    }

    // Mostrar área cámara antes de iniciar
    document.getElementById("qr-estado-camara").style.display = "none";
    document.getElementById("qr-camara-area").style.display   = "flex";
    document.getElementById("msg-qr-scan").className = "msg";

    // Usar ZXing directamente sobre el elemento video
    await iniciarScanner();

  } catch(e) {
    let msg = e.message;
    if (e.name === "NotAllowedError")  msg = "Permiso de cámara denegado. Haz clic en el candado de la barra de dirección y permite la cámara.";
    if (e.name === "NotFoundError")    msg = "No se encontró ninguna cámara en este dispositivo.";
    if (e.name === "NotReadableError") msg = "La cámara está siendo usada por otra aplicación.";
    mostrarMsg("msg-qr-scan", "✗ " + msg, "err");
    document.getElementById("qr-camara-area").style.display   = "none";
    document.getElementById("qr-estado-camara").style.display = "flex";
    btn.textContent = "Activar cámara";
    btn.style.opacity = "";
    btn.style.pointerEvents = "";
  }
}

// ─── PROCESAR QR MANUAL / LECTOR ─────────────────────────────
async function procesarQRManual() {
  const val = (document.getElementById("qr-manual-input").value || "").trim();
  if (!val) { mostrarMsg("msg-qr-scan", "✗ Ingresa o escanea el código QR", "err"); return; }
  document.getElementById("qr-manual-input").value = "";
  await _procesarQREscaneado(val);
  // Re-enfocar para el próximo escaneo
  setTimeout(() => {
    const inp = document.getElementById("qr-manual-input");
    if (inp) inp.focus();
  }, 200);
}

let _autoDetectTimer = null;
function autoDetectarQR(valor) {
  clearTimeout(_autoDetectTimer);
  if (!valor.trim()) return;
  _autoDetectTimer = setTimeout(() => {
    const val = (document.getElementById("qr-manual-input").value || "").trim();
    if (val && val.startsWith("PARQUEADERO:")) {
      document.getElementById("qr-manual-input").value = "";
      _procesarQREscaneado(val).then(() => {
        // Re-enfocar para el próximo escaneo
        setTimeout(() => {
          const inp = document.getElementById("qr-manual-input");
          if (inp) inp.focus();
        }, 300);
      });
    }
  }, 120);
}

function reiniciarScanner() {
  detenerScanner();
  document.getElementById("qr-scan-resultado").style.display = "none";
  document.getElementById("qr-scan-acciones").style.display  = "none";
  document.getElementById("qr-camara-area").style.display    = "none";
  document.getElementById("qr-estado-camara").style.display  = "flex";
  document.getElementById("msg-qr-scan").className = "msg";
  const inp = document.getElementById("qr-manual-input");
  if (inp) { inp.value = ""; setTimeout(() => inp.focus(), 100); }
  _qrDatosEscaneados = null;
  setTimeout(() => iniciarScanner(), 300);
}


// ─── CAPTURAR FOTO Y LEER QR ─────────────────────────────────
async function capturarFotoQR() {
  const video = document.getElementById("qr-video");
  if (!video || video.readyState < 2) {
    mostrarMsg("msg-qr-scan", "✗ La cámara aún no está lista", "err");
    return;
  }
  const c   = document.createElement("canvas");
  c.width   = video.videoWidth;
  c.height  = video.videoHeight;
  c.getContext("2d").drawImage(video, 0, 0);
  mostrarMsg("msg-qr-scan", "Procesando captura...", "ok");
  const texto = await _procesarImagenZXing(c);
  if (texto) {
    cerrarCamara();
    await _procesarQREscaneado(texto);
  } else {
    mostrarMsg("msg-qr-scan", "✗ No se detectó QR. Intenta de nuevo con mejor encuadre.", "err");
  }
}

// ─── LEER QR DESDE ARCHIVO ───────────────────────────────────
async function leerQRDesdeArchivo(input) {
  const file = input.files[0];
  if (!file) return;
  mostrarMsg("msg-qr-scan", "Procesando imagen...", "ok");
  const img = new Image();
  const url = URL.createObjectURL(file);
  img.onload = async () => {
    const c   = document.createElement("canvas");
    c.width   = img.width;
    c.height  = img.height;
    c.getContext("2d").drawImage(img, 0, 0);
    URL.revokeObjectURL(url);
    const texto = await _procesarImagenZXing(c);
    if (texto) {
      await _procesarQREscaneado(texto);
    } else {
      mostrarMsg("msg-qr-scan", "✗ No se detectó QR en la imagen.", "err");
    }
  };
  img.src = url;
}

function cerrarCamara() {
  detenerScanner();
  document.getElementById("qr-camara-area").style.display   = "none";
  document.getElementById("qr-estado-camara").style.display = "flex";
  const btn = document.getElementById("btn-activar-camara");
  if (btn) { btn.textContent = "Activar cámara"; btn.style.opacity = ""; btn.style.pointerEvents = ""; }
}

function mostrarUploadQR() {
  document.getElementById("qr-estado-camara").style.display = "none";
  document.getElementById("qr-upload-area").style.display   = "flex";
  document.getElementById("msg-qr-scan").className = "msg";
}

// ─── ARRANCAR ────────────────────────────────────────────────
initApp();