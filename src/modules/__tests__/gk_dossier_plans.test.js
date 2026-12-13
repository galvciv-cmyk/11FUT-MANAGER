import { describe, it, expect, beforeEach } from 'vitest';
import {
  perfil,
  categoriasData,
  TABLA_PLANES_SAAS,
  obtenerPlanPorDTs,
  tienePlanFisioterapia,
  tienePlanStaffEspecializado,
  asegurarPerfilesEspecializados,
  obtenerCategoriasActivasClub
} from '../state.js';
import { EJERCICIOS_DB, buildTacticalDiagramSVG } from '../training.js';
import { DOSSIER_DRILLS } from '../drillsDossier.js';
import { recopilarPorterosGlobales } from '../gkCoachPortal.js';
import { renderProfileSelector } from '../profileSelector.js';

describe('Planes Admin (Fisio + Porteros), Dossier Cracs y Portal Porteros', () => {
  beforeEach(() => {
    perfil.club = 'Academia Cracs Test';
    perfil.logo = 'https://example.com/club-logo.png';
    perfil.categorias = ['Sub-14', 'Sub-16'];
    perfil.profiles = [{ id: 'admin', nombre: 'Director', rol: 'ADMIN', pin: '1234', equipos: [] }];
    Object.keys(categoriasData).forEach(k => delete categoriasData[k]);
  });

  it('habilita FISIO y GK_COACH en todos los planes con Admin (2 DTs a 8 DTs) pero no en 1 DT', () => {
    expect(tienePlanFisioterapia(1)).toBe(false);
    expect(tienePlanStaffEspecializado(3)).toBe(true); // 2 DTs + 1 Admin
    expect(tienePlanStaffEspecializado(9)).toBe(true); // 8 DTs + 1 Admin

    TABLA_PLANES_SAAS.filter(p => p.dts >= 2).forEach(plan => {
      expect(plan.admin).toBe(true);
      expect(plan.fisio).toBe(true);
      expect(plan.gkCoach).toBe(true);
    });

    const plan10 = obtenerPlanPorDTs(10);
    expect(plan10.dts).toBe(10);
    expect(plan10.admin).toBe(true);
    expect(plan10.fisio).toBe(true);
    expect(plan10.gkCoach).toBe(true);

    perfil.maxPerfiles = 3; // Plan 2 DTs
    const creado = asegurarPerfilesEspecializados();
    expect(creado).toBe(true);
    expect(perfil.profiles.some(p => p.rol === 'FISIO' && p.id === 'fisio')).toBe(true);
    expect(perfil.profiles.some(p => p.rol === 'GK_COACH' && p.id === 'gk_coach')).toBe(true);
  });

  it('integra DOSSIER_DRILLS y categoría porteros en EJERCICIOS_DB con diagramas SVG', () => {
    expect(DOSSIER_DRILLS.length).toBeGreaterThanOrEqual(20);
    const ids = new Set(EJERCICIOS_DB.map(d => d.id));
    expect(ids.has('dos_cal_1')).toBe(true);
    expect(ids.has('dos_ron_1')).toBe(true);
    expect(ids.has('dos_auto_1')).toBe(true);
    expect(ids.has('por_f1')).toBe(true);
    expect(ids.has('por_c1')).toBe(true);

    const svgGk = buildTacticalDiagramSVG({ id: 'por_c1', cat: 'porteros', title: 'Duelo 1v1' });
    const svgRondo = buildTacticalDiagramSVG({ id: 'dos_ron_1', cat: 'rondos', title: 'Rondo 8x4+2' });
    expect(svgGk).toContain('<svg');
    expect(svgGk).toContain('PORTEROS');
    expect(svgRondo).toContain('DOSSIER CRACS');
  });

  it('recopilarPorterosGlobales agrupa porteros de todas las categorías con métricas y lesiones', () => {
    categoriasData['Sub-14'] = {
      plantel: { por: [{ nombre: 'Mateo Rojas', dorsal: 1 }], def: [], med: [], del: [] },
      stats: { 'Mateo Rojas': { pj: 5, mj: 300, gr: 2, rr: 10, vi: 3 } },
      lesiones: { 'Mateo Rojas': { tipo: 'Esguince muñeca' } },
      gkNotas: { 'Mateo Rojas': { evaluacion: 'Óptimo', texto: 'Buen juego aéreo' } }
    };
    categoriasData['Sub-16'] = {
      plantel: { por: ['Lucas Vera'], def: [], med: [], del: [] },
      stats: { 'Lucas Vera': { pj: 4, mj: 320, gr: 4, rr: 16, vi: 1 } },
      lesiones: {},
      gkNotas: {}
    };

    const res = recopilarPorterosGlobales();
    expect(res.porteros.length).toBe(2);
    const mateo = res.porteros.find(g => g.nombre === 'Mateo Rojas');
    const lucas = res.porteros.find(g => g.nombre === 'Lucas Vera');
    expect(mateo.lesionado).toBe(true);
    expect(mateo.pctAtajadas).toBe(80);
    expect(mateo.vallasInvictas).toBe(3);
    expect(lucas.lesionado).toBe(false);
    expect(lucas.pctAtajadas).toBe(75);
  });

  it('renderiza la burbuja de FISIO con logo del club + cruz médica y GK_COACH con logo + guantes', () => {
    document.body.innerHTML = '<div id="profile-selector-overlay" style="display:none;"></div>';
    perfil.maxPerfiles = 3;
    asegurarPerfilesEspecializados();

    renderProfileSelector(() => {}, true);
    const html = document.getElementById('profile-selector-overlay').innerHTML;

    expect(html).toContain('https://example.com/club-logo.png');
    expect(html).toContain('Fisioterapia &amp; Enfermería');
    expect(html).toContain('fill="#ef4444"'); // Cruz médica / ambulancia SVG
    expect(html).toContain('Preparador de Porteros');
    expect(html).toContain('🧤');
  });

  it('no inventa categorías activas para el Admin hasta que se creen en perfiles DT', () => {
    perfil.maxPerfiles = 3;
    perfil.categorias = ['Sub-14']; // posible residual sin datos reales
    perfil.profiles = [
      { id: 'admin', nombre: 'Director', rol: 'ADMIN', pin: '1234', equipos: [] }
    ];
    asegurarPerfilesEspecializados();

    expect(obtenerCategoriasActivasClub()).toEqual([]);

    perfil.profiles.push({
      id: 'dt_1',
      nombre: 'DT Luis',
      rol: 'DT',
      pin: '1111',
      equipos: ['Sub-15', 'Sub-17']
    });

    expect(obtenerCategoriasActivasClub()).toEqual(['Sub-15', 'Sub-17']);
  });
});
