// ══════════════════════════════════════════════════════════════════════════
// 11FUT MANAGER - PORTAL ESPECIALIZADO DEL PREPARADOR DE PORTEROS
// Supervisión transversal de guardametas en todas las categorías del club
// ══════════════════════════════════════════════════════════════════════════

import { perfil, categoriasData, autoSaveLocal } from './state.js';
import { guardarFirebase } from '../services/firebase.js';
import { mostrarNotificacionApp, mostrarToastRapido } from './config.js';
import { escapeHTML } from '../utils/security.js';
import { EJERCICIOS_DB } from './training.js';

let _gkCatFilter = 'TODAS';
let _gkSearch = '';

function _obtenerCategoriasClub() {
  const cats = new Set();
  if (Array.isArray(perfil.categorias)) {
    perfil.categorias.forEach(c => { if (c && String(c).trim()) cats.add(String(c).trim()); });
  }
  Object.keys(categoriasData || {}).forEach(c => {
    if (c && String(c).trim()) cats.add(String(c).trim());
  });
  return Array.from(cats);
}

export function recopilarPorterosGlobales() {
  const cats = _obtenerCategoriasClub();
  const porteros = [];

  cats.forEach(cat => {
    const cData = categoriasData[cat] || {};
    const porList = Array.isArray(cData.plantel && cData.plantel.por) ? cData.plantel.por : [];
    const statsMap = cData.stats || {};
    const lesionesMap = cData.lesiones || {};
    const notasMap = cData.gkNotas || {};

    porList.forEach(p => {
      const nombre = typeof p === 'string' ? p : (p && p.nombre) || '';
      if (!nombre) return;
      const dorsal = typeof p === 'object' && p.dorsal ? p.dorsal : '';
      const st = statsMap[nombre] || {};
      const pj = Number(st.pj || 0);
      const mj = Number(st.mj || 0);
      const gr = Number(st.gr || st.golesRecibidos || 0);
      const rr = Number(st.rr || st.rematesRecibidos || 0);
      const atajadas = Math.max(0, rr - gr);
      const pctAtajadas = rr > 0 ? Math.round((atajadas / rr) * 100) : (pj > 0 && gr === 0 ? 100 : 0);
      const vallasInvictas = Number(st.vi || st.vallasInvictas || 0);
      const lesion = lesionesMap[nombre] || null;
      const notaObj = notasMap[nombre] || null;

      porteros.push({
        nombre,
        dorsal,
        categoria: cat,
        pj,
        mj,
        gr,
        rr,
        atajadas,
        pctAtajadas,
        vallasInvictas,
        lesionado: Boolean(lesion),
        lesionTipo: lesion ? (lesion.tipo || 'Lesión activa') : '',
        nota: notaObj ? (notaObj.texto || '') : '',
        notaFecha: notaObj ? (notaObj.fecha || '') : '',
        evaluacion: notaObj ? (notaObj.evaluacion || 'Estándar') : 'Sin evaluar'
      });
    });
  });

  return { cats, porteros };
}

export function renderGkCoachPortal(container) {
  const target = container || document.getElementById('gk-portal-container');
  if (!target) return;

  const { cats, porteros } = recopilarPorterosGlobales();
  const q = _gkSearch.trim().toLowerCase();
  const filtrados = porteros.filter(gk => {
    if (_gkCatFilter !== 'TODAS' && gk.categoria !== _gkCatFilter) return false;
    if (q && !gk.nombre.toLowerCase().includes(q) && !gk.categoria.toLowerCase().includes(q) && !String(gk.dorsal).includes(q)) return false;
    return true;
  });

  const totalGks = porteros.length;
  const gksLesionados = porteros.filter(g => g.lesionado).length;
  const gksActivos = Math.max(0, totalGks - gksLesionados);
  const totalVallas = porteros.reduce((acc, g) => acc + g.vallasInvictas, 0);

  const gkDrills = (EJERCICIOS_DB || []).filter(d => d.cat === 'porteros');
  const sesionesGk = Array.isArray(perfil.gkSesiones) ? perfil.gkSesiones : [];

  target.innerHTML = `
    <div style="padding:14px 16px;max-width:1280px;margin:0 auto;">
      <div style="background:linear-gradient(135deg, rgba(14,165,233,0.18) 0%, rgba(15,23,42,0.95) 100%);border:1px solid rgba(56,189,248,0.45);border-radius:16px;padding:18px;margin-bottom:18px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
        <div>
          <div style="font-size:11px;font-weight:900;color:#38bdf8;letter-spacing:1.2px;text-transform:uppercase;">🧤 DEPARTAMENTO DE GUARDAMETAS</div>
          <h2 style="font-family:'Barlow Condensed',sans-serif;font-size:26px;font-weight:900;color:#fff;margin:4px 0;">PORTAL DEL PREPARADOR DE PORTEROS</h2>
          <div style="font-size:12px;color:#94a3b8;">Supervisión transversal de arqueros, métricas de portería, evaluaciones técnicas privadas y ejercicios específicos.</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-blue" onclick="window._gkAbrirModalSesion()" style="width:auto;padding:9px 14px;font-size:12px;font-weight:900;">📅 PLANIFICAR SESIÓN PORTEROS</button>
        </div>
      </div>

      <!-- KPIs -->
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-bottom:18px;">
        <div class="card" style="padding:14px;margin:0;border-color:rgba(56,189,248,0.35);">
          <div style="font-size:11px;color:#94a3b8;font-weight:800;">🧤 PORTEROS EN EL CLUB</div>
          <div style="font-family:'Barlow Condensed',sans-serif;font-size:28px;font-weight:900;color:#38bdf8;margin-top:4px;">${totalGks}</div>
        </div>
        <div class="card" style="padding:14px;margin:0;border-color:rgba(34,197,94,0.35);">
          <div style="font-size:11px;color:#94a3b8;font-weight:800;">✅ DISPONIBLES</div>
          <div style="font-family:'Barlow Condensed',sans-serif;font-size:28px;font-weight:900;color:#4ade80;margin-top:4px;">${gksActivos}</div>
        </div>
        <div class="card" style="padding:14px;margin:0;border-color:rgba(239,68,68,0.35);">
          <div style="font-size:11px;color:#94a3b8;font-weight:800;">🏥 ENFERMERÍA</div>
          <div style="font-family:'Barlow Condensed',sans-serif;font-size:28px;font-weight:900;color:#f87171;margin-top:4px;">${gksLesionados}</div>
        </div>
        <div class="card" style="padding:14px;margin:0;border-color:rgba(212,175,55,0.35);">
          <div style="font-size:11px;color:#94a3b8;font-weight:800;">🛡️ VALLAS INVICTAS</div>
          <div style="font-family:'Barlow Condensed',sans-serif;font-size:28px;font-weight:900;color:var(--oro);margin-top:4px;">${totalVallas}</div>
        </div>
      </div>

      <!-- FILTROS Y TABLA DE PORTEROS -->
      <div class="card" style="margin-bottom:18px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
          <div class="card-title" style="margin:0;">🧤 PLANTILLA TRANSVERSAL DE GUARDAMETAS (${filtrados.length})</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <input type="text" value="${escapeHTML(_gkSearch)}" placeholder="Buscar portero..." oninput="window._gkSetSearch(this.value)" style="width:180px;margin:0;padding:6px 10px;font-size:12px;">
            <select onchange="window._gkSetCatFilter(this.value)" style="width:auto;margin:0;padding:6px 10px;font-size:12px;">
              <option value="TODAS" ${_gkCatFilter === 'TODAS' ? 'selected' : ''}>🌐 Todas las Categorías</option>
              ${cats.map(c => `<option value="${escapeHTML(c)}" ${_gkCatFilter === c ? 'selected' : ''}>⚽ ${escapeHTML(c)}</option>`).join('')}
            </select>
          </div>
        </div>

        ${filtrados.length === 0 ? `
          <div style="text-align:center;padding:28px;color:#64748b;font-size:13px;">No hay porteros registrados en las categorías seleccionadas.</div>
        ` : `
          <div style="overflow-x:auto;">
            <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
              <thead>
                <tr style="background:#0f172a;color:#38bdf8;text-align:left;border-bottom:1px solid #1e293b;">
                  <th style="padding:9px;">Guardameta</th>
                  <th style="padding:9px;">Categoría</th>
                  <th style="padding:9px;">PJ / MJ</th>
                  <th style="padding:9px;">G. Recibidos</th>
                  <th style="padding:9px;">Remates / % Ataj.</th>
                  <th style="padding:9px;">Vallas Inv.</th>
                  <th style="padding:9px;">Nota Técnica Privada</th>
                  <th style="padding:9px;text-align:right;">Acción</th>
                </tr>
              </thead>
              <tbody>
                ${filtrados.map(g => {
                  const encCat = encodeURIComponent(g.categoria);
                  const encNom = encodeURIComponent(g.nombre);
                  return `
                    <tr style="border-bottom:1px solid #1e293b;">
                      <td style="padding:9px;font-weight:800;color:#fff;">
                        ${g.dorsal ? `<span style="color:var(--oro);">#${escapeHTML(String(g.dorsal))}</span> ` : ''}${escapeHTML(g.nombre)}
                        ${g.lesionado ? `<span style="display:inline-block;margin-left:6px;font-size:10px;background:rgba(239,68,68,0.2);color:#fca5a5;border:1px solid rgba(239,68,68,0.45);padding:1px 6px;border-radius:8px;font-weight:900;">🏥 ${escapeHTML(g.lesionTipo)}</span>` : ''}
                      </td>
                      <td style="padding:9px;color:#cbd5e1;font-weight:700;">⚽ ${escapeHTML(g.categoria)}</td>
                      <td style="padding:9px;color:#94a3b8;">${g.pj} PJ (${g.mj}')</td>
                      <td style="padding:9px;color:#f87171;font-weight:800;">${g.gr}</td>
                      <td style="padding:9px;">
                        <span style="color:#cbd5e1;">${g.rr} rem.</span>
                        <span style="margin-left:4px;font-weight:900;color:${g.pctAtajadas >= 75 ? '#4ade80' : (g.pctAtajadas >= 55 ? '#fbbf24' : '#f87171')};">(${g.pctAtajadas}%)</span>
                      </td>
                      <td style="padding:9px;color:var(--oro);font-weight:900;">${g.vallasInvictas}</td>
                      <td style="padding:9px;max-width:240px;">
                        <div style="font-size:10.5px;font-weight:800;color:#7dd3fc;">${escapeHTML(g.evaluacion)}</div>
                        <div style="font-size:11px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHTML(g.nota || 'Sin observaciones privadas')}</div>
                      </td>
                      <td style="padding:9px;text-align:right;">
                        <button type="button" class="btn btn-gray" onclick="window._gkAbrirNotaModal('${encCat}','${encNom}')" style="width:auto;padding:5px 10px;font-size:11px;">📝 Evaluar</button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>

      <!-- PLANIFICADOR Y BATERÍA DE EJERCICIOS ESPECÍFICOS DE PORTEROS -->
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;">
        <div class="card">
          <div class="card-title">📅 SESIONES ESPECÍFICAS DE PORTEROS (${sesionesGk.length})</div>
          ${sesionesGk.length === 0 ? `
            <div style="color:#64748b;font-size:12px;padding:16px 0;">Aún no has registrado sesiones de portería. Usa el botón superior para planificar microciclos específicos.</div>
          ` : sesionesGk.map((s, idx) => `
            <div style="background:#0f172a;border:1px solid #1e293b;border-radius:10px;padding:10px 12px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
              <div>
                <div style="font-size:12.5px;font-weight:900;color:#38bdf8;">${escapeHTML(s.titulo || 'Sesión Porteros')} <span style="color:#94a3b8;font-weight:600;">(${escapeHTML(s.fecha || '')})</span></div>
                <div style="font-size:11px;color:#cbd5e1;margin-top:3px;">${escapeHTML(s.foco || '')}</div>
              </div>
              <button type="button" onclick="window._gkEliminarSesion(${idx})" style="background:none;border:none;color:#f87171;cursor:pointer;font-size:13px;" title="Eliminar sesión">🗑️</button>
            </div>
          `).join('')}
        </div>

        <div class="card">
          <div class="card-title">📚 BATERÍA TÉCNICA DE PORTEROS (${gkDrills.length})</div>
          <div style="display:flex;flex-direction:column;gap:8px;max-height:360px;overflow-y:auto;">
            ${gkDrills.map(d => `
              <div style="background:#0d121c;border:1px solid rgba(56,189,248,0.28);border-radius:10px;padding:10px 12px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <span style="font-size:12.5px;font-weight:900;color:#fff;">🧤 ${escapeHTML(d.title)}</span>
                  <span style="font-size:10px;background:rgba(56,189,248,0.18);color:#7dd3fc;padding:2px 7px;border-radius:8px;font-weight:800;white-space:nowrap;">${escapeHTML(d.dur || '15 min')}</span>
                </div>
                <div style="font-size:11px;color:#94a3b8;margin-top:4px;line-height:1.4;">${escapeHTML(d.desc)}</div>
                <div style="font-size:10px;color:#38bdf8;margin-top:4px;font-weight:700;">${escapeHTML(d.materials || '')}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
}

window._gkSetCatFilter = (val) => {
  _gkCatFilter = val || 'TODAS';
  renderGkCoachPortal();
};

window._gkSetSearch = (val) => {
  _gkSearch = val || '';
  renderGkCoachPortal();
};

window._gkAbrirNotaModal = (encCat, encNom) => {
  const cat = decodeURIComponent(encCat);
  const nom = decodeURIComponent(encNom);
  const cData = categoriasData[cat] || {};
  const actual = (cData.gkNotas && cData.gkNotas[nom]) || { evaluacion: 'Óptimo', texto: '' };

  let modal = document.getElementById('modal-gk-nota');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal-gk-nota';
    modal.className = 'modal-overlay';
    modal.style.zIndex = '10040';
    document.body.appendChild(modal);
  }
  modal.style.display = 'flex';
  modal.innerHTML = `
    <div class="modal-body" style="max-width:460px;width:92%;padding:20px;border:1px solid rgba(56,189,248,0.5);">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <h3 style="font-family:'Barlow Condensed',sans-serif;font-size:20px;font-weight:900;color:#38bdf8;margin:0;">🧤 EVALUACIÓN PRIVADA: ${escapeHTML(nom)}</h3>
        <button type="button" onclick="document.getElementById('modal-gk-nota').style.display='none'" style="background:none;border:none;color:#aaa;font-size:18px;cursor:pointer;">❌</button>
      </div>
      <div style="font-size:11px;color:#94a3b8;margin-bottom:10px;">Categoría: <strong>${escapeHTML(cat)}</strong> • Solo visible para Preparador de Porteros y Dirección Deportiva.</div>
      <label style="font-size:11.5px;color:#cbd5e1;font-weight:700;">Estado / Nivel Técnico:</label>
      <select id="gk-nota-eval" style="margin-bottom:10px;">
        <option value="Sobresaliente" ${actual.evaluacion === 'Sobresaliente' ? 'selected' : ''}>⭐ Sobresaliente</option>
        <option value="Óptimo" ${actual.evaluacion === 'Óptimo' ? 'selected' : ''}>✅ Óptimo / En progreso</option>
        <option value="A reforzar" ${actual.evaluacion === 'A reforzar' ? 'selected' : ''}>🔧 A reforzar (técnica/táctica)</option>
        <option value="Readaptación" ${actual.evaluacion === 'Readaptación' ? 'selected' : ''}>🏥 En readaptación</option>
      </select>
      <label style="font-size:11.5px;color:#cbd5e1;font-weight:700;">Observaciones Técnicas Privadas (blocaje, juego aéreo, pies, 1v1):</label>
      <textarea id="gk-nota-texto" rows="4" placeholder="Anota correcciones específicas o seguimiento semanal..." style="width:100%;margin-bottom:14px;">${escapeHTML(actual.texto || '')}</textarea>
      <button type="button" class="btn btn-blue" onclick="window._gkGuardarNota('${encCat}','${encNom}')" style="font-weight:900;">💾 GUARDAR EVALUACIÓN PRIVADA</button>
    </div>
  `;
};

window._gkGuardarNota = async (encCat, encNom) => {
  const cat = decodeURIComponent(encCat);
  const nom = decodeURIComponent(encNom);
  const evaluacion = document.getElementById('gk-nota-eval')?.value || 'Óptimo';
  const texto = (document.getElementById('gk-nota-texto')?.value || '').trim();

  if (!categoriasData[cat]) return;
  if (!categoriasData[cat].gkNotas) categoriasData[cat].gkNotas = {};
  categoriasData[cat].gkNotas[nom] = {
    evaluacion,
    texto,
    fecha: new Date().toISOString().slice(0, 10)
  };

  autoSaveLocal();
  await guardarFirebase();
  const modal = document.getElementById('modal-gk-nota');
  if (modal) modal.style.display = 'none';
  renderGkCoachPortal();
  mostrarToastRapido('Evaluación Guardada', `🧤 Nota privada de ${nom} actualizada.`);
};

window._gkAbrirModalSesion = () => {
  let modal = document.getElementById('modal-gk-sesion');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal-gk-sesion';
    modal.className = 'modal-overlay';
    modal.style.zIndex = '10040';
    document.body.appendChild(modal);
  }
  modal.style.display = 'flex';
  modal.innerHTML = `
    <div class="modal-body" style="max-width:440px;width:92%;padding:20px;border:1px solid rgba(56,189,248,0.5);">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <h3 style="font-family:'Barlow Condensed',sans-serif;font-size:20px;font-weight:900;color:#38bdf8;margin:0;">📅 NUEVA SESIÓN DE PORTEROS</h3>
        <button type="button" onclick="document.getElementById('modal-gk-sesion').style.display='none'" style="background:none;border:none;color:#aaa;font-size:18px;cursor:pointer;">❌</button>
      </div>
      <label style="font-size:11.5px;color:#cbd5e1;font-weight:700;">Título / Microciclo:</label>
      <input type="text" id="gk-ses-titulo" placeholder="Ej. Blocaje + Juego Aéreo Sub-14/16" style="margin-bottom:10px;">
      <label style="font-size:11.5px;color:#cbd5e1;font-weight:700;">Fecha:</label>
      <input type="date" id="gk-ses-fecha" value="${new Date().toISOString().slice(0, 10)}" style="margin-bottom:10px;">
      <label style="font-size:11.5px;color:#cbd5e1;font-weight:700;">Foco / Tareas del Dossier:</label>
      <textarea id="gk-ses-foco" rows="3" placeholder="Ej. Posición base, Caída lateral, Duelo 1v1..." style="width:100%;margin-bottom:14px;"></textarea>
      <button type="button" class="btn btn-blue" onclick="window._gkGuardarSesion()" style="font-weight:900;">💾 GUARDAR SESIÓN PORTEROS</button>
    </div>
  `;
};

window._gkGuardarSesion = async () => {
  const titulo = (document.getElementById('gk-ses-titulo')?.value || '').trim();
  const fecha = document.getElementById('gk-ses-fecha')?.value || new Date().toISOString().slice(0, 10);
  const foco = (document.getElementById('gk-ses-foco')?.value || '').trim();
  if (!titulo) return mostrarNotificacionApp('Falta Título', 'Escribe un título para la sesión de porteros.', false);

  if (!Array.isArray(perfil.gkSesiones)) perfil.gkSesiones = [];
  perfil.gkSesiones.unshift({ titulo, fecha, foco });
  autoSaveLocal();
  await guardarFirebase();
  const modal = document.getElementById('modal-gk-sesion');
  if (modal) modal.style.display = 'none';
  renderGkCoachPortal();
  mostrarToastRapido('Sesión Guardada', '📅 Sesión específica de porteros registrada.');
};

window._gkEliminarSesion = async (idx) => {
  if (!Array.isArray(perfil.gkSesiones)) return;
  perfil.gkSesiones.splice(idx, 1);
  autoSaveLocal();
  await guardarFirebase();
  renderGkCoachPortal();
};
