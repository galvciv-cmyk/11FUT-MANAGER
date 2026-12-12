import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('../../services/firebase.js', () => ({
  db: null,
  auth: { currentUser: null },
  guardarFirebase: vi.fn(async () => true),
  sincronizarEstadoDesdeNube: vi.fn(async () => {}),
  hashPin: vi.fn(async (s) => 'h_' + s),
  getPublicId: vi.fn(() => 'pub_1'),
}));

import {
  perfil,
  DEFAULT_PERFIL,
  updatePerfil,
  setCategoriaActiva,
  categoriasData,
  tienePlanFisioterapia,
  asegurarPerfilFisioterapia,
} from '../state.js';
import {
  abrirModalLesion,
  guardarParteMedico,
  resetColaLesionados,
  getEntrenamientosData,
} from '../training.js';
import { renderPartidoCardHTML, construirTextoPartidoWA } from '../history.js';
import { recopilarLesionadosClub, renderPhysioPortal } from '../physioPortal.js';
import { compilarDatosGlobalesClub, renderAdminDashboard } from '../adminDashboard.js';

describe('Panel Admin 4 Pestañas, Cola de Lesionados, Bitácora Privada y Fisioterapia', () => {
  beforeEach(() => {
    localStorage.clear();
    resetColaLesionados();
    updatePerfil({
      ...DEFAULT_PERFIL,
      club: 'Academia Elite FC',
      maxPerfiles: 9,
      categorias: ['Sub-14', 'Sub-16'],
      categoriaActiva: 'Sub-14',
      profiles: [
        { id: 'admin', nombre: 'Director Deportivo', rol: 'ADMIN', pin: '1234', equipos: ['Dirección General'] },
        { id: 'dt_14', nombre: 'Profe Mateo', rol: 'DT', pin: '1111', equipos: ['Sub-14'] },
      ],
    });
    setCategoriaActiva('Sub-16');
    categoriasData['Sub-16'].plantel.def = ['Andrés Silva'];
    categoriasData['Sub-16'].lesiones = {};
    categoriasData['Sub-16'].asistencia = {};
    setCategoriaActiva('Sub-14');
    categoriasData['Sub-14'].plantel.del = ['Carlos Ruiz', 'Juan Pérez', 'Luis Gómez'];
    categoriasData['Sub-14'].lesiones = {};
    categoriasData['Sub-14'].asistencia = {};

    document.body.innerHTML = `
      <div id="modal-pasar-lista-wizard" style="display:none;"></div>
      <div id="modal-injury-report" style="display:none;">
        <div id="injury-queue-badge" style="display:none;"></div>
        <span id="injury-player-name"></span>
        <input id="injury-type-input" value="" />
        <input id="injury-time-input" value="" />
        <textarea id="injury-notes-input"></textarea>
        <button id="btn-save-medical-report"></button>
      </div>
      <div id="medical-injuries-list"></div>
      <div id="attendance-players-list"></div>
      <div id="admin-dashboard-container"></div>
      <div id="physio-portal-container"></div>
    `;
  });

  it('procesa una cola secuencial cuando se marcan múltiples jugadores lesionados sin perder ninguno', async () => {
    // Simular que el wizard de asistencia está abierto y se marcan 2 lesionados
    const wiz = document.getElementById('modal-pasar-lista-wizard');
    wiz.style.display = 'flex';

    abrirModalLesion('Carlos Ruiz', { categoria: 'Sub-14', origen: '🏋️ Entrenamiento', diferirSiWizardActivo: true });
    abrirModalLesion('Juan Pérez', { categoria: 'Sub-14', origen: '🏋️ Entrenamiento', diferirSiWizardActivo: true });

    // Mientras pasa lista, el modal médico no interrumpe
    expect(document.getElementById('modal-injury-report').style.display).toBe('none');

    // Al finalizar la lista se procesa el 1 de 2
    wiz.style.display = 'none';
    const { procesarSiguienteParteMedicoCola } = await import('../training.js');
    procesarSiguienteParteMedicoCola();

    expect(document.getElementById('modal-injury-report').style.display).toBe('flex');
    expect(document.getElementById('injury-player-name').textContent).toBe('Carlos Ruiz');
    expect(document.getElementById('injury-queue-badge').textContent).toContain('1 DE 2');

    document.getElementById('injury-type-input').value = 'Esguince leve';
    document.getElementById('injury-time-input').value = '10 días';
    await guardarParteMedico();

    // Automáticamente pasa al 2 de 2 sin cerrar el flujo
    expect(document.getElementById('modal-injury-report').style.display).toBe('flex');
    expect(document.getElementById('injury-player-name').textContent).toBe('Juan Pérez');
    expect(document.getElementById('injury-queue-badge').textContent).toContain('2 DE 2');

    document.getElementById('injury-type-input').value = 'Sobrecarga';
    document.getElementById('injury-time-input').value = '5 días';
    await guardarParteMedico();

    expect(document.getElementById('modal-injury-report').style.display).toBe('none');
    const lesiones = getEntrenamientosData('Sub-14').lesiones;
    expect(lesiones['Carlos Ruiz'].tipo).toBe('Esguince leve');
    expect(lesiones['Juan Pérez'].tipo).toBe('Sobrecarga');
  });

  it('mantiene las notas privadas y lesionados del partido confidenciales fuera del perfil público y WhatsApp', () => {
    const partido = {
      id: 'p_100',
      fecha: '2026-12-10',
      torneo: 'Liga Oficial',
      jornada: 'Jornada 6',
      rival: 'Deportivo Norte',
      gf: 2,
      gc: 1,
      notasPrivadas: 'Falta ajustar basculación en banda izquierda.',
      lesionadosPartido: [{ nombre: 'Luis Gómez', min: 42, tipo: 'Tirón aductor', dias: 14 }],
    };

    const htmlPrivado = renderPartidoCardHTML(partido, { esPublico: false });
    expect(htmlPrivado).toContain('BITÁCORA PRIVADA');
    expect(htmlPrivado).toContain('Falta ajustar basculación');
    expect(htmlPrivado).toContain('Luis Gómez');

    const htmlPublico = renderPartidoCardHTML(partido, { esPublico: true });
    expect(htmlPublico).not.toContain('BITÁCORA PRIVADA');
    expect(htmlPublico).not.toContain('Falta ajustar basculación');
    expect(htmlPublico).not.toContain('Tirón aductor');

    const textoWA = construirTextoPartidoWA(partido);
    expect(textoWA).not.toContain('Falta ajustar basculación');
    expect(textoWA).not.toContain('Tirón aductor');
  });

  it('habilita automáticamente el perfil Fisioterapia / Enfermería en el Plan de 8 DTs y consolida lesionados del club', () => {
    expect(tienePlanFisioterapia(9)).toBe(true);
    expect(tienePlanFisioterapia(3)).toBe(true);
    expect(tienePlanFisioterapia(1)).toBe(false);

    const agregado = asegurarPerfilFisioterapia();
    expect(agregado).toBe(true);
    const fisioProf = perfil.profiles.find(p => p.rol === 'FISIO');
    expect(fisioProf).toBeDefined();
    expect(fisioProf.nombre).toContain('Fisioterapia');

    getEntrenamientosData('Sub-16').lesiones['Andrés Silva'] = {
      tipo: 'Contractura gemelo',
      tiempo: '6 días',
      diasEstimados: 6,
      origen: '⚽ Partido vs Caracas FC',
      fechaInicio: '2026-12-09',
      fechaAltaEstimada: '2026-12-15',
      bitacora: [],
    };

    const { lesionados } = recopilarLesionadosClub();
    expect(lesionados.some(l => l.nombre === 'Andrés Silva' && l.categoria === 'Sub-16')).toBe(true);

    const physioCont = document.getElementById('physio-portal-container');
    renderPhysioPortal(physioCont);
    expect(physioCont.innerHTML).toContain('Andrés Silva');
    expect(physioCont.innerHTML).toContain('Contractura gemelo');
  });

  it('compila asistencia real y renderiza las 4 pestañas del nuevo Panel Ejecutivo Admin', () => {
    getEntrenamientosData('Sub-14').asistencia['2026-12-10'] = {
      'Carlos Ruiz': 'presente',
      'Juan Pérez': 'ausente',
    };
    getEntrenamientosData('Sub-14').lesiones['Juan Pérez'] = {
      tipo: 'Esguince',
      tiempo: '7 días',
      diasEstimados: 7,
      fechaInicio: '2026-12-10',
      fechaAltaEstimada: '2026-12-17',
    };

    const res = compilarDatosGlobalesClub();
    expect(res.promedioAsistenciaClub).toBe(50);
    expect(res.totalLesionados).toBe(1);

    const admCont = document.getElementById('admin-dashboard-container');
    renderAdminDashboard(admCont);
    expect(admCont.textContent).toContain('RESUMEN & SUPERVISIÓN');
    expect(admCont.textContent).toContain('ASISTENCIA & ENFERMERÍA');
    expect(admCont.textContent).toContain('CARTELERA MATCHDAY');
    expect(admCont.textContent).toContain('JUGADORES & STAFF');
    expect(admCont.textContent).toContain('50%');

    window._adminSwitchSubtab('asistencia');
    expect(admCont.textContent).toContain('CONTROL DE ASISTENCIA MULTI-CATEGORÍA');
    expect(admCont.textContent).toContain('Juan Pérez');
  });
});
