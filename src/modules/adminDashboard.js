// ══════════════════════════════════════════════════════════════════════════
// 11FUT MANAGER — PANEL EJECUTIVO ADMIN (CENTRO DE MANDO DE 4 PESTAÑAS)
// ══════════════════════════════════════════════════════════════════════════

import {
  perfil,
  categoriasData,
  setCategoriaActiva,
  autoSaveLocal,
  DEFAULT_PLANTEL,
  asegurarPerfilFisioterapia,
  tienePlanFisioterapia,
  obtenerAvatarPerfil
} from './state.js';
import { guardarFirebase } from '../services/firebase.js';
import { getEntrenamientosData, abrirModalLesion, darAltaMedica } from './training.js';
import { formatFecha, formatHora, obtenerEscudoRival, renderEscudoEquipoHTML, obtenerResultadoPartido } from './history.js';
import { mostrarToastRapido, mostrarNotificacionApp, mostrarConfirmacionApp, SVG_EYE } from './config.js';
import { abrirFichaJugador } from './playerCard.js';
import { escapeHTML, sanitizeURL } from '../utils/security.js';

const DEFAULT_LOGO = 'https://res.cloudinary.com/djhpfdklk/image/upload/v1785381498/11fut_logo_iqnyxk.png';

let currentAdminSubtab = 'resumen'; // 'resumen' | 'asistencia' | 'matchday' | 'planteles'
let adminSelectedAttendanceDate = new Date().toISOString().split('T')[0];
let adminAttendanceCatFilter = 'TODAS';
let adminAttendanceSearch = '';
let adminGlobalPlayerSearch = '';
let adminGlobalPlayerCat = 'TODAS';
let adminGlobalPlayerPos = 'TODAS';
let adminDetalleCatSeleccionada = '';

function obtenerCategoriasClub() {
  const cats = [
    ...(Array.isArray(perfil.categorias) ? perfil.categorias : []),
    ...Object.keys(categoriasData || {})
  ].filter(Boolean);
  return [...new Set(cats)];
}

export function compilarDatosGlobalesClub() {
  const cats = obtenerCategoriasClub();
  const hoyIso = new Date().toISOString().split('T')[0];
  const hace7DiasIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const hoyDate = new Date();
  hoyDate.setHours(0, 0, 0, 0);

  let totalJugadores = 0;
  let totalVictorias = 0;
  let totalEmpates = 0;
  let totalDerrotas = 0;
  let totalGolesFavor = 0;
  let totalGolesContra = 0;
  let totalEvalAsisClub = 0;
  let totalPresAsisClub = 0;

  const todosLosJugadores = [];
  const lesionadosClub = [];
  const partidosProgramadosClub = [];
  const notasPartidosPrivadas = [];
  const datosPorCategoria = {};

  cats.forEach(catName => {
    const catObj = getEntrenamientosData(catName);
    const p = catObj.plantel || {};
    const h = Array.isArray(catObj.historial) ? catObj.historial : [];
    const st = catObj.stats || {};
    const prog = Array.isArray(catObj.juegosProgramados) ? catObj.juegosProgramados : [];
    const asistenciaObj = catObj.asistencia || {};
    const lesionesObj = catObj.lesiones || {};

    // Soporte híbrido por si existen registros legados en arreglo
    const legacyAsis = Array.isArray(catObj.asistenciaRecords) ? catObj.asistenciaRecords : [];
    const legacyLes = Array.isArray(catObj.lesionesRecords) ? catObj.lesionesRecords : [];

    const rolesMap = [
      { key: 'por', label: 'Portero', badge: 'POR' },
      { key: 'def', label: 'Defensa', badge: 'DEF' },
      { key: 'med', label: 'Mediocampista', badge: 'MED' },
      { key: 'del', label: 'Delantero', badge: 'DEL' }
    ];

    const jugsCatDetalle = [];
    const vistos = new Set();
    rolesMap.forEach(rm => {
      (p[rm.key] || []).forEach(raw => {
        const nombre = typeof raw === 'string' ? raw.trim() : (raw?.nombre || '').trim();
        if (nombre && !vistos.has(nombre)) {
          vistos.add(nombre);
          jugsCatDetalle.push({
            nombre,
            rolKey: rm.key,
            posicion: rm.label,
            posBadge: rm.badge,
            dorsal: (p.dorsales && p.dorsales[nombre]) ? p.dorsales[nombre] : ''
          });
        }
      });
    });

    totalJugadores += jugsCatDetalle.length;

    // Lesionados reales de la categoría
    const lesionadosCat = [];
    Object.entries(lesionesObj).forEach(([jugNombre, info]) => {
      if (!info) return;
      const fAlta = info.fechaAltaEstimada ? new Date(info.fechaAltaEstimada + 'T00:00:00') : new Date();
      const diasRestantes = Math.ceil((fAlta - hoyDate) / (1000 * 60 * 60 * 24));
      const itemLes = {
        nombre: jugNombre,
        categoria: catName,
        tipo: info.tipo || 'En evaluación',
        tiempo: info.tiempo || `${info.diasEstimados || 7} días`,
        diasEstimados: info.diasEstimados || 7,
        notas: info.notas || '',
        origen: info.origen || '🏋️ Entrenamiento',
        fechaInicio: info.fechaInicio || '',
        fechaAltaEstimada: info.fechaAltaEstimada || '',
        diasRestantes,
        cumpleTiempo: diasRestantes <= 0
      };
      lesionadosCat.push(itemLes);
      lesionadosClub.push(itemLes);
    });
    legacyLes.filter(l => l && l.estado === 'Lesionado').forEach(l => {
      if (!lesionesObj[l.nombre]) {
        const itemLes = {
          nombre: l.nombre || 'Jugador',
          categoria: catName,
          tipo: l.tipo || 'Lesión registrada',
          tiempo: l.tiempo || '7 días',
          diasEstimados: 7,
          notas: l.notas || '',
          origen: '🏋️ Entrenamiento',
          fechaInicio: '',
          fechaAltaEstimada: '',
          diasRestantes: 7,
          cumpleTiempo: false
        };
        lesionadosCat.push(itemLes);
        lesionadosClub.push(itemLes);
      }
    });

    // Récord de partidos y bitácoras privadas
    let vicCat = 0, empCat = 0, derCat = 0, gfCat = 0, gcCat = 0;
    h.forEach(m => {
      const gF = parseInt(m.gf || 0, 10) || 0;
      const gC = parseInt(m.gc || 0, 10) || 0;
      gfCat += gF;
      gcCat += gC;
      if (gF > gC) vicCat++;
      else if (gF === gC) empCat++;
      else derCat++;

      const tieneNota = Boolean(m.notasPrivadas && String(m.notasPrivadas).trim());
      const tieneLes = Array.isArray(m.lesionadosPartido) && m.lesionadosPartido.length > 0;
      if (tieneNota || tieneLes) {
        notasPartidosPrivadas.push({
          id: m.id,
          categoria: catName,
          fecha: m.fecha || '',
          rival: m.rival || 'Rival',
          jornada: m.jornada || '',
          torneo: m.torneo || '',
          gf: gF,
          gc: gC,
          notasPrivadas: String(m.notasPrivadas || '').trim(),
          lesionadosPartido: m.lesionadosPartido || []
        });
      }
    });

    totalVictorias += vicCat;
    totalEmpates += empCat;
    totalDerrotas += derCat;
    totalGolesFavor += gfCat;
    totalGolesContra += gcCat;

    const ordenadosFecha = [...h].sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')));
    const racha5 = ordenadosFecha.slice(0, 5).map(m => obtenerResultadoPartido(m));

    // Próximos juegos programados
    prog.forEach(pr => {
      partidosProgramadosClub.push({
        ...pr,
        categoria: catName
      });
    });

    // Asistencia real desde catObj.asistencia ({ 'YYYY-MM-DD': { 'Jugador': 'presente'|'ausente'|'justificada'|'lesionado' } })
    const fechasAsis = Object.keys(asistenciaObj).sort();
    let evalCat = 0;
    let presCat = 0;
    let asisTomadaUltimos7Dias = fechasAsis.some(f => f >= hace7DiasIso && Object.keys(asistenciaObj[f] || {}).length > 0);
    let asisTomadaHoy = Boolean(asistenciaObj[hoyIso] && Object.keys(asistenciaObj[hoyIso]).length > 0);

    const mapaAsisJug = {};
    jugsCatDetalle.forEach(j => {
      mapaAsisJug[j.nombre] = { presentes: 0, ausentes: 0, justificados: 0, lesionados: 0, total: 0, faltasSeguidas: 0 };
    });

    fechasAsis.forEach(f => {
      const regDia = asistenciaObj[f] || {};
      Object.entries(regDia).forEach(([nom, estado]) => {
        if ( nom === '_meta' ) return;
        if (!mapaAsisJug[nom]) {
          mapaAsisJug[nom] = { presentes: 0, ausentes: 0, justificados: 0, lesionados: 0, total: 0, faltasSeguidas: 0 };
        }
        mapaAsisJug[nom].total += 1;
        evalCat += 1;
        if (estado === 'presente') {
          mapaAsisJug[nom].presentes += 1;
          mapaAsisJug[nom].faltasSeguidas = 0;
          presCat += 1;
        } else if (estado === 'ausente') {
          mapaAsisJug[nom].ausentes += 1;
          mapaAsisJug[nom].faltasSeguidas += 1;
        } else if (estado === 'justificada') {
          mapaAsisJug[nom].justificados += 1;
          mapaAsisJug[nom].faltasSeguidas = 0;
        } else if (estado === 'lesionado') {
          mapaAsisJug[nom].lesionados += 1;
        }
      });
    });

    if (evalCat === 0 && legacyAsis.length > 0) {
      legacyAsis.forEach(rec => {
        const pCount = (rec.presentes || []).length;
        const aCount = (rec.ausentes || []).length;
        const jCount = (rec.justificados || []).length;
        presCat += pCount;
        evalCat += (pCount + aCount + jCount);
      });
    }

    totalEvalAsisClub += evalCat;
    totalPresAsisClub += presCat;
    const pctAsisCat = evalCat > 0 ? Math.round((presCat / evalCat) * 100) : 100;

    // Minutos máximos posibles aproximados de la categoría
    const totalMinutosCat = h.reduce((acc, m) => acc + (parseInt(m.duracion, 10) || 60), 0);

    jugsCatDetalle.forEach(j => {
      const s = st[j.nombre] || {};
      const asisJ = mapaAsisJug[j.nombre] || { presentes: 0, ausentes: 0, justificados: 0, lesionados: 0, total: 0, faltasSeguidas: 0 };
      const pctJ = asisJ.total > 0 ? Math.round((asisJ.presentes / asisJ.total) * 100) : 100;
      const minJug = parseInt(s.minJug || 0, 10) || 0;
      const pctMinutos = totalMinutosCat > 0 ? Math.round((minJug / totalMinutosCat) * 100) : 0;

      todosLosJugadores.push({
        nombre: j.nombre,
        dorsal: j.dorsal,
        categoria: catName,
        rolKey: j.rolKey,
        posicion: j.posicion,
        posBadge: j.posBadge,
        esPortero: j.rolKey === 'por',
        pj: parseInt(s.pj || 0, 10) || 0,
        minJug,
        pctMinutos,
        partidosCat: h.length,
        goles: parseInt(s.goles || 0, 10) || 0,
        asistencias: parseInt(s.asist || 0, 10) || 0,
        amarillas: parseInt(s.am || 0, 10) || 0,
        rojas: parseInt(s.ro || 0, 10) || 0,
        rating: parseFloat(s.rat || 0) || 0,
        vallas: parseInt(s.vallaInvicta || 0, 10) || 0,
        asisPresentes: asisJ.presentes,
        asisAusentes: asisJ.ausentes,
        asisJustificados: asisJ.justificados,
        asisTotal: asisJ.total,
        faltasSeguidas: asisJ.faltasSeguidas,
        asistenciaPct: pctJ,
        lesionActiva: lesionesObj[j.nombre] || null
      });
    });

    datosPorCategoria[catName] = {
      jugadores: jugsCatDetalle,
      pj: h.length,
      vic: vicCat,
      emp: empCat,
      der: derCat,
      gf: gfCat,
      gc: gcCat,
      racha5,
      asistenciaPct: pctAsisCat,
      sesionesAsistenciaCount: fechasAsis.length,
      sesionesPlannerCount: Array.isArray(catObj.sesiones) ? catObj.sesiones.length : 0,
      lesionadosCount: lesionadosCat.length,
      proximosJuegosCount: prog.length,
      asisTomadaUltimos7Dias,
      asisTomadaHoy
    };
  });

  const promedioAsistenciaClub = totalEvalAsisClub > 0
    ? Math.round((totalPresAsisClub / totalEvalAsisClub) * 100)
    : 100;

  partidosProgramadosClub.sort((a, b) => {
    const cmpF = String(a.fecha || '').localeCompare(String(b.fecha || ''));
    if (cmpF !== 0) return cmpF;
    return String(a.part || a.cita || '').localeCompare(String(b.part || b.cita || ''));
  });

  notasPartidosPrivadas.sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')));

  return {
    cats,
    totalJugadores,
    totalVictorias,
    totalEmpates,
    totalDerrotas,
    totalGolesFavor,
    totalGolesContra,
    promedioAsistenciaClub,
    totalLesionados: lesionadosClub.length,
    lesionadosClub,
    todosLosJugadores,
    partidosProgramadosClub,
    notasPartidosPrivadas,
    datosPorCategoria
  };
}

export function renderAdminDashboard(containerElement = null) {
  const container = containerElement || document.getElementById('admin-dashboard-container');
  if (!container) return;

  asegurarPerfilFisioterapia();
  const resumen = compilarDatosGlobalesClub();

  const tabBtnStyle = (id) => {
    const active = currentAdminSubtab === id;
    return `padding:10px 14px;border-radius:10px;font-family:'Barlow Condensed',sans-serif;font-size:14px;font-weight:900;letter-spacing:0.4px;cursor:pointer;border:1.5px solid ${active ? 'var(--oro)' : '#252f42'};background:${active ? 'linear-gradient(135deg,var(--oro),#b8960c)' : '#101520'};color:${active ? '#000' : '#cbd5e1'};display:inline-flex;align-items:center;justify-content:center;gap:6px;transition:all 0.18s ease;`;
  };

  let subtabContentHTML = '';
  if (currentAdminSubtab === 'resumen') {
    subtabContentHTML = adminDetalleCatSeleccionada
      ? renderDetalleCategoriaHTML(adminDetalleCatSeleccionada, resumen)
      : renderSubtabResumenHTML(resumen);
  } else if (currentAdminSubtab === 'asistencia') {
    subtabContentHTML = renderSubtabAsistenciaEnfermeriaHTML(resumen);
  } else if (currentAdminSubtab === 'matchday') {
    subtabContentHTML = renderSubtabMatchdayHTML(resumen);
  } else if (currentAdminSubtab === 'planteles') {
    subtabContentHTML = renderSubtabJugadoresStaffHTML(resumen);
  }

  container.innerHTML = `
    <div style="padding:16px;max-width:1240px;margin:0 auto;">
      <!-- CABECERA EJECUTIVA -->
      <div class="liquid-glass-card" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:16px;padding:18px;">
        <div>
          <div style="font-size:10.5px;color:var(--oro);font-weight:900;letter-spacing:1.2px;text-transform:uppercase;">🏛️ DIRECCIÓN DEPORTIVA & COORDINACIÓN GENERAL</div>
          <h2 style="margin:3px 0 2px;font-family:'Barlow Condensed',sans-serif;font-size:26px;color:#fff;letter-spacing:0.8px;">
            PANEL EJECUTIVO ADMIN — ${escapeHTML(perfil.club || '11FUT MANAGER')}
          </h2>
          <div style="font-size:12px;color:#94a3b8;">Centro de mando institucional: supervisión de DTs, asistencia, enfermería, jornada y planteles</div>
        </div>

        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <button type="button" onclick="window._adminExportarInformeEjecutivoPDF()" class="btn btn-gold" style="width:auto;font-size:12px;padding:9px 14px;font-weight:900;">
            📄 INFORME EJECUTIVO (PDF)
          </button>
          <button type="button" onclick="window._abrirPizarraFullscreenAdmin()" class="btn btn-gray" style="width:auto;font-size:12px;padding:9px 14px;font-weight:800;border-color:rgba(212,175,55,0.35);color:#f1f5f9;">
            📺 PIZARRA PANTALLA COMPLETA
          </button>
        </div>
      </div>

      <!-- NAVEGACIÓN INTERNA DE 4 PESTAÑAS -->
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(195px,1fr));gap:8px;margin-bottom:18px;">
        <button type="button" onclick="window._adminSwitchSubtab('resumen')" style="${tabBtnStyle('resumen')}">
          📊 RESUMEN & SUPERVISIÓN
        </button>
        <button type="button" onclick="window._adminSwitchSubtab('asistencia')" style="${tabBtnStyle('asistencia')}">
          📋 ASISTENCIA & ENFERMERÍA ${resumen.totalLesionados > 0 ? `<span style="background:${currentAdminSubtab === 'asistencia' ? '#000' : '#9333ea'};color:#fff;padding:1px 6px;border-radius:8px;font-size:10.5px;">${resumen.totalLesionados}</span>` : ''}
        </button>
        <button type="button" onclick="window._adminSwitchSubtab('matchday')" style="${tabBtnStyle('matchday')}">
          📅 CARTELERA MATCHDAY ${resumen.partidosProgramadosClub.length > 0 ? `<span style="background:${currentAdminSubtab === 'matchday' ? '#000' : '#16a34a'};color:#fff;padding:1px 6px;border-radius:8px;font-size:10.5px;">${resumen.partidosProgramadosClub.length}</span>` : ''}
        </button>
        <button type="button" onclick="window._adminSwitchSubtab('planteles')" style="${tabBtnStyle('planteles')}">
          👥 JUGADORES & STAFF
        </button>
      </div>

      <!-- CONTENIDO ACTIVO -->
      <div id="admin-subtab-body">
        ${subtabContentHTML}
      </div>
    </div>
  `;
}

// ══════════════════════════════════════════════════════════════════════════
// PESTAÑA 1: RESUMEN GLOBAL, COMUNICADO A DTs, SEMÁFORO DE DTs Y BITÁCORAS
// ══════════════════════════════════════════════════════════════════════════
function renderSubtabResumenHTML(res) {
  const topGoleadores = [...res.todosLosJugadores].filter(j => j.goles > 0).sort((a, b) => b.goles - a.goles).slice(0, 5);
  const topAsistentes = [...res.todosLosJugadores].filter(j => j.asistencias > 0).sort((a, b) => b.asistencias - a.asistencias).slice(0, 5);
  const topPorteros = [...res.todosLosJugadores].filter(j => j.esPortero && j.vallas > 0).sort((a, b) => b.vallas - a.vallas).slice(0, 5);

  const dtsList = (perfil.profiles || []).filter(p => p.rol === 'DT');
  const comunicadoActual = (perfil.comunicadoAdmin && perfil.comunicadoAdmin.texto) ? perfil.comunicadoAdmin.texto : '';
  const comunicadoFecha = (perfil.comunicadoAdmin && perfil.comunicadoAdmin.fecha) ? perfil.comunicadoAdmin.fecha : '';

  return `
    <!-- 4 KPIs PRINCIPALES -->
    <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(215px, 1fr));gap:14px;margin-bottom:18px;">
      <div class="card" style="margin:0;text-align:center;border-left:4px solid var(--oro);">
        <div style="font-size:11px;color:#aaa;text-transform:uppercase;">👥 Total Jugadores Activos</div>
        <div style="font-size:32px;font-weight:900;color:var(--oro);margin-top:4px;">${res.totalJugadores}</div>
        <div style="font-size:11px;color:#666;">Inscritos en ${res.cats.length} categoría(s)</div>
      </div>

      <div class="card" style="margin:0;text-align:center;border-left:4px solid #2ecc71;">
        <div style="font-size:11px;color:#aaa;text-transform:uppercase;">🏆 Récord Global de Partidos</div>
        <div style="font-size:22px;font-weight:900;color:#fff;margin-top:8px;">
          <span style="color:#2ecc71;">${res.totalVictorias}V</span> -
          <span style="color:#f39c12;">${res.totalEmpates}E</span> -
          <span style="color:#e74c3c;">${res.totalDerrotas}D</span>
        </div>
        <div style="font-size:11px;color:#666;">Goles: ${res.totalGolesFavor} GF / ${res.totalGolesContra} GC</div>
      </div>

      <div class="card" style="margin:0;text-align:center;border-left:4px solid #3498db;">
        <div style="font-size:11px;color:#aaa;text-transform:uppercase;">📋 Asistencia Real del Club</div>
        <div style="font-size:32px;font-weight:900;color:#3498db;margin-top:4px;">${res.promedioAsistenciaClub}%</div>
        <div style="font-size:11px;color:#666;">Promedio real de sesiones tomadas</div>
      </div>

      <div class="card" style="margin:0;text-align:center;border-left:4px solid #a855f7;cursor:pointer;" onclick="window._adminSwitchSubtab('asistencia')" title="Ir a Enfermería">
        <div style="font-size:11px;color:#d8b4fe;text-transform:uppercase;">🏥 Enfermería / Lesionados</div>
        <div style="font-size:32px;font-weight:900;color:#e879f9;margin-top:4px;">${res.totalLesionados}</div>
        <div style="font-size:11px;color:#94a3b8;">Jugadores en recuperación activa</div>
      </div>
    </div>

    <!-- PIZARRA DE DIRECTRICES / COMUNICADO INTERNO PARA LOS DTs -->
    <div class="card" style="margin-bottom:18px;border:1px solid rgba(212,175,55,0.4);background:linear-gradient(145deg,#121622 0%,#0a0d14 100%);">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
        <div class="card-title" style="margin:0;">📢 DIRECTRIZ / COMUNICADO OFICIAL A LOS ENTRENADORES</div>
        ${comunicadoActual ? `<span style="font-size:10px;background:rgba(46,204,113,0.16);color:#4ade80;border:1px solid rgba(46,204,113,0.4);padding:2px 8px;border-radius:10px;font-weight:800;">🟢 Visible para todos los DTs (${escapeHTML(comunicadoFecha)})</span>` : `<span style="font-size:10px;color:#64748b;">Sin comunicado activo</span>`}
      </div>
      <div style="font-size:11px;color:#94a3b8;margin-bottom:8px;">
        Escribe una consigna metodológica o aviso institucional (aparecerá fijo arriba en la pantalla de cada entrenador DT, nunca en el perfil público):
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:stretch;">
        <input type="text" id="admin-comunicado-input" value="${escapeHTML(comunicadoActual)}" placeholder="ej. Esta semana priorizar presión tras pérdida y ABP defensivo • Reunión técnica viernes 17:30 hs" style="flex:1;min-width:240px;margin-bottom:0;">
        <button type="button" class="btn btn-gold" onclick="window._adminGuardarComunicado()" style="width:auto;padding:8px 16px;font-size:11.5px;font-weight:900;">💾 PUBLICAR AVISO</button>
        ${comunicadoActual ? `<button type="button" class="btn btn-gray" onclick="window._adminLimpiarComunicado()" style="width:auto;padding:8px 12px;font-size:11px;">🧹 Quitar</button>` : ''}
      </div>
    </div>

    <!-- SEMÁFORO DE SUPERVISIÓN DE ENTRENADORES (DTs) -->
    <div class="card" style="margin-bottom:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <div class="card-title" style="margin:0;">🧢 SEMÁFORO DE CUMPLIMIENTO DE ENTRENADORES (${dtsList.length})</div>
        <button type="button" class="btn btn-gray" onclick="window._adminSwitchSubtab('planteles')" style="width:auto;padding:5px 10px;font-size:11px;">⚙️ Gestionar Perfiles / PINs</button>
      </div>
      ${dtsList.length === 0 ? `
        <div style="font-size:12px;color:#94a3b8;padding:12px;text-align:center;">No hay perfiles de Entrenador (DT) adicionales creados aún.</div>
      ` : `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(285px,1fr));gap:10px;">
          ${dtsList.map(dt => {
            const eqs = (Array.isArray(dt.equipos) && dt.equipos.length) ? dt.equipos.filter(Boolean) : (dt.categoria ? [dt.categoria] : []);
            const tieneAsis7d = eqs.some(c => res.datosPorCategoria[c]?.asisTomadaUltimos7Dias);
            const tieneConvocatoria = eqs.some(c => (res.datosPorCategoria[c]?.proximosJuegosCount || 0) > 0);
            const totalPartidosDT = eqs.reduce((acc, c) => acc + (res.datosPorCategoria[c]?.pj || 0), 0);
            const pendientes = [];
            if (!tieneAsis7d) pendientes.push('registrar asistencia semanal');
            if (!tieneConvocatoria) pendientes.push('programar la próxima convocatoria');
            const msgRecordatorio = `Hola Profe ${dt.nombre || ''}, desde la Dirección Deportiva de ${perfil.club || '11FUT'} te recordamos por favor ${pendientes.length ? pendientes.join(' y ') : 'mantener al día las estadísticas'} de ${eqs.join(', ') || 'tu categoría'} en 11FUT MANAGER. ¡Gracias!`;

            return `
              <div style="background:#0d121c;border:1px solid #222c3f;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                    <img src="${obtenerAvatarPerfil(dt)}" alt="DT" style="width:34px;height:34px;border-radius:50%;object-fit:cover;border:1.5px solid #2ecc71;background:#080b10;">
                    <div style="min-width:0;">
                      <div style="font-weight:800;font-size:13.5px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHTML(dt.nombre || 'Entrenador')}</div>
                      <div style="font-size:10.5px;color:var(--oro);font-weight:700;">${eqs.length ? escapeHTML(eqs.join(', ')) : 'Sin categoría asignada'}</div>
                    </div>
                  </div>
                  <button type="button" onclick="window._adminEnviarWA('${encodeURIComponent(msgRecordatorio)}')" class="btn btn-green" style="width:auto;padding:5px 9px;font-size:10.5px;font-weight:800;" title="Enviar recordatorio por WhatsApp">💬 Recordar</button>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:5px;font-size:10px;font-weight:800;">
                  <span style="padding:3px 7px;border-radius:6px;background:${tieneAsis7d ? 'rgba(34,197,94,0.16)' : 'rgba(245,158,11,0.16)'};color:${tieneAsis7d ? '#4ade80' : '#fbbf24'};">
                    ${tieneAsis7d ? '🟢 Asistencia 7d OK' : '🟡 Sin asistencia 7d'}
                  </span>
                  <span style="padding:3px 7px;border-radius:6px;background:${tieneConvocatoria ? 'rgba(34,197,94,0.16)' : 'rgba(148,163,184,0.14)'};color:${tieneConvocatoria ? '#4ade80' : '#94a3b8'};">
                    ${tieneConvocatoria ? '🟢 Convocatoria lista' : '⚪ Sin convocatoria'}
                  </span>
                  <span style="padding:3px 7px;border-radius:6px;background:rgba(56,189,248,0.15);color:#38bdf8;">
                    📊 ${totalPartidosDT} PJ cargados
                  </span>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    </div>

    <!-- TABLA COMPARATIVA DE RENDIMIENTO POR CATEGORÍA -->
    <div class="card" style="margin-bottom:18px;">
      <div class="card-title">📈 TABLA COMPARATIVA DE RENDIMIENTO POR CATEGORÍA</div>
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
          <thead>
            <tr style="background:#141824;color:var(--oro);text-align:left;border-bottom:1px solid #2b3548;">
              <th style="padding:10px;">Categoría</th>
              <th style="padding:10px;">Plantel</th>
              <th style="padding:10px;">PJ</th>
              <th style="padding:10px;">PG</th>
              <th style="padding:10px;">PE</th>
              <th style="padding:10px;">PP</th>
              <th style="padding:10px;">GF/GC (DG)</th>
              <th style="padding:10px;">Racha (5)</th>
              <th style="padding:10px;">% Asist.</th>
              <th style="padding:10px;">🏥</th>
              <th style="padding:10px;text-align:right;">Acciones</th>
            </tr>
          </thead>
          <tbody>
            ${res.cats.map(c => {
              const d = res.datosPorCategoria[c];
              const dg = d.gf - d.gc;
              const rachaBadges = d.racha5.length
                ? d.racha5.map(r => {
                    const bg = r === 'G' ? '#16a34a' : (r === 'E' ? '#ca8a04' : '#dc2626');
                    return `<span style="display:inline-flex;width:17px;height:17px;border-radius:4px;background:${bg};color:#fff;font-size:9.5px;font-weight:900;align-items:center;justify-content:center;margin-right:2px;">${r}</span>`;
                  }).join('')
                : '<span style="color:#64748b;font-size:11px;">—</span>';
              const encC = encodeURIComponent(c);
              return `
                <tr style="border-bottom:1px solid #1e2636;">
                  <td style="padding:10px;font-weight:800;color:#fff;">⚽ ${escapeHTML(c)}</td>
                  <td style="padding:10px;color:#cbd5e1;">${d.jugadores.length}</td>
                  <td style="padding:10px;">${d.pj}</td>
                  <td style="padding:10px;color:#2ecc71;font-weight:700;">${d.vic}</td>
                  <td style="padding:10px;color:#f39c12;">${d.emp}</td>
                  <td style="padding:10px;color:#e74c3c;">${d.der}</td>
                  <td style="padding:10px;">${d.gf}/${d.gc} <strong style="color:${dg >= 0 ? '#2ecc71' : '#e74c3c'};">(${dg > 0 ? '+' + dg : dg})</strong></td>
                  <td style="padding:10px;white-space:nowrap;">${rachaBadges}</td>
                  <td style="padding:10px;color:${d.asistenciaPct >= 80 ? '#2ecc71' : (d.asistenciaPct >= 60 ? '#f59e0b' : '#ef4444')};font-weight:800;">${d.asistenciaPct}%</td>
                  <td style="padding:10px;color:${d.lesionadosCount > 0 ? '#e879f9' : '#64748b'};font-weight:800;">${d.lesionadosCount}</td>
                  <td style="padding:10px;text-align:right;white-space:nowrap;">
                    <button type="button" onclick="window._adminVerDetalleCategoria('${encC}')" class="btn btn-gray" style="width:auto;font-size:10.5px;padding:4px 8px;margin-right:4px;">🔍 Detalle</button>
                    <button type="button" onclick="window._adminIrACategoria('${encC}')" class="btn btn-gold" style="width:auto;font-size:10.5px;padding:4px 8px;">📋 Táctica</button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <!-- BITÁCORAS Y OBSERVACIONES PRIVADAS DE PARTIDOS (CONFIDENCIAL DIRECTIVA & DTs) -->
    <div class="card" style="margin-bottom:18px;border:1px solid rgba(168,85,247,0.35);">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
        <div class="card-title" style="margin:0;color:#e9d5ff;">🔒 INFORMES Y OBSERVACIONES PRIVADAS DE PARTIDOS (${res.notasPartidosPrivadas.length})</div>
        <span style="font-size:10px;color:#c4b5fd;font-weight:700;">Confidencial • Solo Cuerpo Técnico y Directiva</span>
      </div>
      ${res.notasPartidosPrivadas.length === 0 ? `
        <div style="font-size:12px;color:#64748b;padding:10px;">Aún no hay observaciones privadas registradas en los partidos. Cuando un DT agregue notas o lesionados al cerrar un juego, aparecerán aquí para la directiva.</div>
      ` : `
        <div style="display:flex;flex-direction:column;gap:8px;max-height:260px;overflow-y:auto;">
          ${res.notasPartidosPrivadas.slice(0, 12).map(np => `
            <div style="background:#110e1c;border:1px solid rgba(168,85,247,0.3);border-radius:9px;padding:10px 12px;font-size:12px;">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:4px;">
                <div>
                  <span style="background:rgba(212,175,55,0.16);color:var(--oro);font-weight:900;padding:1px 7px;border-radius:6px;font-size:10.5px;">⚽ ${escapeHTML(np.categoria)}</span>
                  <strong style="color:#fff;margin-left:6px;">${escapeHTML(perfil.club || 'Club')} ${np.gf} - ${np.gc} ${escapeHTML(np.rival)}</strong>
                  ${np.jornada ? `<span style="color:#94a3b8;font-size:11px;"> • ${escapeHTML(np.jornada)}</span>` : ''}
                </div>
                <span style="font-size:11px;color:#94a3b8;">📅 ${escapeHTML(formatFecha(np.fecha))}</span>
              </div>
              ${np.lesionadosPartido.length > 0 ? `<div style="color:#f0abfc;font-size:11.5px;margin-top:4px;">🏥 <b>Lesionados:</b> ${np.lesionadosPartido.map(l => `${escapeHTML(l.nombre)} (${escapeHTML(l.tipo || 'Molestia')})`).join(' • ')}</div>` : ''}
              ${np.notasPrivadas ? `<div style="color:#e2e8f0;font-size:11.5px;margin-top:4px;white-space:pre-wrap;line-height:1.4;">📝 ${escapeHTML(np.notasPrivadas)}</div>` : ''}
            </div>
          `).join('')}
        </div>
      `}
    </div>

    <!-- LÍDERES INSTITUCIONALES -->
    <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(290px, 1fr));gap:16px;">
      <div class="card" style="margin:0;">
        <div class="card-title">⚽ TOP 5 GOLEADORES DEL CLUB</div>
        ${topGoleadores.length ? topGoleadores.map((j, idx) => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid #222;">
            <div>
              <span style="font-weight:700;color:var(--oro);">${idx + 1}.</span>
              <span style="color:#fff;font-weight:700;margin-left:4px;">${escapeHTML(j.nombre)}</span>
              <span style="font-size:10px;color:#888;margin-left:6px;">(${escapeHTML(j.categoria)})</span>
            </div>
            <span style="font-weight:900;color:var(--oro);">${j.goles} ⚽</span>
          </div>
        `).join('') : '<div style="font-size:12px;color:#888;text-align:center;padding:12px;">Sin registros de goles</div>'}
      </div>

      <div class="card" style="margin:0;">
        <div class="card-title">🎯 TOP 5 ASISTENTES DEL CLUB</div>
        ${topAsistentes.length ? topAsistentes.map((j, idx) => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid #222;">
            <div>
              <span style="font-weight:700;color:#3498db;">${idx + 1}.</span>
              <span style="color:#fff;font-weight:700;margin-left:4px;">${escapeHTML(j.nombre)}</span>
              <span style="font-size:10px;color:#888;margin-left:6px;">(${escapeHTML(j.categoria)})</span>
            </div>
            <span style="font-weight:900;color:#3498db;">${j.asistencias} 🎯</span>
          </div>
        `).join('') : '<div style="font-size:12px;color:#888;text-align:center;padding:12px;">Sin registros de asistencias</div>'}
      </div>

      <div class="card" style="margin:0;">
        <div class="card-title">🧤 ARCO EN 0 / VALLAS INVICTAS</div>
        ${topPorteros.length ? topPorteros.map((j, idx) => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid #222;">
            <div>
              <span style="font-weight:700;color:#2ecc71;">${idx + 1}.</span>
              <span style="color:#fff;font-weight:700;margin-left:4px;">${escapeHTML(j.nombre)}</span>
              <span style="font-size:10px;color:#888;margin-left:6px;">(${escapeHTML(j.categoria)})</span>
            </div>
            <span style="font-weight:900;color:#2ecc71;">${j.vallas} 🧤</span>
          </div>
        `).join('') : '<div style="font-size:12px;color:#888;text-align:center;padding:12px;">Sin porteros con vallas imbatidas</div>'}
      </div>
    </div>
  `;
}

function renderDetalleCategoriaHTML(catName, res) {
  const d = res.datosPorCategoria[catName] || { jugadores: [], pj: 0, sesionesAsistenciaCount: 0, lesionadosCount: 0 };
  const jugs = res.todosLosJugadores.filter(j => j.categoria === catName);
  const encC = encodeURIComponent(catName);

  return `
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:10px;">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <button type="button" class="btn btn-gray" onclick="window._adminCerrarDetalleCategoria()" style="width:auto;padding:6px 12px;font-size:11.5px;">← Volver al Resumen Global</button>
          <div class="card-title" style="font-size:18px;margin:0;">🔍 DESGLOSE CATEGORÍA: <span style="color:var(--oro);">${escapeHTML(catName)}</span></div>
        </div>
        <button type="button" onclick="window._adminIrACategoria('${encC}')" class="btn btn-gold" style="width:auto;font-size:12px;">📋 ABRIR EN PIZARRA TÁCTICA</button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(170px, 1fr));gap:10px;margin-bottom:16px;">
        <div style="background:#0d0d0d;padding:10px;border-radius:8px;border:1px solid #222;text-align:center;">
          <div style="font-size:10px;color:#aaa;">JUGADORES EN PLANTEL</div>
          <div style="font-size:22px;font-weight:900;color:var(--oro);">${jugs.length}</div>
        </div>
        <div style="background:#0d0d0d;padding:10px;border-radius:8px;border:1px solid #222;text-align:center;">
          <div style="font-size:10px;color:#aaa;">PARTIDOS JUGADOS</div>
          <div style="font-size:22px;font-weight:900;color:#fff;">${d.pj}</div>
        </div>
        <div style="background:#0d0d0d;padding:10px;border-radius:8px;border:1px solid #222;text-align:center;">
          <div style="font-size:10px;color:#aaa;">DÍAS DE ASISTENCIA</div>
          <div style="font-size:22px;font-weight:900;color:#3498db;">${d.sesionesAsistenciaCount}</div>
        </div>
        <div style="background:#0d0d0d;padding:10px;border-radius:8px;border:1px solid #222;text-align:center;">
          <div style="font-size:10px;color:#aaa;">LESIONADOS ACTIVOS</div>
          <div style="font-size:22px;font-weight:900;color:#e879f9;">${d.lesionadosCount}</div>
        </div>
      </div>

      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
          <thead>
            <tr style="background:#141414;color:var(--oro);text-align:left;border-bottom:1px solid #333;">
              <th style="padding:8px;">#</th>
              <th style="padding:8px;">Jugador</th>
              <th style="padding:8px;">Posición</th>
              <th style="padding:8px;">PJ / MJ</th>
              <th style="padding:8px;">Goles</th>
              <th style="padding:8px;">Asist.</th>
              <th style="padding:8px;">Presentes / Faltas</th>
              <th style="padding:8px;">% Asistencia</th>
            </tr>
          </thead>
          <tbody>
            ${jugs.length ? jugs.map((j, idx) => `
              <tr style="border-bottom:1px solid #222;">
                <td style="padding:8px;font-weight:700;color:var(--oro);">${escapeHTML(String(j.dorsal || (idx + 1)))}</td>
                <td style="padding:8px;font-weight:700;color:#fff;">
                  ${escapeHTML(j.nombre)}
                  ${j.lesionActiva ? `<span style="font-size:9.5px;background:rgba(168,85,247,0.2);color:#f0abfc;padding:1px 6px;border-radius:6px;margin-left:4px;">🏥 Lesionado</span>` : ''}
                </td>
                <td style="padding:8px;"><span style="background:rgba(212,175,55,0.15);color:var(--oro);padding:2px 6px;border-radius:4px;font-size:10px;font-weight:800;">${j.posBadge}</span></td>
                <td style="padding:8px;color:#cbd5e1;">${j.pj} PJ (${j.minJug}')</td>
                <td style="padding:8px;color:var(--oro);font-weight:700;">${j.goles}</td>
                <td style="padding:8px;color:#3498db;font-weight:700;">${j.asistencias}</td>
                <td style="padding:8px;"><span style="color:#2ecc71;">${j.asisPresentes}P</span> / <span style="color:#e74c3c;">${j.asisAusentes}F</span></td>
                <td style="padding:8px;font-weight:900;color:${j.asistenciaPct >= 80 ? '#2ecc71' : (j.asistenciaPct >= 60 ? '#f39c12' : '#e74c3c')};">${j.asistenciaPct}%</td>
              </tr>
            `).join('') : `<tr><td colspan="8" style="padding:16px;text-align:center;color:#888;">No hay jugadores registrados en esta categoría.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// ══════════════════════════════════════════════════════════════════════════
// PESTAÑA 2: ASISTENCIA MULTI-CATEGORÍA EN PUERTA, ALERTAS Y ENFERMERÍA
// ══════════════════════════════════════════════════════════════════════════
function renderSubtabAsistenciaEnfermeriaHTML(res) {
  const fechaSel = adminSelectedAttendanceDate || new Date().toISOString().split('T')[0];

  // Filtrar jugadores para Toma de Asistencia por el Admin
  const jugadoresLista = res.todosLosJugadores.filter(j => {
    if (adminAttendanceCatFilter !== 'TODAS' && j.categoria !== adminAttendanceCatFilter) return false;
    if (adminAttendanceSearch) {
      const q = adminAttendanceSearch.toLowerCase();
      const match = j.nombre.toLowerCase().includes(q) ||
        String(j.dorsal || '').toLowerCase().includes(q) ||
        j.categoria.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  // Alertas preventivas
  const alertasFaltas = res.todosLosJugadores.filter(j => j.asisTotal >= 2 && (j.asistenciaPct < 65 || j.asisAusentes >= 3 || j.faltasSeguidas >= 2));
  const alertasPocosMinutos = res.todosLosJugadores.filter(j => j.partidosCat >= 2 && j.asistenciaPct >= 80 && j.pctMinutos < 25 && !j.lesionActiva);
  const alertasDisciplina = res.todosLosJugadores.filter(j => j.rojas > 0 || j.amarillas >= 3);

  return `
    <!-- TOMA DE ASISTENCIA CENTRALIZADA (MODO RECEPCIÓN / COORDINACIÓN) -->
    <div class="card" style="margin-bottom:18px;border:1px solid rgba(56,189,248,0.4);">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <div>
          <div class="card-title" style="margin:0;color:#38bdf8;">📋 CONTROL DE ASISTENCIA MULTI-CATEGORÍA (ADMINISTRACIÓN)</div>
          <div style="font-size:11.5px;color:#94a3b8;margin-top:2px;">Pasa asistencia de una o varias categorías al recibir jugadores. Se sincroniza al instante con el perfil de cada DT.</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn btn-green" onclick="window._adminMarcarRestantesPresentes()" style="width:auto;padding:7px 12px;font-size:11px;font-weight:900;">
            🟢 MARCAR SIN REGISTRO COMO PRESENTES
          </button>
          <button type="button" class="btn btn-gold" onclick="window._adminExportarAsistenciaGlobalExcel()" style="width:auto;padding:7px 12px;font-size:11px;font-weight:900;">
            📊 EXPORTAR EXCEL GLOBAL
          </button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-bottom:12px;align-items:end;">
        <div>
          <label style="font-size:10.5px;color:var(--oro);font-weight:800;display:block;margin-bottom:4px;">📅 Fecha de Asistencia:</label>
          <div style="display:flex;gap:6px;">
            <input type="date" id="admin-asis-date" value="${escapeHTML(fechaSel)}" onchange="window._adminCambiarFechaAsis(this.value)" style="margin-bottom:0;flex:1;">
            <button type="button" class="btn btn-gray" onclick="window._adminSetAsisHoy()" style="width:auto;padding:0 10px;font-size:11px;">Hoy</button>
          </div>
        </div>
        <div>
          <label style="font-size:10.5px;color:#38bdf8;font-weight:800;display:block;margin-bottom:4px;">⚽ Categoría / Recepción:</label>
          <select id="admin-asis-cat" onchange="window._adminCambiarCatAsis(this.value)" style="margin-bottom:0;">
            <option value="TODAS" ${adminAttendanceCatFilter === 'TODAS' ? 'selected' : ''}>🌐 Todas las Categorías (${res.totalJugadores})</option>
            ${res.cats.map(c => `<option value="${escapeHTML(c)}" ${adminAttendanceCatFilter === c ? 'selected' : ''}>⚽ ${escapeHTML(c)} (${res.datosPorCategoria[c].jugadores.length})</option>`).join('')}
          </select>
        </div>
        <div>
          <label style="font-size:10.5px;color:#94a3b8;font-weight:800;display:block;margin-bottom:4px;">🔍 Buscar Jugador en Puerta:</label>
          <input type="text" id="admin-asis-search" value="${escapeHTML(adminAttendanceSearch)}" placeholder="Escribe nombre o dorsal..." oninput="window._adminBuscarAsis(this.value)" style="margin-bottom:0;">
        </div>
      </div>

      ${jugadoresLista.length === 0 ? `
        <div style="text-align:center;padding:24px;color:#64748b;font-size:12.5px;">No hay jugadores que coincidan con el filtro seleccionado.</div>
      ` : `
        <div style="display:flex;flex-direction:column;gap:6px;max-height:380px;overflow-y:auto;padding-right:4px;">
          ${jugadoresLista.map(j => {
            const catObj = getEntrenamientosData(j.categoria);
            const regDia = (catObj.asistencia && catObj.asistencia[fechaSel]) || {};
            const estadoActual = regDia[j.nombre] || (j.lesionActiva ? 'lesionado' : '');
            const encCat = encodeURIComponent(j.categoria);
            const encNom = encodeURIComponent(j.nombre);

            return `
              <div style="background:#0d121c;border:1px solid ${estadoActual ? '#283548' : '#1b2230'};border-radius:8px;padding:8px 12px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                <div style="min-width:180px;">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <span style="font-size:13px;font-weight:800;color:#fff;">${j.dorsal ? `#${escapeHTML(String(j.dorsal))} ` : ''}${escapeHTML(j.nombre)}</span>
                    <span style="font-size:9.5px;background:rgba(212,175,55,0.16);color:var(--oro);padding:1px 6px;border-radius:6px;font-weight:800;">${escapeHTML(j.categoria)}</span>
                    ${!estadoActual ? `<span style="font-size:9px;color:#64748b;">(Sin marcar hoy)</span>` : ''}
                  </div>
                  <div style="font-size:10px;color:#94a3b8;margin-top:2px;">
                    Asistencia acumulada: <strong style="color:${j.asistenciaPct >= 80 ? '#4ade80' : (j.asistenciaPct >= 60 ? '#fbbf24' : '#f87171')};">${j.asistenciaPct}%</strong> (${j.asisPresentes}P / ${j.asisAusentes}F)
                  </div>
                </div>
                <div style="display:flex;gap:4px;flex-wrap:wrap;">
                  <button type="button" onclick="window._adminMarcarAsistencia('${encCat}', '${encNom}', 'presente')" style="background:${estadoActual === 'presente' ? '#22c55e' : '#182030'};color:${estadoActual === 'presente' ? '#000' : '#94a3b8'};border:1px solid #2d3a52;padding:5px 9px;border-radius:6px;font-size:10px;font-weight:900;cursor:pointer;">🟢 Pres.</button>
                  <button type="button" onclick="window._adminMarcarAsistencia('${encCat}', '${encNom}', 'justificada')" style="background:${estadoActual === 'justificada' ? 'var(--oro)' : '#182030'};color:${estadoActual === 'justificada' ? '#000' : '#94a3b8'};border:1px solid #2d3a52;padding:5px 9px;border-radius:6px;font-size:10px;font-weight:900;cursor:pointer;">🟡 Just.</button>
                  <button type="button" onclick="window._adminMarcarAsistencia('${encCat}', '${encNom}', 'ausente')" style="background:${estadoActual === 'ausente' ? '#ef4444' : '#182030'};color:${estadoActual === 'ausente' ? '#fff' : '#94a3b8'};border:1px solid #2d3a52;padding:5px 9px;border-radius:6px;font-size:10px;font-weight:900;cursor:pointer;">🔴 Aus.</button>
                  <button type="button" onclick="window._adminMarcarAsistencia('${encCat}', '${encNom}', 'lesionado')" style="background:${estadoActual === 'lesionado' ? '#9333ea' : '#182030'};color:${estadoActual === 'lesionado' ? '#fff' : '#94a3b8'};border:1px solid #2d3a52;padding:5px 9px;border-radius:6px;font-size:10px;font-weight:900;cursor:pointer;">🏥 Les.</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    </div>

    <!-- CENTRO DE ALERTAS PREVENTIVAS (DESERCIÓN, EQUIDAD DE MINUTOS Y DISCIPLINA) -->
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px;margin-bottom:18px;">
      <!-- Alerta Inasistencia -->
      <div class="card" style="margin:0;border-top:3px solid #ef4444;">
        <div class="card-title" style="color:#f87171;">🚨 ALERTA DE INASISTENCIAS (${alertasFaltas.length})</div>
        ${alertasFaltas.length === 0 ? `<div style="font-size:12px;color:#64748b;">🟢 Sin jugadores en riesgo por inasistencias reiteradas.</div>` : `
          <div style="display:flex;flex-direction:column;gap:6px;max-height:210px;overflow-y:auto;">
            ${alertasFaltas.map(j => {
              const msg = `Hola, nos comunicamos desde la Dirección Deportiva de ${perfil.club || '11FUT'}. Notamos que ${j.nombre} (${j.categoria}) ha registrado inasistencias recientes a los entrenamientos y queríamos saber si se encuentra todo bien. ¡Saludos!`;
              return `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:#140e12;border:1px solid rgba(239,68,68,0.3);border-radius:8px;padding:7px 10px;font-size:11.5px;">
                  <div>
                    <strong style="color:#fff;">${escapeHTML(j.nombre)}</strong> <span style="color:var(--oro);font-size:10px;">(${escapeHTML(j.categoria)})</span>
                    <div style="font-size:10px;color:#fca5a5;">${j.asistenciaPct}% asist. • ${j.asisAusentes} faltas</div>
                  </div>
                  <button type="button" onclick="window._adminEnviarWA('${encodeURIComponent(msg)}')" class="btn btn-green" style="width:auto;padding:4px 8px;font-size:10px;font-weight:800;">💬 Consultar</button>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>

      <!-- Alerta Equidad de Minutos (Anti-reclamos de padres) -->
      <div class="card" style="margin:0;border-top:3px solid #f59e0b;">
        <div class="card-title" style="color:#fbbf24;">⏱️ ALTA ASISTENCIA / POCOS MINUTOS (${alertasPocosMinutos.length})</div>
        ${alertasPocosMinutos.length === 0 ? `<div style="font-size:12px;color:#64748b;">🟢 Distribución saludable de minutos respecto a la asistencia.</div>` : `
          <div style="display:flex;flex-direction:column;gap:6px;max-height:210px;overflow-y:auto;">
            ${alertasPocosMinutos.map(j => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:#16130b;border:1px solid rgba(245,158,11,0.3);border-radius:8px;padding:7px 10px;font-size:11.5px;">
                <div>
                  <strong style="color:#fff;">${escapeHTML(j.nombre)}</strong> <span style="color:var(--oro);font-size:10px;">(${escapeHTML(j.categoria)})</span>
                  <div style="font-size:10px;color:#fde68a;">🟢 ${j.asistenciaPct}% asistencia entreno • ⏱️ Solo ${j.minJug}' jugados (${j.pctMinutos}%)</div>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>

      <!-- Alerta Disciplinaria -->
      <div class="card" style="margin:0;border-top:3px solid var(--oro);">
        <div class="card-title">🟥 VIGILANCIA DISCIPLINARIA (${alertasDisciplina.length})</div>
        ${alertasDisciplina.length === 0 ? `<div style="font-size:12px;color:#64748b;">🟢 Sin jugadores sancionados o al límite de tarjetas.</div>` : `
          <div style="display:flex;flex-direction:column;gap:6px;max-height:210px;overflow-y:auto;">
            ${alertasDisciplina.map(j => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:#14120c;border:1px solid rgba(212,175,55,0.3);border-radius:8px;padding:7px 10px;font-size:11.5px;">
                <div>
                  <strong style="color:#fff;">${escapeHTML(j.nombre)}</strong> <span style="color:var(--oro);font-size:10px;">(${escapeHTML(j.categoria)})</span>
                </div>
                <div style="font-weight:900;font-size:11px;">
                  ${j.rojas > 0 ? `<span style="color:#ef4444;margin-right:6px;">🟥 ${j.rojas}</span>` : ''}
                  ${j.amarillas > 0 ? `<span style="color:#facc15;">🟨 ${j.amarillas}</span>` : ''}
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    </div>

    <!-- ENFERMERÍA UNIFICADA DEL CLUB -->
    <div class="card" style="border:1px solid rgba(168,85,247,0.4);">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <div class="card-title" style="margin:0;color:#e9d5ff;">🏥 ENFERMERÍA CENTRALIZADA DEL CLUB (${res.lesionadosClub.length})</div>
        <button type="button" class="btn" onclick="window._fisioAbrirNuevoParteModal && window._fisioAbrirNuevoParteModal()" style="width:auto;padding:6px 12px;font-size:11px;font-weight:900;background:#9333ea;color:#fff;">+ Registrar Parte Médico</button>
      </div>
      ${res.lesionadosClub.length === 0 ? `
        <div style="text-align:center;padding:18px;color:#4ade80;font-weight:700;font-size:13px;">🟢 No hay jugadores lesionados en ninguna categoría del club.</div>
      ` : `
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${res.lesionadosClub.map(l => `
            <div style="background:#150f20;border:1px solid ${l.cumpleTiempo ? '#22c55e' : 'rgba(168,85,247,0.4)'};border-radius:10px;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
              <div>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <strong style="color:#fff;font-size:14px;">🏥 ${escapeHTML(l.nombre)}</strong>
                  <span style="font-size:10px;background:rgba(212,175,55,0.16);color:var(--oro);padding:1px 7px;border-radius:6px;font-weight:800;">⚽ ${escapeHTML(l.categoria)}</span>
                  <span style="font-size:10px;background:rgba(168,85,247,0.2);color:#f0abfc;padding:1px 7px;border-radius:6px;font-weight:800;">${escapeHTML(l.origen)}</span>
                </div>
                <div style="font-size:11.5px;color:#d8b4fe;margin-top:3px;">
                  <strong>${escapeHTML(l.tipo)}</strong> • Reposo: ${escapeHTML(l.tiempo)} • ${l.cumpleTiempo ? '<span style="color:#4ade80;font-weight:800;">Período cumplido</span>' : `Alta prevista: ${escapeHTML(l.fechaAltaEstimada)} (${l.diasRestantes}d)`}
                </div>
                ${l.notas ? `<div style="font-size:10.5px;color:#94a3b8;margin-top:2px;">📝 ${escapeHTML(l.notas)}</div>` : ''}
              </div>
              <button type="button" onclick="window._darAltaMedica('${l.nombre.replace(/'/g, "\\'")}', '${l.categoria.replace(/'/g, "\\'")}')" class="btn" style="width:auto;padding:6px 12px;font-size:11px;font-weight:900;background:${l.cumpleTiempo ? '#22c55e' : '#334155'};color:${l.cumpleTiempo ? '#000' : '#fff'};">
                ${l.cumpleTiempo ? '🟢 Dar Alta Médica' : '⚠️ Alta Anticipada'}
              </button>
            </div>
          `).join('')}
        </div>
      `}
    </div>
  `;
}

// ══════════════════════════════════════════════════════════════════════════
// PESTAÑA 3: CARTELERA UNIFICADA DE LA JORNADA (MATCHDAY + IMAGEN PNG)
// ══════════════════════════════════════════════════════════════════════════
function renderSubtabMatchdayHTML(res) {
  const lista = res.partidosProgramadosClub;
  const clubNombre = (perfil.club || '11FUT MANAGER').toUpperCase();
  const clubLogo = sanitizeURL(perfil.logo) || DEFAULT_LOGO;

  // Detectar choques de horario (misma fecha y misma hora de partido)
  const conteoSlot = {};
  lista.forEach(m => {
    const horaRef = (m.part || m.cita || '').trim();
    if (m.fecha && horaRef) {
      const k = `${m.fecha}__${horaRef}`;
      conteoSlot[k] = (conteoSlot[k] || 0) + 1;
    }
  });
  const hayChoques = Object.values(conteoSlot).some(v => v > 1);

  return `
    <div class="card" style="margin-bottom:16px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <div>
          <div class="card-title" style="margin:0;">📅 AGENDA UNIFICADA DE LA JORNADA (${lista.length} PARTIDO${lista.length === 1 ? '' : 'S'})</div>
          <div style="font-size:11.5px;color:#94a3b8;margin-top:2px;">Consolida automáticamente todas las convocatorias programadas por las categorías del club.</div>
        </div>
        ${lista.length > 0 ? `
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" id="btn-admin-share-cartelera" class="btn btn-green" onclick="window._adminCompartirCarteleraMatchday(this)" style="width:auto;padding:8px 14px;font-size:11.5px;font-weight:900;">
              📲 COMPARTIR CARTELERA (PNG + WHATSAPP)
            </button>
          </div>
        ` : ''}
      </div>

      ${hayChoques ? `
        <div style="background:rgba(245,158,11,0.14);border:1px solid rgba(245,158,11,0.45);color:#fde68a;padding:9px 12px;border-radius:8px;font-size:12px;margin-bottom:12px;font-weight:700;">
          ⚠️ Atención Dirección Deportiva: Hay dos o más categorías programadas el mismo día a la misma hora. Verifica asignación de cuerpo técnico o cancha.
        </div>
      ` : ''}

      ${lista.length === 0 ? `
        <div style="text-align:center;padding:34px 16px;color:#94a3b8;font-size:13px;">
          📭 No hay partidos programados actualmente. Cuando un DT o Admin envíe una convocatoria desde <strong>✉️ CONVOCATORIA</strong>, aparecerá automáticamente en la cartelera institucional.
        </div>
      ` : `
        <!-- TARJETA OFICIAL CAPTURABLE EN PNG PARA PADRES Y REDES -->
        <div id="admin-matchday-poster-card" style="background:radial-gradient(circle at 50% 0%,#162033 0%,#070a10 75%);border:1.5px solid rgba(212,175,55,0.45);border-radius:16px;padding:18px;box-shadow:0 12px 35px rgba(0,0,0,0.8);">
          <div style="text-align:center;border-bottom:1px solid rgba(212,175,55,0.25);padding-bottom:12px;margin-bottom:14px;">
            <div style="display:flex;justify-content:center;align-items:center;gap:10px;margin-bottom:4px;">
              ${renderEscudoEquipoHTML(clubNombre, clubLogo, 44, true)}
              <div style="text-align:left;">
                <div style="font-size:10px;color:var(--oro);font-weight:900;letter-spacing:1.6px;">CARTELERA OFICIAL DE JORNADA</div>
                <div style="font-family:'Barlow Condensed',sans-serif;font-size:24px;font-weight:900;color:#fff;line-height:1.05;">${escapeHTML(clubNombre)}</div>
              </div>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:10px;">
            ${lista.map(m => {
              const horaRef = (m.part || m.cita || '').trim();
              const enChoque = m.fecha && horaRef && conteoSlot[`${m.fecha}__${horaRef}`] > 1;
              const rivLogo = obtenerEscudoRival(m.rival, m.rivalLogo);
              return `
                <div style="background:rgba(13,18,28,0.92);border:1px solid ${enChoque ? '#f59e0b' : '#243044'};border-radius:12px;padding:12px 14px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;font-size:11px;">
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                      <span style="background:var(--oro);color:#000;font-weight:900;padding:2px 8px;border-radius:6px;font-size:10.5px;">⚽ ${escapeHTML(m.categoria)}</span>
                      <span style="color:#cbd5e1;font-weight:700;">🏆 ${escapeHTML(m.torneo || 'Torneo')}${m.jornada ? ` • ${escapeHTML(m.jornada)}` : ''}</span>
                    </div>
                    <div style="color:var(--oro);font-weight:800;">
                      📅 ${escapeHTML(formatFecha(m.fecha))}${m.part ? ` • ⚽ ${escapeHTML(formatHora(m.part))}` : (m.cita ? ` • ⏰ Cita ${escapeHTML(formatHora(m.cita))}` : '')}
                    </div>
                  </div>

                  <div style="display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px;">
                    <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                      ${renderEscudoEquipoHTML(clubNombre, clubLogo, 32, true)}
                      <span style="font-family:'Barlow Condensed',sans-serif;font-size:16px;font-weight:900;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHTML(clubNombre)}</span>
                    </div>
                    <span style="font-family:'Barlow Condensed',sans-serif;font-size:14px;font-weight:900;color:var(--oro);background:#141b29;border:1px solid rgba(212,175,55,0.35);padding:2px 10px;border-radius:8px;">VS</span>
                    <div style="display:flex;align-items:center;justify-content:flex-end;gap:8px;min-width:0;">
                      <span style="font-family:'Barlow Condensed',sans-serif;font-size:16px;font-weight:900;color:#e2e8f0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:right;">${escapeHTML((m.rival || 'RIVAL').toUpperCase())}</span>
                      ${renderEscudoEquipoHTML(m.rival || 'Rival', rivLogo, 32, false)}
                    </div>
                  </div>

                  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-top:8px;padding-top:6px;border-top:1px dashed #1e293b;font-size:10.5px;color:#94a3b8;">
                    <span>📍 ${escapeHTML(m.lugar || 'Sede por confirmar')}${m.cita ? ` • ⏰ Citación: ${escapeHTML(formatHora(m.cita))}` : ''}</span>
                    <span>📋 ${(m.convocados || []).length} convocados</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <div style="text-align:center;font-size:10px;color:#64748b;margin-top:12px;font-weight:700;letter-spacing:0.6px;">
            11FUT MANAGER • PROGRAMACIÓN OFICIAL DE COMPETICIÓN
          </div>
        </div>
      `}
    </div>
  `;
}

// ══════════════════════════════════════════════════════════════════════════
// PESTAÑA 4: BUSCADOR GLOBAL DE JUGADORES, PROMOCIÓN Y GESTIÓN DE STAFF
// ══════════════════════════════════════════════════════════════════════════
function renderSubtabJugadoresStaffHTML(res) {
  const filtrados = res.todosLosJugadores.filter(j => {
    if (adminGlobalPlayerCat !== 'TODAS' && j.categoria !== adminGlobalPlayerCat) return false;
    if (adminGlobalPlayerPos !== 'TODAS' && j.posBadge !== adminGlobalPlayerPos) return false;
    if (adminGlobalPlayerSearch) {
      const q = adminGlobalPlayerSearch.toLowerCase();
      const match = j.nombre.toLowerCase().includes(q) ||
        String(j.dorsal || '').toLowerCase().includes(q) ||
        j.categoria.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  const maxContratado = perfil.maxPerfiles || 1;
  const perfilesSinFisio = (perfil.profiles || []).filter(p => p.rol !== 'FISIO' && p.id !== 'fisio' && p.rol !== 'GK_COACH' && p.id !== 'gk_coach');
  const incluyeFisio = tienePlanFisioterapia(maxContratado);

  return `
    <!-- BUSCADOR GLOBAL Y PROMOCIÓN / PRÉSTAMO ENTRE CATEGORÍAS -->
    <div class="card" style="margin-bottom:18px;">
      <div class="card-title">🔍 BUSCADOR GLOBAL DE JUGADORES & MOVILIDAD DE CATEGORÍA (${filtrados.length})</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin-bottom:12px;">
        <div>
          <label style="font-size:10.5px;color:var(--oro);font-weight:800;display:block;margin-bottom:4px;">🔍 Nombre o Dorsal:</label>
          <input type="text" value="${escapeHTML(adminGlobalPlayerSearch)}" placeholder="Buscar en todo el club..." oninput="window._adminBuscarJugadorGlobal(this.value)" style="margin-bottom:0;">
        </div>
        <div>
          <label style="font-size:10.5px;color:#94a3b8;font-weight:800;display:block;margin-bottom:4px;">⚽ Categoría:</label>
          <select onchange="window._adminFiltrarCatJugadorGlobal(this.value)" style="margin-bottom:0;">
            <option value="TODAS" ${adminGlobalPlayerCat === 'TODAS' ? 'selected' : ''}>🌐 Todas (${res.totalJugadores})</option>
            ${res.cats.map(c => `<option value="${escapeHTML(c)}" ${adminGlobalPlayerCat === c ? 'selected' : ''}>⚽ ${escapeHTML(c)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label style="font-size:10.5px;color:#94a3b8;font-weight:800;display:block;margin-bottom:4px;">🛡️ Línea / Posición:</label>
          <select onchange="window._adminFiltrarPosJugadorGlobal(this.value)" style="margin-bottom:0;">
            <option value="TODAS" ${adminGlobalPlayerPos === 'TODAS' ? 'selected' : ''}>Todas las posiciones</option>
            <option value="POR" ${adminGlobalPlayerPos === 'POR' ? 'selected' : ''}>🧤 Porteros</option>
            <option value="DEF" ${adminGlobalPlayerPos === 'DEF' ? 'selected' : ''}>🛡️ Defensas</option>
            <option value="MED" ${adminGlobalPlayerPos === 'MED' ? 'selected' : ''}>🎯 Mediocampistas</option>
            <option value="DEL" ${adminGlobalPlayerPos === 'DEL' ? 'selected' : ''}>⚡ Delanteros</option>
          </select>
        </div>
      </div>

      ${filtrados.length === 0 ? `
        <div style="text-align:center;padding:24px;color:#64748b;font-size:12.5px;">No se encontraron jugadores con esos criterios.</div>
      ` : `
        <div style="overflow-x:auto;max-height:380px;overflow-y:auto;">
          <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
            <thead>
              <tr style="background:#141824;color:var(--oro);text-align:left;border-bottom:1px solid #2b3548;">
                <th style="padding:8px;">Jugador</th>
                <th style="padding:8px;">Categoría</th>
                <th style="padding:8px;">Pos.</th>
                <th style="padding:8px;">PJ / MJ</th>
                <th style="padding:8px;">G / A</th>
                <th style="padding:8px;">% Asist.</th>
                <th style="padding:8px;text-align:right;">Acciones</th>
              </tr>
            </thead>
            <tbody>
              ${filtrados.map(j => {
                const encCat = encodeURIComponent(j.categoria);
                const encNom = encodeURIComponent(j.nombre);
                return `
                  <tr style="border-bottom:1px solid #1e2636;">
                    <td style="padding:8px;font-weight:800;color:#fff;">
                      ${j.dorsal ? `<span style="color:var(--oro);">#${escapeHTML(String(j.dorsal))}</span> ` : ''}${escapeHTML(j.nombre)}
                      ${j.lesionActiva ? `<span style="font-size:9.5px;background:rgba(168,85,247,0.2);color:#f0abfc;padding:1px 5px;border-radius:5px;margin-left:4px;">🏥</span>` : ''}
                    </td>
                    <td style="padding:8px;color:#cbd5e1;font-weight:700;">⚽ ${escapeHTML(j.categoria)}</td>
                    <td style="padding:8px;"><span style="background:rgba(212,175,55,0.14);color:var(--oro);padding:2px 6px;border-radius:4px;font-size:10px;font-weight:800;">${j.posBadge}</span></td>
                    <td style="padding:8px;color:#94a3b8;">${j.pj} (${j.minJug}')</td>
                    <td style="padding:8px;"><span style="color:var(--oro);font-weight:700;">${j.goles}G</span> / <span style="color:#38bdf8;">${j.asistencias}A</span></td>
                    <td style="padding:8px;font-weight:800;color:${j.asistenciaPct >= 80 ? '#4ade80' : (j.asistenciaPct >= 60 ? '#fbbf24' : '#f87171')};">${j.asistenciaPct}%</td>
                    <td style="padding:8px;text-align:right;white-space:nowrap;">
                      <button type="button" class="btn btn-gray" onclick="window._adminAbrirFichaJugador('${encCat}', '${encNom}')" style="width:auto;padding:4px 8px;font-size:10.5px;margin-right:4px;">📊 Ficha</button>
                      ${res.cats.length > 1 ? `<button type="button" class="btn btn-gold" onclick="window._adminAbrirModalMoverJugador('${encCat}', '${encNom}')" style="width:auto;padding:4px 8px;font-size:10.5px;">🔄 Promover / Refuerzo</button>` : ''}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `}
    </div>

    <!-- GESTIÓN RÁPIDA DE CUERPO TÉCNICO, PINs Y PERFIL FISIOTERAPIA -->
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <div>
          <div class="card-title" style="margin:0;">🧢 PERFILES DEL CLUB, ENTRENADORES Y DEPARTAMENTO MÉDICO</div>
          <div style="font-size:11px;color:#94a3b8;margin-top:2px;">
            Cupos deportivos activos: <strong>${perfilesSinFisio.length}/${maxContratado}</strong>
            ${incluyeFisio ? ` • <span style="color:#fca5a5;font-weight:800;">🏥 +1 Fisioterapia</span> • <span style="color:#7dd3fc;font-weight:800;">🧤 +1 Prep. Porteros (Incluidos)</span>` : ''}
          </div>
        </div>
        <button type="button" class="btn btn-gold" onclick="window._adminGuardarPerfilesStaff()" style="width:auto;padding:8px 14px;font-size:11.5px;font-weight:900;">💾 GUARDAR PERFILES Y PINs</button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:10px;margin-bottom:12px;">
        ${(perfil.profiles || []).map(p => {
          const esFisio = p.rol === 'FISIO' || p.id === 'fisio';
          const esGkCoach = p.rol === 'GK_COACH' || p.id === 'gk_coach';
          const esEspecializado = esFisio || esGkCoach;
          const esAdminP = p.id === 'admin' || p.rol === 'ADMIN';
          const eqTxt = Array.isArray(p.equipos) ? p.equipos.join(', ') : (p.categoria || '');
          const badgeColor = esFisio ? '#ef4444' : (esGkCoach ? '#38bdf8' : (esAdminP ? 'var(--oro)' : '#22c55e'));

          return `
            <div style="background:#0d121c;border:1px solid ${esFisio ? 'rgba(239,68,68,0.45)' : (esGkCoach ? 'rgba(56,189,248,0.45)' : (esAdminP ? 'rgba(212,175,55,0.45)' : '#222c3f'))};border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span style="background:${badgeColor};color:${esFisio ? '#fff' : '#000'};font-size:10px;font-weight:900;padding:2px 8px;border-radius:8px;">
                  ${esFisio ? '🏥 FISIOTERAPIA / ENFERMERÍA' : (esGkCoach ? '🧤 PREPARADOR DE PORTEROS' : (esAdminP ? '🏛️ DIRECTOR DEPORTIVO (ADMIN)' : '🧢 ENTRENADOR (DT)'))}
                </span>
                ${(!esAdminP && !esEspecializado) ? `<button type="button" onclick="window._eliminarPerfilConfig && window._eliminarPerfilConfig('${escapeHTML(p.id)}')" style="background:none;border:none;color:#f87171;font-size:11px;font-weight:800;cursor:pointer;">🗑️ Eliminar</button>` : `<span style="font-size:10px;color:#94a3b8;">Protegido</span>`}
              </div>

              <div>
                <label style="font-size:10px;color:#94a3b8;font-weight:700;">Nombre:</label>
                <input type="text" id="adm-staff-nom-${escapeHTML(p.id)}" value="${escapeHTML(p.nombre || '')}" style="margin-bottom:0;font-size:12.5px;padding:6px 8px;">
              </div>

              ${esFisio ? `
                <div style="font-size:11px;color:#fca5a5;background:rgba(239,68,68,0.12);border-radius:6px;padding:6px 8px;">
                  Acceso clínico automático a los lesionados de todas las categorías.
                </div>
              ` : (esGkCoach ? `
                <div style="font-size:11px;color:#7dd3fc;background:rgba(56,189,248,0.12);border-radius:6px;padding:6px 8px;">
                  Gestión técnica y estadísticas de todos los porteros de la academia.
                </div>
              ` : `
                <div>
                  <label style="font-size:10px;color:#94a3b8;font-weight:700;">Categorías asignadas (máx 3, sep. por coma):</label>
                  <input type="text" id="adm-staff-eq-${escapeHTML(p.id)}" value="${escapeHTML(eqTxt)}" placeholder="ej. Sub-14, Sub-16" style="margin-bottom:0;font-size:12px;padding:6px 8px;">
                </div>
              `)}

              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <label style="font-size:10.5px;color:var(--oro);font-weight:800;">🔑 PIN Perfil (4 dígitos):</label>
                <div style="position:relative;display:flex;align-items:center;">
                  <input type="tel" id="adm-staff-pin-${escapeHTML(p.id)}" class="pin-masked-input" data-pin-field="true" value="${escapeHTML(p.pin || '')}" maxlength="4" inputmode="numeric" pattern="[0-9]*" autocomplete="off" data-lpignore="true" data-1p-ignore="true" data-form-type="other" spellcheck="false" placeholder="****" style="width:96px;text-align:center;font-weight:900;letter-spacing:3px;margin-bottom:0;padding:5px 28px 5px 6px;">
                  <button type="button" onclick="window._togglePasswordVisibility('adm-staff-pin-${escapeHTML(p.id)}', this)" class="btn-toggle-eye" title="Mostrar / Ocultar PIN">${SVG_EYE}</button>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      ${perfilesSinFisio.length < maxContratado ? `
        <div style="background:#090d14;border:1px dashed rgba(212,175,55,0.4);border-radius:10px;padding:12px;">
          <div style="font-size:11.5px;color:var(--oro);font-weight:900;margin-bottom:8px;">➕ AGREGAR NUEVO PERFIL DE ENTRENADOR (DT)</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;align-items:end;">
            <div>
              <label for="adm-new-dt-nom" style="font-size:10.5px;color:#cbd5e1;font-weight:700;display:block;margin-bottom:4px;">👤 Nombre del Entrenador:</label>
              <input type="text" id="adm-new-dt-nom" placeholder="ej. Profe Luis" style="margin-bottom:0;">
            </div>
            <div>
              <label for="adm-new-dt-eq" style="font-size:10.5px;color:#cbd5e1;font-weight:700;display:block;margin-bottom:4px;">⚽ Categoría(s):</label>
              <input type="text" id="adm-new-dt-eq" placeholder="ej. Sub-15" style="margin-bottom:0;">
            </div>
            <div>
              <label for="adm-new-dt-pin" style="font-size:10.5px;color:#cbd5e1;font-weight:700;display:block;margin-bottom:4px;">🔑 PIN (4 dígitos):</label>
              <input type="tel" id="adm-new-dt-pin" class="pin-masked-input" data-pin-field="true" maxlength="4" inputmode="numeric" pattern="[0-9]*" autocomplete="off" data-lpignore="true" data-1p-ignore="true" data-form-type="other" placeholder="1234" style="margin-bottom:0;text-align:center;">
            </div>
            <button type="button" class="btn btn-gold" onclick="window._adminCrearNuevoDT()" style="font-size:12px;font-weight:900;min-height:46px;margin:0;">+ CREAR DT</button>
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

// ══════════════════════════════════════════════════════════════════════════
// ACCIONES INTERACTIVAS DEL PANEL EJECUTIVO ADMIN
// ══════════════════════════════════════════════════════════════════════════
window._adminSwitchSubtab = (tab) => {
  currentAdminSubtab = tab || 'resumen';
  adminDetalleCatSeleccionada = '';
  renderAdminDashboard();
};

window._adminVerDetalleCategoria = (encCat) => {
  adminDetalleCatSeleccionada = decodeURIComponent(encCat || '');
  renderAdminDashboard();
};

window._adminCerrarDetalleCategoria = () => {
  adminDetalleCatSeleccionada = '';
  renderAdminDashboard();
};

window._adminGuardarComunicado = async () => {
  const texto = (document.getElementById('admin-comunicado-input')?.value || '').trim();
  if (!texto) {
    return window._adminLimpiarComunicado();
  }
  perfil.comunicadoAdmin = {
    texto,
    fecha: new Date().toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' })
  };
  autoSaveLocal();
  await guardarFirebase();
  if (typeof window._actualizarBannerComunicadoAdmin === 'function') {
    window._actualizarBannerComunicadoAdmin();
  }
  renderAdminDashboard();
  mostrarToastRapido('Comunicado Publicado', '📢 Todos los entrenadores verán la directriz al ingresar.');
};

window._adminLimpiarComunicado = async () => {
  delete perfil.comunicadoAdmin;
  autoSaveLocal();
  await guardarFirebase();
  if (typeof window._actualizarBannerComunicadoAdmin === 'function') {
    window._actualizarBannerComunicadoAdmin();
  }
  renderAdminDashboard();
  mostrarToastRapido('Comunicado Retirado', 'Se ocultó el aviso institucional.');
};

window._adminEnviarWA = (encodedMsg) => {
  const msg = decodeURIComponent(encodedMsg || '');
  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
};

window._adminCambiarFechaAsis = (val) => {
  if (val) adminSelectedAttendanceDate = val;
  renderAdminDashboard();
};

window._adminSetAsisHoy = () => {
  adminSelectedAttendanceDate = new Date().toISOString().split('T')[0];
  renderAdminDashboard();
};

window._adminCambiarCatAsis = (val) => {
  adminAttendanceCatFilter = val || 'TODAS';
  renderAdminDashboard();
};

window._adminBuscarAsis = (val) => {
  adminAttendanceSearch = val || '';
  renderAdminDashboard();
};

window._adminMarcarAsistencia = async (encCat, encNom, estado) => {
  const cat = decodeURIComponent(encCat || '');
  const nombre = decodeURIComponent(encNom || '');
  const fecha = adminSelectedAttendanceDate || new Date().toISOString().split('T')[0];

  const catObj = getEntrenamientosData(cat);
  if (!catObj.asistencia[fecha]) catObj.asistencia[fecha] = {};
  catObj.asistencia[fecha][nombre] = estado;

  if (estado === 'lesionado') {
    abrirModalLesion(nombre, {
      categoria: cat,
      origen: '🏋️ Control Asistencia (Admin)'
    });
  }

  autoSaveLocal();
  await guardarFirebase();
  renderAdminDashboard();
};

window._adminMarcarRestantesPresentes = async () => {
  const fecha = adminSelectedAttendanceDate || new Date().toISOString().split('T')[0];
  const cats = adminAttendanceCatFilter === 'TODAS' ? obtenerCategoriasClub() : [adminAttendanceCatFilter];
  let marcados = 0;

  cats.forEach(cat => {
    const catObj = getEntrenamientosData(cat);
    const p = catObj.plantel || {};
    const lesiones = catObj.lesiones || {};
    if (!catObj.asistencia[fecha]) catObj.asistencia[fecha] = {};
    const jugs = [...new Set([...(p.por || []), ...(p.def || []), ...(p.med || []), ...(p.del || [])])].filter(Boolean);

    jugs.forEach(nom => {
      if (!catObj.asistencia[fecha][nom]) {
        catObj.asistencia[fecha][nom] = lesiones[nom] ? 'lesionado' : 'presente';
        marcados++;
      }
    });
  });

  autoSaveLocal();
  await guardarFirebase();
  renderAdminDashboard();
  mostrarToastRapido('Asistencia Completada', `🟢 ${marcados} jugador(es) marcados para ${fecha}.`);
};

window._adminExportarAsistenciaGlobalExcel = () => {
  const res = compilarDatosGlobalesClub();
  if (!res.todosLosJugadores.length) {
    return mostrarNotificacionApp('Sin Jugadores', 'No hay jugadores registrados para exportar.', false);
  }

  const club = escapeHTML((perfil.club || '11FUT MANAGER').toUpperCase());
  const fechaHoy = new Date().toLocaleDateString('es-ES');
  const rows = res.todosLosJugadores.map((j, idx) => `
    <tr>
      <td style="padding:6px;border:1px solid #cbd5e1;text-align:center;">${idx + 1}</td>
      <td style="padding:6px;border:1px solid #cbd5e1;font-weight:bold;">${escapeHTML(j.categoria)}</td>
      <td style="padding:6px;border:1px solid #cbd5e1;text-align:center;">${escapeHTML(String(j.dorsal || '--'))}</td>
      <td style="padding:6px;border:1px solid #cbd5e1;font-weight:bold;">${escapeHTML(j.nombre)}</td>
      <td style="padding:6px;border:1px solid #cbd5e1;">${escapeHTML(j.posicion)}</td>
      <td style="padding:6px;border:1px solid #cbd5e1;text-align:center;color:#15803d;font-weight:bold;">${j.asisPresentes}</td>
      <td style="padding:6px;border:1px solid #cbd5e1;text-align:center;color:#b91c1c;font-weight:bold;">${j.asisAusentes}</td>
      <td style="padding:6px;border:1px solid #cbd5e1;text-align:center;">${j.asisJustificados}</td>
      <td style="padding:6px;border:1px solid #cbd5e1;text-align:center;font-weight:bold;">${j.asistenciaPct}%</td>
      <td style="padding:6px;border:1px solid #cbd5e1;">${j.lesionActiva ? escapeHTML('Lesionado: ' + (j.lesionActiva.tipo || '')) : 'Disponible'}</td>
    </tr>
  `).join('');

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
    <head><meta charset="UTF-8"></head>
    <body>
      <table style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:12px;">
        <tr><td colspan="10" style="background:#0f172a;color:#d4af37;font-size:16px;font-weight:bold;padding:12px;">REPORTE INSTITUCIONAL DE ASISTENCIA — ${club} (${fechaHoy})</td></tr>
        <tr style="background:#1e293b;color:#ffffff;font-weight:bold;">
          <th style="padding:8px;border:1px solid #475569;">#</th>
          <th style="padding:8px;border:1px solid #475569;">Categoría</th>
          <th style="padding:8px;border:1px solid #475569;">Dorsal</th>
          <th style="padding:8px;border:1px solid #475569;">Jugador</th>
          <th style="padding:8px;border:1px solid #475569;">Posición</th>
          <th style="padding:8px;border:1px solid #475569;">Presentes</th>
          <th style="padding:8px;border:1px solid #475569;">Ausentes</th>
          <th style="padding:8px;border:1px solid #475569;">Justificadas</th>
          <th style="padding:8px;border:1px solid #475569;">% Asistencia</th>
          <th style="padding:8px;border:1px solid #475569;">Estado Médico</th>
        </tr>
        ${rows}
      </table>
    </body></html>
  `;

  const blob = new Blob(['\uFEFF' + html], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `asistencia_global_${(perfil.club || 'club').toLowerCase().replace(/[^a-z0-9]+/g, '_')}.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  mostrarToastRapido('Excel Exportado', '📊 Reporte global de asistencia descargado.');
};

// Buscador global y promoción / refuerzo de jugadores
window._adminBuscarJugadorGlobal = (val) => {
  adminGlobalPlayerSearch = val || '';
  renderAdminDashboard();
};

window._adminFiltrarCatJugadorGlobal = (val) => {
  adminGlobalPlayerCat = val || 'TODAS';
  renderAdminDashboard();
};

window._adminFiltrarPosJugadorGlobal = (val) => {
  adminGlobalPlayerPos = val || 'TODAS';
  renderAdminDashboard();
};

window._adminAbrirFichaJugador = (encCat, encNom) => {
  const cat = decodeURIComponent(encCat || '');
  const nom = decodeURIComponent(encNom || '');
  if (cat) setCategoriaActiva(cat);
  abrirFichaJugador(nom);
};

window._adminAbrirModalMoverJugador = (encCat, encNom) => {
  const catOrigen = decodeURIComponent(encCat || '');
  const nombre = decodeURIComponent(encNom || '');
  const destinos = obtenerCategoriasClub().filter(c => c !== catOrigen);
  if (!destinos.length) {
    return mostrarNotificacionApp('Sin Destino', 'Crea al menos otra categoría para promover o reforzar jugadores.', false);
  }

  const modal = document.getElementById('modal');
  const modalContent = document.getElementById('modal-content');
  if (!modal || !modalContent) return;

  modalContent.innerHTML = `
    <div class="modal-title">🔄 PROMOVER O HABILITAR REFUERZO — ${escapeHTML(nombre)}</div>
    <div class="card" style="margin:0;">
      <div style="font-size:12px;color:#cbd5e1;margin-bottom:10px;">
        Categoría actual: <strong style="color:var(--oro);">${escapeHTML(catOrigen)}</strong>
      </div>

      <label style="font-size:11px;color:var(--oro);font-weight:800;display:block;margin-bottom:4px;">⚽ Categoría Destino:</label>
      <select id="adm-move-dest" style="margin-bottom:10px;">
        ${destinos.map(c => `<option value="${escapeHTML(c)}">⚽ ${escapeHTML(c)}</option>`).join('')}
      </select>

      <label style="font-size:11px;color:var(--oro);font-weight:800;display:block;margin-bottom:4px;">📋 Tipo de Movimiento:</label>
      <select id="adm-move-mode" style="margin-bottom:14px;">
        <option value="refuerzo">⭐ Convocar como Refuerzo (Mantiene su categoría base y también aparece en la destino)</option>
        <option value="promover">🚀 Promoción Definitiva (Traslada al jugador a la nueva categoría)</option>
      </select>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <button type="button" class="btn btn-green" onclick="window._adminConfirmarMoverJugador('${encodeURIComponent(catOrigen)}', '${encodeURIComponent(nombre)}')">✅ APLICAR</button>
        <button type="button" class="btn btn-gray" onclick="document.getElementById('modal').style.display='none'">CANCELAR</button>
      </div>
    </div>
  `;
  modal.style.display = 'flex';
};

window._adminConfirmarMoverJugador = async (encOrigen, encNom) => {
  const catOrigen = decodeURIComponent(encOrigen || '');
  const nombre = decodeURIComponent(encNom || '');
  const catDest = document.getElementById('adm-move-dest')?.value || '';
  const modo = document.getElementById('adm-move-mode')?.value || 'refuerzo';
  if (!catDest || catDest === catOrigen) return;

  const origObj = getEntrenamientosData(catOrigen);
  const destObj = getEntrenamientosData(catDest);
  const pOrig = origObj.plantel || JSON.parse(JSON.stringify(DEFAULT_PLANTEL));
  const pDest = destObj.plantel || JSON.parse(JSON.stringify(DEFAULT_PLANTEL));

  let rolDetectado = 'del';
  ['por', 'def', 'med', 'del'].forEach(r => {
    if ((pOrig[r] || []).includes(nombre)) rolDetectado = r;
  });

  if (!Array.isArray(pDest[rolDetectado])) pDest[rolDetectado] = [];
  const yaExiste = ['por', 'def', 'med', 'del'].some(r => (pDest[r] || []).includes(nombre));
  if (!yaExiste) {
    pDest[rolDetectado].push(nombre);
  }

  // Copiar dorsal, foto y posición específica si existen
  if (pOrig.dorsales && pOrig.dorsales[nombre]) {
    if (!pDest.dorsales) pDest.dorsales = {};
    if (!pDest.dorsales[nombre]) pDest.dorsales[nombre] = pOrig.dorsales[nombre];
  }
  if (pOrig.posiciones && pOrig.posiciones[nombre]) {
    if (!pDest.posiciones) pDest.posiciones = {};
    pDest.posiciones[nombre] = pOrig.posiciones[nombre];
  }
  if (pOrig.fotos && pOrig.fotos[nombre]) {
    if (!pDest.fotos) pDest.fotos = {};
    pDest.fotos[nombre] = pOrig.fotos[nombre];
  }

  if (modo === 'promover') {
    ['por', 'def', 'med', 'del', 'tit_A', 'sup_A'].forEach(k => {
      if (Array.isArray(pOrig[k])) {
        pOrig[k] = pOrig[k].filter(n => n !== nombre);
      }
    });
  }

  // Re-sincronizar referencia activa
  setCategoriaActiva(perfil.categoriaActiva || catDest);
  document.getElementById('modal').style.display = 'none';
  autoSaveLocal();
  await guardarFirebase();
  renderAdminDashboard();
  mostrarNotificacionApp(
    modo === 'promover' ? 'Jugador Promovido' : 'Refuerzo Habilitado',
    modo === 'promover'
      ? `🚀 ${nombre} fue promovido de ${catOrigen} a ${catDest}.`
      : `⭐ ${nombre} quedó habilitado como refuerzo en ${catDest}.`
  );
};

// Gestión rápida de Staff desde Panel Admin
window._adminGuardarPerfilesStaff = async () => {
  if (!Array.isArray(perfil.profiles)) return;

  for (const p of perfil.profiles) {
    const pinEl = document.getElementById(`adm-staff-pin-${p.id}`);
    if (pinEl) {
      const val = pinEl.value.trim();
      if (val && !/^\d{4}$/.test(val)) {
        return mostrarNotificacionApp('PIN Inválido', `El PIN de ${p.nombre} debe tener exactamente 4 números.`, false);
      }
    }
  }

  perfil.profiles.forEach(p => {
    const nomEl = document.getElementById(`adm-staff-nom-${p.id}`);
    const eqEl = document.getElementById(`adm-staff-eq-${p.id}`);
    const pinEl = document.getElementById(`adm-staff-pin-${p.id}`);

    if (nomEl && nomEl.value.trim()) p.nombre = nomEl.value.trim();
    if (pinEl) p.pin = pinEl.value.trim();
    if (eqEl && p.rol !== 'FISIO' && p.id !== 'fisio' && p.rol !== 'GK_COACH' && p.id !== 'gk_coach') {
      const eqs = eqEl.value.split(',').map(s => s.trim()).filter(Boolean).slice(0, 3);
      p.equipos = eqs;
      p.categoria = eqs[0] || '';
    }
  });

  autoSaveLocal();
  await guardarFirebase();
  renderAdminDashboard();
  mostrarToastRapido('Staff Actualizado', '✅ Perfiles y PINs guardados correctamente.');
};

window._adminCrearNuevoDT = async () => {
  const maxContratado = perfil.maxPerfiles || 1;
  const perfilesSinFisio = (perfil.profiles || []).filter(p => p.rol !== 'FISIO' && p.id !== 'fisio' && p.rol !== 'GK_COACH' && p.id !== 'gk_coach');
  if (perfilesSinFisio.length >= maxContratado) {
    return mostrarNotificacionApp('Cupo Completo', 'Has alcanzado el máximo de perfiles DT de tu plan actual.', false);
  }

  const nom = (document.getElementById('adm-new-dt-nom')?.value || '').trim();
  const eqRaw = (document.getElementById('adm-new-dt-eq')?.value || '').trim();
  const pin = (document.getElementById('adm-new-dt-pin')?.value || '').trim() || '1234';

  if (pin && !/^\d{4}$/.test(pin)) {
    return mostrarNotificacionApp('PIN Inválido', 'El PIN debe ser de 4 dígitos numéricos.', false);
  }

  const eqs = eqRaw ? eqRaw.split(',').map(s => s.trim()).filter(Boolean).slice(0, 3) : [];
  perfil.profiles.push({
    id: `dt_${Date.now()}`,
    nombre: nom || (eqs[0] ? `DT ${eqs[0]}` : 'Nuevo Entrenador'),
    rol: 'DT',
    categoria: eqs[0] || '',
    equipos: eqs,
    pin,
    avatar: perfil.logo || DEFAULT_LOGO
  });

  autoSaveLocal();
  await guardarFirebase();
  renderAdminDashboard();
  mostrarToastRapido('Entrenador Creado', '🧢 Nuevo perfil DT agregado al club.');
};

// Compartir Cartelera Matchday en PNG + WhatsApp
window._adminCompartirCarteleraMatchday = async (btnEl) => {
  const res = compilarDatosGlobalesClub();
  const lista = res.partidosProgramadosClub;
  if (!lista.length) return;

  const club = (perfil.club || '11FUT MANAGER').toUpperCase();
  let txt = `📅 *CARTELERA OFICIAL DE JORNADA — ${club}*\n\n`;
  lista.forEach(m => {
    txt += `⚽ *${m.categoria}* | ${club} vs *${(m.rival || 'Rival').toUpperCase()}*\n`;
    txt += `🏆 ${m.torneo || 'Torneo'}${m.jornada ? ` (${m.jornada})` : ''}\n`;
    txt += `📅 ${formatFecha(m.fecha)}${m.part ? ` • ⚽ ${formatHora(m.part)}` : ''}${m.lugar ? ` • 📍 ${m.lugar}` : ''}\n\n`;
  });

  const prev = btnEl ? btnEl.innerHTML : '';
  if (btnEl) {
    btnEl.disabled = true;
    btnEl.innerHTML = '⏳ GENERANDO CARTELERA...';
  }

  try {
    const poster = document.getElementById('admin-matchday-poster-card');
    if (poster) {
      const html2canvasMod = await import('html2canvas');
      const html2canvas = html2canvasMod.default || html2canvasMod;
      const canvas = await html2canvas(poster, { scale: 2.2, backgroundColor: '#070a10', useCORS: true, logging: false });
      const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
      if (blob) {
        const file = new File([blob], `Cartelera_${club.replace(/[^A-Z0-9]+/g, '_')}.png`, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: `Cartelera ${club}`, text: txt.trim() });
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        mostrarToastRapido('Cartelera Descargada', '📸 Imagen PNG descargada lista para compartir en WhatsApp o redes.');
      }
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
    console.warn('Aviso exportando cartelera PNG:', e);
  } finally {
    if (btnEl) {
      btnEl.disabled = false;
      btnEl.innerHTML = prev;
    }
  }

  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(txt.trim())}`, '_blank');
};

// Exportación Vectorial A4 del Informe Ejecutivo Institucional en PDF
export async function exportarInformeEjecutivoPDF() {
  const res = compilarDatosGlobalesClub();
  const jspdfMod = await import('jspdf');
  const JsPDF = jspdfMod.jsPDF || jspdfMod.default;
  const doc = new JsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const club = (perfil.club || '11FUT MANAGER').toUpperCase();
  const fechaStr = new Date().toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' });

  // Encabezado Institucional
  doc.setFillColor(11, 16, 27);
  doc.rect(0, 0, 210, 30, 'F');
  doc.setDrawColor(212, 175, 55);
  doc.setLineWidth(0.8);
  doc.line(0, 30, 210, 30);

  doc.setTextColor(212, 175, 55);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('11FUT MANAGER • DIRECCION DEPORTIVA & EJECUTIVA', 14, 11);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(17);
  doc.text(`INFORME EJECUTIVO: ${club}`, 14, 20);

  doc.setTextColor(180, 190, 205);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Emitido: ${fechaStr}  |  Categorias activas: ${res.cats.length}`, 14, 26);

  let y = 38;

  // Bloque KPIs
  const kpis = [
    { label: 'JUGADORES ACTIVOS', val: String(res.totalJugadores) },
    { label: 'RECORD GLOBAL (V-E-D)', val: `${res.totalVictorias}V - ${res.totalEmpates}E - ${res.totalDerrotas}D` },
    { label: 'ASISTENCIA PROMEDIO', val: `${res.promedioAsistenciaClub}%` },
    { label: 'ENFERMERIA ACTIVA', val: `${res.totalLesionados} Jug.` }
  ];
  kpis.forEach((k, i) => {
    const x = 14 + i * 46.5;
    doc.setFillColor(245, 247, 250);
    doc.setDrawColor(210, 216, 226);
    doc.roundedRect(x, y, 44, 18, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(k.label, x + 22, y + 6, { align: 'center' });
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(k.val, x + 22, y + 14, { align: 'center' });
  });

  y += 26;

  // Tabla por Categorías
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('1. BALANCE DE RENDIMIENTO Y ASISTENCIA POR CATEGORIA', 14, y);
  y += 5;

  doc.setFillColor(15, 23, 42);
  doc.rect(14, y, 182, 7, 'F');
  doc.setTextColor(212, 175, 55);
  doc.setFontSize(8);
  const cols = [
    { t: 'CATEGORIA', x: 16 },
    { t: 'PLANTEL', x: 58 },
    { t: 'PJ', x: 78 },
    { t: 'PG-PE-PP', x: 92 },
    { t: 'GF / GC (DG)', x: 120 },
    { t: '% ASIST.', x: 152 },
    { t: 'LESIONADOS', x: 173 }
  ];
  cols.forEach(c => doc.text(c.t, c.x, y + 4.8));
  y += 7;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 41, 59);
  res.cats.forEach((cat, idx) => {
    if (y > 270) { doc.addPage(); y = 20; }
    const d = res.datosPorCategoria[cat];
    const dg = d.gf - d.gc;
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, y, 182, 6.8, 'F');
    }
    doc.setFont('helvetica', 'bold');
    doc.text(String(cat).slice(0, 22), 16, y + 4.6);
    doc.setFont('helvetica', 'normal');
    doc.text(String(d.jugadores.length), 62, y + 4.6);
    doc.text(String(d.pj), 79, y + 4.6);
    doc.text(`${d.vic}-${d.emp}-${d.der}`, 93, y + 4.6);
    doc.text(`${d.gf}/${d.gc} (${dg >= 0 ? '+' + dg : dg})`, 122, y + 4.6);
    doc.text(`${d.asistenciaPct}%`, 155, y + 4.6);
    doc.text(String(d.lesionadosCount), 180, y + 4.6);
    y += 6.8;
  });

  y += 8;

  // Enfermería activa
  if (y > 250) { doc.addPage(); y = 20; }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`2. PARTE MEDICO Y ENFERMERIA ACTIVA (${res.lesionadosClub.length})`, 14, y);
  y += 6;

  if (res.lesionadosClub.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(22, 163, 74);
    doc.text('Sin jugadores lesionados actualmente. Plantel 100% disponible.', 14, y);
    y += 8;
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 41, 59);
    res.lesionadosClub.slice(0, 14).forEach(l => {
      if (y > 275) { doc.addPage(); y = 20; }
      const linea = `• [${l.categoria}] ${l.nombre} — ${l.tipo} (${l.tiempo}) | Alta prevista: ${l.fechaAltaEstimada || '--'}`;
      doc.text(linea.slice(0, 105), 16, y);
      y += 5.5;
    });
    y += 4;
  }

  // Próximos Partidos
  if (y > 245) { doc.addPage(); y = 20; }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`3. PROXIMA JORNADA PROGRAMADA (${res.partidosProgramadosClub.length})`, 14, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  if (res.partidosProgramadosClub.length === 0) {
    doc.setTextColor(100, 116, 139);
    doc.text('No hay encuentros programados pendientes.', 14, y);
  } else {
    doc.setTextColor(30, 41, 59);
    res.partidosProgramadosClub.slice(0, 12).forEach(m => {
      if (y > 275) { doc.addPage(); y = 20; }
      const linea = `• [${m.categoria}] vs ${m.rival || 'Rival'} | ${m.fecha || ''} ${m.part || ''} | Sede: ${m.lugar || 'Por definir'}`;
      doc.text(linea.slice(0, 108), 16, y);
      y += 5.5;
    });
  }

  doc.save(`Informe_Ejecutivo_${club.replace(/[^A-Z0-9]+/g, '_')}.pdf`);
  mostrarToastRapido('Informe PDF Generado', '📄 Informe Ejecutivo Institucional descargado.');
}
window._adminExportarInformeEjecutivoPDF = exportarInformeEjecutivoPDF;

window._adminIrACategoria = (encCat) => {
  const catName = decodeURIComponent(encCat || '');
  if (!catName) return;
  setCategoriaActiva(catName);
  const selectorTactica = document.getElementById('selector-categoria-tactica');
  if (selectorTactica) selectorTactica.value = catName;
  if (typeof window._switchTab === 'function') {
    window._switchTab(1);
  }
};

window._abrirPizarraFullscreenAdmin = () => {
  if (typeof window._switchTab === 'function') {
    window._switchTab(1, false);
  }
  setTimeout(() => {
    const btnFullscreen = document.getElementById('btn-fs-A');
    if (btnFullscreen) btnFullscreen.click();
  }, 60);
};
