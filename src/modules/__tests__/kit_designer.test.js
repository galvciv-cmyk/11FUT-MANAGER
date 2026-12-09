// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { DEFAULT_PERFIL, perfil, updatePerfil, updatePlantel } from '../state.js';
import { KIT_DESIGNS, KIT_QUICK_PRESETS, generarCamisetaSVG } from '../kitDesigner.js';
import { getImg, renderCamisetaBanquilloHTML } from '../tactics.js';

describe('Diseñador Vectorial 3D de Uniformes (6 Diseños + Colores + Presets)', () => {
  beforeEach(() => {
    localStorage.clear();
    updatePerfil({ ...DEFAULT_PERFIL });
  });

  it('genera data-URI SVG válido para los 6 diseños de camiseta con los colores elegidos', () => {
    expect(KIT_DESIGNS).toHaveLength(6);
    expect(KIT_QUICK_PRESETS.length).toBeGreaterThanOrEqual(8);

    KIT_DESIGNS.forEach(d => {
      const uri = generarCamisetaSVG({ diseno: d.id, color1: '#6b1224', color2: '#d4af37' });
      expect(uri.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true);
      const decoded = decodeURIComponent(uri.split(',')[1]);
      expect(decoded).toContain('#6b1224');
      expect(decoded).toContain('#d4af37');
      expect(decoded).toContain('<svg');
    });
  });

  it('devuelve las camisetas diseñadas en getImg() para titular, portero, suplente y visita cuando kitDesign.activo es true', () => {
    updatePerfil({
      ...DEFAULT_PERFIL,
      kitDesign: {
        activo: true,
        diseno: 'rayas',
        color1: '#1e3a8a',
        color2: '#b91c1c',
        porDiseno: 'liso',
        porColor1: '#15803d',
        porColor2: '#ffffff',
        visitaDiseno: 'banda',
        visitaColor1: '#ffffff',
        visitaColor2: '#dc2626'
      }
    });

    const imgTitular = decodeURIComponent(getImg('A', 'titular'));
    expect(imgTitular).toContain('#1e3a8a');
    expect(imgTitular).toContain('#b91c1c');

    const imgPortero = decodeURIComponent(getImg('A', 'por'));
    expect(imgPortero).toContain('#15803d');

    const imgVisita = decodeURIComponent(getImg('A', 'rival'));
    expect(imgVisita).toContain('#dc2626');
  });

  it('mantiene prioridad máxima para PNGs personalizados subidos por el club en customKits', () => {
    updatePerfil({
      ...DEFAULT_PERFIL,
      customKits: { local: 'https://example.com/mi-camiseta-sponsor.png' },
      kitDesign: {
        activo: true,
        diseno: 'franja',
        color1: '#1e3a8a',
        color2: '#facc15'
      }
    });

    expect(getImg('A', 'titular')).toBe('https://example.com/mi-camiseta-sponsor.png');
  });

  it('renderiza el diseñador interactivo completo tanto en Configuración como en el Proceso de Registro (Wizard)', async () => {
    document.body.innerHTML = `
      <div id="cfg-kit-designer-A"></div>
      <div id="wiz-kit-designer"></div>
      <div id="cfg-kit-gallery-A"></div>
      <div id="wiz-kit-gallery"></div>
    `;
    const { renderKitDesignerUI } = await import('../config.js');
    renderKitDesignerUI('A');

    const cfgHtml = document.getElementById('cfg-kit-designer-A').innerHTML;
    const wizHtml = document.getElementById('wiz-kit-designer').innerHTML;

    expect(cfgHtml).toContain('DISEÑADOR DE UNIFORME');
    expect(wizHtml).toContain('DISEÑADOR DE UNIFORME');
    expect(wizHtml).toContain('Rayas Verticales');
    expect(wizHtml).toContain('Banda Cruzada');
  });

  it('viste en el banquillo a los jugadores suplentes con su uniforme + chaleco y a los porteros suplentes con uniforme de portero + chaleco', () => {
    updatePerfil({
      ...DEFAULT_PERFIL,
      kitDesign: {
        activo: true,
        diseno: 'rayas',
        color1: '#1e3a8a',
        color2: '#b91c1c',
        porDiseno: 'liso',
        porColor1: '#15803d',
        porColor2: '#ffffff',
        chalecoColor: '#fde047'
      }
    });
    updatePlantel({
      por: ['Luis Vega', 'Arquero Suplente'],
      def: ['Defensa Suplente'],
      med: [],
      del: []
    });

    const htmlJugadorBanca = renderCamisetaBanquilloHTML('A', 'Defensa Suplente');
    const svgJugadorDec = decodeURIComponent(htmlJugadorBanca);
    expect(svgJugadorDec).toContain('#1e3a8a'); // Uniforme de jugador configurado
    expect(svgJugadorDec).toContain('training-bib-layer'); // Chaleco superpuesto
    expect(svgJugadorDec).toContain('#fde047'); // Color del chaleco

    const htmlPorteroBanca = renderCamisetaBanquilloHTML('A', 'Arquero Suplente');
    const svgPorteroDec = decodeURIComponent(htmlPorteroBanca);
    expect(svgPorteroDec).toContain('#15803d'); // Uniforme de portero configurado
    expect(svgPorteroDec).toContain('training-bib-layer'); // Chaleco superpuesto
    expect(svgPorteroDec).toContain('#fde047');
  });
});
