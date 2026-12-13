// ══════════════════════════════════════════════════════════════════════════
// 11FUT MANAGER — CENTRAL CLÍNICA DE FISIOTERAPIA Y ENFERMERÍA (PLAN 8 DTs)
// ══════════════════════════════════════════════════════════════════════════

import { perfil, categoriasData, autoSaveLocal, currentProfile } from './state.js';
import { guardarFirebase } from '../services/firebase.js';
import { getEntrenamientosData, registrarLesionDirecta, darAltaMedica } from './training.js';
import { mostrarToastRapido, mostrarNotificacionApp } from './config.js';
import { escapeHTML } from '../utils/security.js';

let filtroCategoriaFisio = 'TODAS';
let filtroEstadoFisio = 'TODOS'; // 'TODOS' | 'RECUPERACION' | 'LISTOS'
let busquedaFisio = '';

function obtenerCategoriasClub() {
  const todas = [
    ...(Array.isArray(perfil.categorias) ? perfil.categorias : []),
    ...Object.keys(categoriasData || {})
  ].filter(Boolean);
  return [...new Set(todas)];
}

export function recopilarLesionadosClub() {
  const cats = obtenerCategoriasClub();
  const hoyDate = new Date();
  hoyDate.setHours(0, 0, 0, 0);

  const lista = [];
  const altas = [];

  cats.forEach(cat => {
    const catObj = getEntrenamientosData(cat);
    const plantelCat = catObj.plantel || {};
    const dorsales = plantelCat.dorsales || {};
    const lesiones = catObj.lesiones || {};

    Object.entries(lesiones).forEach(([nombre, info]) => {
      if (!info) return;
      let posLabel = 'Jugador';
      if ((plantelCat.por || []).includes(nombre)) posLabel = 'Portero';
      else if ((plantelCat.def || []).includes(nombre)) posLabel = 'Defensa';
      else if ((plantelCat.med || []).includes(nombre)) posLabel = 'Mediocampista';
      else if ((plantelCat.del || []).includes(nombre)) posLabel = 'Delantero';

      const fAlta = info.fechaAltaEstimada ? new Date(info.fechaAltaEstimada + 'T00:00:00') : new Date();
      const diasRestantes = Math.ceil((fAlta - hoyDate) / (1000 * 60 * 60 * 24));
      const cumpleTiempo = diasRestantes <= 0;

      lista.push({
        nombre,
        categoria: cat,
        dorsal: dorsales[nombre] || '',
        posicion: posLabel,
        tipo: info.tipo || 'Evaluación pendiente',
        tiempo: info.tiempo || `${info.diasEstimados || 7} días`,
        diasEstimados: info.diasEstimados || 7,
        notas: info.notas || '',
        origen: info.origen || '🏋️ Entrenamiento',
        reportadoPor: info.reportadoPor || 'Cuerpo Técnico',
        fechaInicio: info.fechaInicio || '',
        fechaAltaEstimada: info.fechaAltaEstimada || '',
        diasRestantes,
        cumpleTiempo,
        bitacora: Array.isArray(info.bitacora) ? info.bitacora : []
      });
    });

    if (Array.isArray(catObj.historialAltas)) {
      catObj.historialAltas.forEach(a => altas.push({ ...a, categoria: a.categoria || cat }));
    }
  });

  lista.sort((a, b) => a.diasRestantes - b.diasRestantes);
  altas.sort((a, b) => String(b.fechaAlta || '').localeCompare(String(a.fechaAlta || '')));

  return { lesionados: lista, historialAltas: altas, categorias: cats };
}

export function renderPhysioPortal(containerOverride = null) {
  const container = containerOverride || document.getElementById('physio-portal-container');
  if (!container) return;

  const { lesionados, historialAltas, categorias } = recopilarLesionadosClub();

  const listosAlta = lesionados.filter(l => l.cumpleTiempo).length;
  const enPartido = lesionados.filter(l => String(l.origen || '').toLowerCase().includes('partido')).length;
  const enEntreno = lesionados.length - enPartido;

  const filtrados = lesionados.filter(item => {
    if (filtroCategoriaFisio !== 'TODAS' && item.categoria !== filtroCategoriaFisio) return false;
    if (filtroEstadoFisio === 'LISTOS' && !item.cumpleTiempo) return false;
    if (filtroEstadoFisio === 'RECUPERACION' && item.cumpleTiempo) return false;
    if (busquedaFisio) {
      const q = busquedaFisio.toLowerCase();
      const match = item.nombre.toLowerCase().includes(q) ||
        item.tipo.toLowerCase().includes(q) ||
        item.categoria.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  container.innerHTML = `
    <div style="padding:16px;max-width:1200px;margin:0 auto;">
      <!-- CABECERA CLÍNICA -->
      <div class="liquid-glass-card" style="padding:18px;margin-bottom:18px;border:1px solid rgba(168,85,247,0.45);background:linear-gradient(135deg,rgba(30,15,48,0.92) 0%,rgba(10,14,22,0.96) 100%);">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
          <div>
            <div style="font-size:10.5px;color:#d8b4fe;font-weight:900;letter-spacing:1.2px;text-transform:uppercase;">🏥 DEPARTAMENTO MÉDICO INSTITUCIONAL</div>
            <h2 style="margin:4px 0 2px;font-family:'Barlow Condensed',sans-serif;font-size:26px;color:#fff;letter-spacing:0.8px;">
              FISIOTERAPIA Y ENFERMERÍA — ${escapeHTML(perfil.club || '11FUT MANAGER')}
            </h2>
            <div style="font-size:12px;color:#cbd5e1;">Seguimiento clínico centralizado de lesionados en entrenamientos y partidos oficiales</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-gold" onclick="window._fisioAbrirNuevoParteModal()" style="width:auto;padding:10px 18px;font-size:12px;font-weight:900;box-shadow:0 4px 14px rgba(212,175,55,0.28);">
              <span style="font-size:15px;font-weight:900;line-height:1;">+</span> REPORTAR LESIÓN
            </button>
          </div>
        </div>
      </div>

      <!-- KPIs CLÍNICOS -->
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:18px;">
        <div class="card" style="margin:0;text-align:center;border-left:4px solid #a855f7;">
          <div style="font-size:11px;color:#cbd5e1;font-weight:700;">🏥 PACIENTES ACTIVOS</div>
          <div style="font-size:30px;font-weight:900;color:#e9d5ff;margin-top:4px;">${lesionados.length}</div>
          <div style="font-size:10.5px;color:#94a3b8;">En todas las categorías</div>
        </div>
        <div class="card" style="margin:0;text-align:center;border-left:4px solid #22c55e;">
          <div style="font-size:11px;color:#cbd5e1;font-weight:700;">🟢 PERÍODO CUMPLIDO</div>
          <div style="font-size:30px;font-weight:900;color:#4ade80;margin-top:4px;">${listosAlta}</div>
          <div style="font-size:10.5px;color:#94a3b8;">Listos para evaluar alta médica</div>
        </div>
        <div class="card" style="margin:0;text-align:center;border-left:4px solid var(--oro);">
          <div style="font-size:11px;color:#cbd5e1;font-weight:700;">⚽ ORIGEN DE LESIONES</div>
          <div style="font-size:20px;font-weight:900;color:#fff;margin-top:8px;">
            <span style="color:var(--oro);">${enPartido} Partido</span> • <span style="color:#38bdf8;">${enEntreno} Entreno</span>
          </div>
          <div style="font-size:10.5px;color:#94a3b8;">Trazabilidad automática</div>
        </div>
        <div class="card" style="margin:0;text-align:center;border-left:4px solid #38bdf8;">
          <div style="font-size:11px;color:#cbd5e1;font-weight:700;">📜 ALTAS OTORGADAS</div>
          <div style="font-size:30px;font-weight:900;color:#38bdf8;margin-top:4px;">${historialAltas.length}</div>
          <div style="font-size:10.5px;color:#94a3b8;">Jugadores reincorporados</div>
        </div>
      </div>

      <!-- FILTROS -->
      <div class="card" style="margin-bottom:16px;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;align-items:end;">
        <div>
          <label style="font-size:10.5px;color:var(--oro);font-weight:800;display:block;margin-bottom:4px;">⚽ Filtrar por Categoría:</label>
          <select id="fisio-filter-cat" onchange="window._fisioCambiarFiltroCat(this.value)" style="margin-bottom:0;">
            <option value="TODAS" ${filtroCategoriaFisio === 'TODAS' ? 'selected' : ''}>🌐 Todas las Categorías (${lesionados.length})</option>
            ${categorias.map(c => {
              const cnt = lesionados.filter(x => x.categoria === c).length;
              return `<option value="${escapeHTML(c)}" ${filtroCategoriaFisio === c ? 'selected' : ''}>⚽ ${escapeHTML(c)} (${cnt})</option>`;
            }).join('')}
          </select>
        </div>
        <div>
          <label style="font-size:10.5px;color:#d8b4fe;font-weight:800;display:block;margin-bottom:4px;">🩺 Estado de Recuperación:</label>
          <select id="fisio-filter-estado" onchange="window._fisioCambiarFiltroEstado(this.value)" style="margin-bottom:0;">
            <option value="TODOS" ${filtroEstadoFisio === 'TODOS' ? 'selected' : ''}>Todos los pacientes</option>
            <option value="RECUPERACION" ${filtroEstadoFisio === 'RECUPERACION' ? 'selected' : ''}>⏳ En reposo / tratamiento</option>
            <option value="LISTOS" ${filtroEstadoFisio === 'LISTOS' ? 'selected' : ''}>🟢 Período cumplido (Listos para alta)</option>
          </select>
        </div>
        <div>
          <label style="font-size:10.5px;color:#94a3b8;font-weight:800;display:block;margin-bottom:4px;">🔍 Buscar Jugador o Diagnóstico:</label>
          <input type="text" id="fisio-search-input" value="${escapeHTML(busquedaFisio)}" placeholder="Nombre, lesión o categoría..." oninput="window._fisioBuscar(this.value)" style="margin-bottom:0;">
        </div>
      </div>

      <!-- LISTADO CLÍNICO DE JUGADORES LESIONADOS -->
      <div class="card" style="margin-bottom:18px;">
        <div class="card-title" style="color:#e9d5ff;">🩺 JUGADORES EN ENFERMERÍA Y TRATAMIENTO (${filtrados.length})</div>
        ${filtrados.length === 0 ? `
          <div style="text-align:center;padding:32px 16px;color:#4ade80;font-weight:700;font-size:14px;">
            🟢 Sin jugadores lesionados para los filtros seleccionados. ¡Plantel disponible al 100%!
          </div>
        ` : `
          <div style="display:flex;flex-direction:column;gap:12px;">
            ${filtrados.map((item, idx) => {
              const encCat = encodeURIComponent(item.categoria);
              const encNom = encodeURIComponent(item.nombre);
              const inputId = `fisio-evo-input-${idx}`;
              return `
                <div style="background:linear-gradient(145deg,#150f21 0%,#0d111a 100%);border:1px solid ${item.cumpleTiempo ? '#22c55e' : 'rgba(168,85,247,0.45)'};border-radius:12px;padding:14px;">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:10px;">
                    <div>
                      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                        <span style="font-family:'Barlow Condensed',sans-serif;font-size:20px;font-weight:900;color:#fff;">
                          🏥 ${item.dorsal ? `#${escapeHTML(String(item.dorsal))} ` : ''}${escapeHTML(item.nombre)}
                        </span>
                        <span style="background:rgba(212,175,55,0.16);color:var(--oro);border:1px solid rgba(212,175,55,0.4);padding:2px 8px;border-radius:8px;font-size:10.5px;font-weight:900;">⚽ ${escapeHTML(item.categoria)}</span>
                        <span style="background:rgba(148,163,184,0.14);color:#cbd5e1;padding:2px 8px;border-radius:8px;font-size:10px;font-weight:700;">${escapeHTML(item.posicion)}</span>
                        <span style="background:rgba(168,85,247,0.2);color:#f0abfc;padding:2px 8px;border-radius:8px;font-size:10px;font-weight:800;">${escapeHTML(item.origen)}</span>
                      </div>
                      <div style="font-size:12.5px;color:#e9d5ff;margin-top:6px;">
                        <strong>Diagnóstico:</strong> ${escapeHTML(item.tipo)} • <strong>Reposo estimado:</strong> ${escapeHTML(item.tiempo)}
                      </div>
                      <div style="font-size:11px;color:#94a3b8;margin-top:3px;">
                        📅 Ingreso: ${escapeHTML(item.fechaInicio || 'Reciente')} • Alta prevista: <strong>${escapeHTML(item.fechaAltaEstimada || '--')}</strong> • Reportado por: ${escapeHTML(item.reportadoPor)}
                      </div>
                      ${item.notas ? `<div style="font-size:11.5px;color:#cbd5e1;margin-top:6px;background:rgba(255,255,255,0.04);padding:6px 10px;border-radius:6px;">📝 <strong>Nota inicial:</strong> ${escapeHTML(item.notas)}</div>` : ''}
                    </div>

                    <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px;">
                      ${item.cumpleTiempo
                        ? `<span style="background:rgba(34,197,94,0.18);color:#4ade80;border:1px solid rgba(34,197,94,0.45);padding:4px 10px;border-radius:8px;font-size:11px;font-weight:900;">✅ Tiempo de reposo cumplido</span>`
                        : `<span style="background:rgba(212,175,55,0.15);color:var(--oro);border:1px solid rgba(212,175,55,0.35);padding:4px 10px;border-radius:8px;font-size:11px;font-weight:900;">⏳ Faltan ${item.diasRestantes} día${item.diasRestantes === 1 ? '' : 's'}</span>`
                      }
                      <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        <button type="button" class="btn btn-gray" onclick="window._fisioEditarDiagnostico('${encCat}', '${encNom}')" style="width:auto;padding:6px 10px;font-size:11px;">✏️ Actualizar Parte</button>
                        <button type="button" class="btn" onclick="window._fisioOtorgarAlta('${encCat}', '${encNom}')" style="width:auto;padding:6px 12px;font-size:11px;font-weight:900;background:${item.cumpleTiempo ? '#22c55e' : '#334155'};color:${item.cumpleTiempo ? '#000' : '#f1f5f9'};">
                          ${item.cumpleTiempo ? '🟢 DAR ALTA MÉDICA' : '⚠️ Alta Anticipada'}
                        </button>
                      </div>
                    </div>
                  </div>

                  <!-- BITÁCORA DE SESIONES DE FISIOTERAPIA Y EVOLUCIÓN -->
                  <div style="border-top:1px dashed rgba(168,85,247,0.3);padding-top:10px;margin-top:8px;">
                    <div style="font-size:10.5px;font-weight:900;color:#d8b4fe;margin-bottom:6px;">💆‍♂️ BITÁCORA DE FISIOTERAPIA Y EVOLUCIÓN (${item.bitacora.length})</div>
                    ${item.bitacora.length > 0 ? `
                      <div style="display:flex;flex-direction:column;gap:4px;margin-bottom:8px;max-height:130px;overflow-y:auto;">
                        ${item.bitacora.map(b => `
                          <div style="font-size:11px;background:rgba(15,23,42,0.75);border-left:2.5px solid #a855f7;padding:5px 9px;border-radius:4px;color:#e2e8f0;">
                            <span style="color:#c084fc;font-weight:800;">[${escapeHTML(b.fecha || '')} • ${escapeHTML(b.autor || 'Fisio')}]</span> ${escapeHTML(b.texto || '')}
                          </div>
                        `).join('')}
                      </div>
                    ` : `<div style="font-size:11px;color:#64748b;margin-bottom:8px;">Sin notas de evolución registradas todavía.</div>`}

                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                      <input type="text" id="${inputId}" placeholder="Registrar sesión de terapia, evolución, ejercicios de readaptación..." style="flex:1;min-width:200px;margin-bottom:0;font-size:11.5px;padding:7px 10px;background:#090c13;">
                      <button type="button" class="btn" onclick="window._fisioGuardarEvolucion('${encCat}', '${encNom}', '${inputId}')" style="width:auto;padding:7px 12px;font-size:11px;font-weight:800;background:rgba(168,85,247,0.22);border:1px solid #a855f7;color:#f3e8ff;">+ Guardar Evolución</button>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>

      <!-- HISTORIAL RECIENTE DE ALTAS MÉDICAS -->
      <div class="card">
        <div class="card-title" style="color:#38bdf8;">📜 HISTORIAL RECIENTE DE ALTAS MÉDICAS (${historialAltas.length})</div>
        ${historialAltas.length === 0 ? `
          <div style="font-size:12px;color:#64748b;text-align:center;padding:12px;">Aún no hay altas médicas registradas en el historial.</div>
        ` : `
          <div style="display:flex;flex-direction:column;gap:6px;max-height:220px;overflow-y:auto;">
            ${historialAltas.slice(0, 15).map(a => `
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;background:#0d121c;border:1px solid #1e293b;border-radius:8px;padding:8px 12px;font-size:12px;">
                <div>
                  <strong style="color:#4ade80;">🟢 ${escapeHTML(a.nombre)}</strong>
                  <span style="color:var(--oro);font-weight:700;margin-left:6px;">(${escapeHTML(a.categoria)})</span>
                  <span style="color:#cbd5e1;"> — ${escapeHTML(a.tipo || 'Recuperado')}</span>
                </div>
                <div style="font-size:11px;color:#94a3b8;">
                  Alta: <strong>${escapeHTML(a.fechaAlta || '')}</strong> • Por: ${escapeHTML(a.autorAlta || 'Fisioterapia')}
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    </div>
  `;
}

window._fisioCambiarFiltroCat = (val) => {
  filtroCategoriaFisio = val || 'TODAS';
  renderPhysioPortal();
};

window._fisioCambiarFiltroEstado = (val) => {
  filtroEstadoFisio = val || 'TODOS';
  renderPhysioPortal();
};

window._fisioBuscar = (val) => {
  busquedaFisio = val || '';
  renderPhysioPortal();
};

window._fisioGuardarEvolucion = async (encCat, encNom, inputId) => {
  const cat = decodeURIComponent(encCat || '');
  const nombre = decodeURIComponent(encNom || '');
  const inp = document.getElementById(inputId);
  const texto = inp ? inp.value.trim() : '';
  if (!texto) {
    mostrarToastRapido('Nota Vacía', 'Escribe la evolución o sesión realizada antes de guardar.', false);
    return;
  }

  const catObj = getEntrenamientosData(cat);
  if (!catObj.lesiones || !catObj.lesiones[nombre]) return;
  if (!Array.isArray(catObj.lesiones[nombre].bitacora)) {
    catObj.lesiones[nombre].bitacora = [];
  }

  catObj.lesiones[nombre].bitacora.push({
    fecha: new Date().toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' }),
    autor: (currentProfile && currentProfile.nombre) || 'Fisioterapia',
    texto
  });

  autoSaveLocal();
  await guardarFirebase();
  renderPhysioPortal();
  mostrarToastRapido('Evolución Guardada', `💆‍♂️ Se actualizó la historia clínica de ${nombre}.`);
};

window._fisioOtorgarAlta = (encCat, encNom) => {
  const cat = decodeURIComponent(encCat || '');
  const nombre = decodeURIComponent(encNom || '');
  darAltaMedica(nombre, false, cat);
};

window._fisioEditarDiagnostico = (encCat, encNom) => {
  const cat = decodeURIComponent(encCat || '');
  const nombre = decodeURIComponent(encNom || '');
  const catObj = getEntrenamientosData(cat);
  const info = (catObj.lesiones && catObj.lesiones[nombre]) || {};

  const modal = document.getElementById('modal');
  const modalContent = document.getElementById('modal-content');
  if (!modal || !modalContent) return;

  modalContent.innerHTML = `
    <div class="modal-title" style="color:#e9d5ff;">✏️ ACTUALIZAR PARTE MÉDICO — ${escapeHTML(nombre)} (${escapeHTML(cat)})</div>
    <div class="card" style="margin:0;">
      <label style="font-size:11px;color:var(--oro);font-weight:800;display:block;margin-bottom:4px;">🩺 Diagnóstico / Tipo de Lesión:</label>
      <input type="text" id="fisio-edit-tipo" value="${escapeHTML(info.tipo || '')}" style="margin-bottom:10px;">

      <label style="font-size:11px;color:var(--oro);font-weight:800;display:block;margin-bottom:4px;">📅 Días Totales Estimados de Baja (desde ${escapeHTML(info.fechaInicio || 'hoy')}):</label>
      <input type="number" id="fisio-edit-dias" value="${escapeHTML(String(info.diasEstimados || 7))}" min="1" max="365" style="margin-bottom:10px;">

      <label style="font-size:11px;color:#aaa;font-weight:700;display:block;margin-bottom:4px;">📝 Indicaciones / Tratamiento:</label>
      <textarea id="fisio-edit-notas" rows="3" style="margin-bottom:12px;">${escapeHTML(info.notas || '')}</textarea>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <button type="button" class="btn btn-green" onclick="window._fisioConfirmarEdicion('${encodeURIComponent(cat)}', '${encodeURIComponent(nombre)}')">💾 GUARDAR</button>
        <button type="button" class="btn btn-gray" onclick="document.getElementById('modal').style.display='none'">CANCELAR</button>
      </div>
    </div>
  `;
  modal.style.display = 'flex';
};

window._fisioConfirmarEdicion = async (encCat, encNom) => {
  const cat = decodeURIComponent(encCat || '');
  const nombre = decodeURIComponent(encNom || '');
  const catObj = getEntrenamientosData(cat);
  const prev = (catObj.lesiones && catObj.lesiones[nombre]) || {};

  const tipo = (document.getElementById('fisio-edit-tipo')?.value || '').trim() || 'En evaluación';
  const dias = Math.max(1, parseInt(document.getElementById('fisio-edit-dias')?.value, 10) || 7);
  const notas = (document.getElementById('fisio-edit-notas')?.value || '').trim();

  registrarLesionDirecta({
    nombre,
    categoria: cat,
    tipo,
    diasEstimados: dias,
    notas,
    origen: prev.origen || '🏥 Fisioterapia',
    reportadoPor: prev.reportadoPor,
    fechaInicio: prev.fechaInicio
  });

  document.getElementById('modal').style.display = 'none';
  autoSaveLocal();
  await guardarFirebase();
  renderPhysioPortal();
  if (typeof window._refrescarVistasMedicasYAdmin === 'function') {
    window._refrescarVistasMedicasYAdmin();
  }
  mostrarToastRapido('Parte Actualizado', `✅ Diagnóstico de ${nombre} actualizado.`);
};

window._fisioAbrirNuevoParteModal = (catPreseleccionada = '') => {
  const cats = obtenerCategoriasClub();
  if (!cats.length) {
    mostrarNotificacionApp('Sin Categorías', 'El club aún no tiene categorías registradas.', false);
    return;
  }
  const catInicial = (catPreseleccionada && cats.includes(catPreseleccionada)) ? catPreseleccionada : cats[0];

  const modal = document.getElementById('modal');
  const modalContent = document.getElementById('modal-content');
  if (!modal || !modalContent) return;

  const construirOpcionesJugadores = (catName) => {
    const p = getEntrenamientosData(catName).plantel || {};
    const jugs = [...new Set([...(p.por || []), ...(p.def || []), ...(p.med || []), ...(p.del || [])])].filter(Boolean);
    if (!jugs.length) return `<option value="">Sin jugadores en ${escapeHTML(catName)}</option>`;
    return jugs.map(n => `<option value="${escapeHTML(n)}">${escapeHTML(n)}</option>`).join('');
  };

  window._fisioCambiarCatNuevoParte = (nuevaCat) => {
    const selJug = document.getElementById('fisio-new-jugador');
    if (selJug) selJug.innerHTML = construirOpcionesJugadores(nuevaCat);
  };

  modalContent.innerHTML = `
    <div class="modal-title" style="color:var(--oro);">🩺 REPORTAR LESIÓN DE JUGADOR</div>
    <div class="card" style="margin:0;">
      <label style="font-size:11px;color:var(--oro);font-weight:800;display:block;margin-bottom:4px;">⚽ Categoría:</label>
      <select id="fisio-new-cat" onchange="window._fisioCambiarCatNuevoParte(this.value)" style="margin-bottom:10px;">
        ${cats.map(c => `<option value="${escapeHTML(c)}" ${c === catInicial ? 'selected' : ''}>⚽ ${escapeHTML(c)}</option>`).join('')}
      </select>

      <label style="font-size:11px;color:var(--oro);font-weight:800;display:block;margin-bottom:4px;">👤 Jugador:</label>
      <select id="fisio-new-jugador" style="margin-bottom:10px;">
        ${construirOpcionesJugadores(catInicial)}
      </select>

      <div style="display:grid;grid-template-columns:1.3fr 1fr;gap:8px;margin-bottom:10px;">
        <div>
          <label style="font-size:11px;color:#aaa;font-weight:700;display:block;margin-bottom:4px;">📍 Origen:</label>
          <select id="fisio-new-origen" style="margin-bottom:0;">
            <option value="🏥 Evaluación Fisioterapia">🏥 Evaluación Fisioterapia</option>
            <option value="🏋️ Entrenamiento">🏋️ Entrenamiento</option>
            <option value="⚽ Partido Oficial">⚽ Partido Oficial</option>
          </select>
        </div>
        <div>
          <label style="font-size:11px;color:#aaa;font-weight:700;display:block;margin-bottom:4px;">📅 Días estimados:</label>
          <input type="number" id="fisio-new-dias" value="7" min="1" max="365" style="margin-bottom:0;">
        </div>
      </div>

      <label style="font-size:11px;color:#aaa;font-weight:700;display:block;margin-bottom:4px;">🩺 Diagnóstico / Lesión:</label>
      <input type="text" id="fisio-new-tipo" placeholder="ej. Distensión muscular grado I, Esguince..." style="margin-bottom:10px;">

      <label style="font-size:11px;color:#aaa;font-weight:700;display:block;margin-bottom:4px;">📝 Notas clínicas / Tratamiento:</label>
      <textarea id="fisio-new-notas" rows="3" placeholder="Indicaciones de reposo, crioterapia, sesiones..." style="margin-bottom:12px;"></textarea>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <button type="button" class="btn btn-gold" style="font-weight:900;" onclick="window._fisioGuardarNuevoParte()">🩺 GUARDAR REPORTE CLÍNICO</button>
        <button type="button" class="btn btn-gray" onclick="document.getElementById('modal').style.display='none'">CANCELAR</button>
      </div>
    </div>
  `;
  modal.style.display = 'flex';
};

window._fisioGuardarNuevoParte = async () => {
  const cat = document.getElementById('fisio-new-cat')?.value || '';
  const nombre = (document.getElementById('fisio-new-jugador')?.value || '').trim();
  if (!cat || !nombre) {
    mostrarNotificacionApp('Datos Incompletos', 'Selecciona una categoría con jugadores registrados.', false);
    return;
  }
  const origen = document.getElementById('fisio-new-origen')?.value || '🏥 Evaluación Fisioterapia';
  const dias = Math.max(1, parseInt(document.getElementById('fisio-new-dias')?.value, 10) || 7);
  const tipo = (document.getElementById('fisio-new-tipo')?.value || '').trim() || 'Evaluación fisioterapéutica';
  const notas = (document.getElementById('fisio-new-notas')?.value || '').trim();

  registrarLesionDirecta({
    nombre,
    categoria: cat,
    tipo,
    diasEstimados: dias,
    notas,
    origen
  });

  document.getElementById('modal').style.display = 'none';
  autoSaveLocal();
  await guardarFirebase();
  renderPhysioPortal();
  if (typeof window._refrescarVistasMedicasYAdmin === 'function') {
    window._refrescarVistasMedicasYAdmin();
  }
  mostrarNotificacionApp('Parte Médico Registrado', `🏥 ${nombre} (${cat}) ingresado a Enfermería.`);
};
