/**
 * Motor Vectorial 3D de Uniformes, Camisetas y Chalecos de Banquillo (11FUT MANAGER)
 * Genera camisetas SVG de alta definición con pliegues, sombras, cuellos deportivos,
 * 6 diseños clásicos, colores personalizables y chaleco (peto) superpuesto para suplentes.
 */

export const KIT_DESIGNS = [
  { id: 'liso', nombre: 'Clásico Liso' },
  { id: 'rayas', nombre: 'Rayas Verticales' },
  { id: 'franja', nombre: 'Franja al Pecho' },
  { id: 'banda', nombre: 'Banda Cruzada' },
  { id: 'mitades', nombre: 'Mitad y Mitad' },
  { id: 'mangas', nombre: 'Mangas Contraste' }
];

export const KIT_COLOR_PALETTE = [
  '#e11d48', // Rojo Intenso
  '#7f1d1d', // Vinotinto / Granate
  '#1d4ed8', // Azul Rey
  '#0f172a', // Azul Marino Oscuro
  '#38bdf8', // Celeste
  '#15803d', // Verde Fútbol
  '#facc15', // Amarillo Oro
  '#d4af37', // Dorado Institucional
  '#f97316', // Naranja
  '#7e22ce', // Morado
  '#ffffff', // Blanco Puro
  '#111111'  // Negro Puro
];

export const CHALECO_COLOR_PALETTE = [
  { id: 'auto', hex: 'auto', nombre: 'Auto Contraste' },
  { id: 'lima', hex: '#bef264', nombre: 'Verde Flúor' },
  { id: 'amarillo', hex: '#fde047', nombre: 'Amarillo Neón' },
  { id: 'naranja', hex: '#fb923c', nombre: 'Naranja Flúor' },
  { id: 'celeste', hex: '#38bdf8', nombre: 'Celeste' },
  { id: 'rosa', hex: '#f472b6', nombre: 'Rosa Flúor' }
];

export const KIT_QUICK_PRESETS = [
  { id: 'albirrojo', nombre: 'Albirrojo', diseno: 'rayas', color1: '#dc2626', color2: '#ffffff', porColor1: '#111827', porColor2: '#d4af37', visitaColor1: '#111827', visitaColor2: '#dc2626' },
  { id: 'blaugrana', nombre: 'Blaugrana', diseno: 'rayas', color1: '#1e3a8a', color2: '#b91c1c', porColor1: '#facc15', porColor2: '#111827', visitaColor1: '#facc15', visitaColor2: '#1e3a8a' },
  { id: 'blanco_real', nombre: 'Blanco Real', diseno: 'liso', color1: '#ffffff', color2: '#d4af37', porColor1: '#15803d', porColor2: '#ffffff', visitaColor1: '#0f172a', visitaColor2: '#d4af37' },
  { id: 'azul_oro', nombre: 'Azul y Oro', diseno: 'franja', color1: '#1e3a8a', color2: '#facc15', porColor1: '#15803d', porColor2: '#ffffff', visitaColor1: '#ffffff', visitaColor2: '#1e3a8a' },
  { id: 'banda_roja', nombre: 'Banda Roja', diseno: 'banda', color1: '#ffffff', color2: '#dc2626', porColor1: '#16a34a', porColor2: '#ffffff', visitaColor1: '#111827', visitaColor2: '#dc2626' },
  { id: 'bianconero', nombre: 'Blanquinegro', diseno: 'rayas', color1: '#ffffff', color2: '#111111', porColor1: '#2563eb', porColor2: '#ffffff', visitaColor1: '#111111', visitaColor2: '#d4af37' },
  { id: 'vinotinto', nombre: 'Vinotinto Oro', diseno: 'liso', color1: '#6b1224', color2: '#d4af37', porColor1: '#111827', porColor2: '#38bdf8', visitaColor1: '#ffffff', visitaColor2: '#6b1224' },
  { id: 'artillero', nombre: 'Rojo Mangas', diseno: 'mangas', color1: '#dc2626', color2: '#ffffff', porColor1: '#0f172a', porColor2: '#34d399', visitaColor1: '#facc15', visitaColor2: '#1e3a8a' },
  { id: 'verdiblanco', nombre: 'Verdiblanco', diseno: 'rayas', color1: '#15803d', color2: '#ffffff', porColor1: '#0f172a', porColor2: '#facc15', visitaColor1: '#0f172a', visitaColor2: '#15803d' },
  { id: 'mitad_clasico', nombre: 'Bicolor Mitad', diseno: 'mitades', color1: '#1d4ed8', color2: '#ffffff', porColor1: '#dc2626', porColor2: '#ffffff', visitaColor1: '#111111', visitaColor2: '#38bdf8' }
];

export const DEFAULT_KIT_DESIGN = {
  activo: false,
  diseno: 'liso',
  color1: '#dc2626',
  color2: '#ffffff',
  porDiseno: 'liso',
  porColor1: '#15803d',
  porColor2: '#ffffff',
  visitaDiseno: 'liso',
  visitaColor1: '#facc15',
  visitaColor2: '#111827',
  chalecoColor: 'auto'
};

function normalizarHex(color, fallback = '#dc2626') {
  if (!color || typeof color !== 'string') return fallback;
  const c = color.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(c) || /^#[0-9a-fA-F]{3}$/.test(c)) return c;
  return fallback;
}

function hexToRgb(hex) {
  const h = normalizarHex(hex, '#ffffff').replace('#', '');
  const full = h.length === 3 ? h.split('').map(x => x + x).join('') : h;
  return {
    r: parseInt(full.slice(0, 2), 16) || 0,
    g: parseInt(full.slice(2, 4), 16) || 0,
    b: parseInt(full.slice(4, 6), 16) || 0
  };
}

function esColorMuyClaro(hex) {
  const { r, g, b } = hexToRgb(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.82;
}

/**
 * Elige un color de chaleco de alto contraste respecto a la camiseta que lleva debajo,
 * o respeta el color fijo seleccionado por el entrenador.
 */
export function resolverColorChaleco(colorCamiseta = '#dc2626', chalecoPreferido = 'auto') {
  if (chalecoPreferido && chalecoPreferido !== 'auto' && /^#[0-9a-fA-F]{3,6}$/.test(chalecoPreferido.trim())) {
    return chalecoPreferido.trim();
  }

  const { r, g, b } = hexToRgb(colorCamiseta);
  // Si la camiseta ya es amarilla, lima o verde brillante, usar naranja flúor para máximo contraste
  const esAmarilloOVerde = (g > 115 && r > 140 && b < 110) || (g > 110 && g > r * 1.15 && g > b * 1.15);
  if (esAmarilloOVerde) {
    return '#fb923c'; // Naranja Flúor
  }
  return '#bef264'; // Verde Lima Flúor clásico de banquillo profesional
}

/**
 * Construye el fragmento SVG interno del chaleco / peto sin mangas (dejando ver cuello, mangas y borde inferior del uniforme).
 */
function construirCapaChalecoSVG(bibColor) {
  const cBib = normalizarHex(bibColor, '#bef264');
  // Silueta de peto deportivo sin mangas: tirantes sobre hombros, escote redondo amplio, sisas curvas y borde inferior a y=99
  const bibPath = 'M 43.5,15.5 L 49.5,17 Q 60,36 70.5,17 L 76.5,15.5 L 79.5,17.5 Q 76.5,35 83.2,45.5 L 83.2,98.5 Q 60,102.5 36.8,98.5 L 36.8,45.5 Q 43.5,35 40.5,17.5 Z';

  return `
  <!-- Chaleco / Peto Deportivo de Suplente Superpuesto -->
  <g class="training-bib-layer">
    <path d="${bibPath}" fill="${cBib}" fill-opacity="0.95"/>
    <!-- Textura microperforada sutil y volumen del peto -->
    <path d="${bibPath}" fill="url(#shade-3d)"/>
    <!-- Costuras y ribete elástico oscuro en cuello, sisas y cintura -->
    <path d="${bibPath}" fill="none" stroke="#1e293b" stroke-width="1.75" stroke-linejoin="round"/>
    <!-- Cintas elásticas laterales del peto -->
    <rect x="35.6" y="68" width="2.8" height="7" rx="1" fill="#0f172a"/>
    <rect x="81.6" y="68" width="2.8" height="7" rx="1" fill="#0f172a"/>
    <!-- Pequeña etiqueta deportiva en el pecho del peto -->
    <rect x="65" y="47" width="8" height="3.2" rx="1" fill="rgba(15,23,42,0.45)"/>
  </g>`;
}

/**
 * Genera un SVG transparente únicamente con el chaleco/peto para superponer sobre camisetas PNG personalizadas o de galería.
 */
export function generarChalecoOverlaySVG(colorBaseCamiseta = '#15803d', chalecoPreferido = 'auto') {
  const bibColor = resolverColorChaleco(colorBaseCamiseta, chalecoPreferido);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
  <defs>
    <linearGradient id="shade-3d" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#000000" stop-opacity="0.22"/>
      <stop offset="50%" stop-color="#ffffff" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0.24"/>
    </linearGradient>
  </defs>
  ${construirCapaChalecoSVG(bibColor)}
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Genera un data-URI SVG nítido con silueta deportiva realista, sombras 3D, cuello, puños
 * y opción de chaleco de suplente superpuesto (`conChaleco: true`).
 */
export function generarCamisetaSVG({
  diseno = 'liso',
  color1 = '#dc2626',
  color2 = '#ffffff',
  conChaleco = false,
  colorChaleco = 'auto'
} = {}) {
  const c1 = normalizarHex(color1, '#dc2626');
  const c2 = normalizarHex(color2, '#ffffff');
  const strokeBorde = esColorMuyClaro(c1) && esColorMuyClaro(c2) ? '#475569' : 'rgba(15,23,42,0.72)';

  const jerseyPath = 'M 43,14 L 50,20 Q 60,24 70,20 L 77,14 L 108,30 L 97,52 L 84,46 L 84,106 Q 60,110 36,106 L 36,46 L 23,52 L 12,30 Z';
  const torsoPath = 'M 43,14 L 50,20 Q 60,24 70,20 L 77,14 L 84,32 L 84,106 Q 60,110 36,106 L 36,32 Z';

  let patternLayer = '';

  switch (diseno) {
    case 'rayas':
      patternLayer = `
        <rect x="41" y="12" width="7.5" height="100" fill="${c2}"/>
        <rect x="56.25" y="12" width="7.5" height="100" fill="${c2}"/>
        <rect x="71.5" y="12" width="7.5" height="100" fill="${c2}"/>
      `;
      break;

    case 'franja':
      patternLayer = `
        <rect x="34" y="44" width="52" height="22" fill="${c2}"/>
        <rect x="34" y="41" width="52" height="1.6" fill="${c2}" opacity="0.85"/>
        <rect x="34" y="67.4" width="52" height="1.6" fill="${c2}" opacity="0.85"/>
      `;
      break;

    case 'banda':
      patternLayer = `
        <polygon points="34,14 48,14 88,96 88,110 74,110 34,28" fill="${c2}"/>
      `;
      break;

    case 'mitades':
      patternLayer = `
        <rect x="60" y="10" width="52" height="104" fill="${c2}"/>
        <polygon points="12,30 36,18 36,48 23,52" fill="${c2}"/>
      `;
      break;

    case 'mangas':
      patternLayer = `
        <polygon points="10,26 43,14 36,34 36,54 22,54" fill="${c2}"/>
        <polygon points="110,26 77,14 84,34 84,54 98,54" fill="${c2}"/>
      `;
      break;

    case 'liso':
    default:
      patternLayer = `
        <path d="M 43,15 L 15,29" stroke="${c2}" stroke-width="2.4" opacity="0.85"/>
        <path d="M 77,15 L 105,29" stroke="${c2}" stroke-width="2.4" opacity="0.85"/>
      `;
      break;
  }

  const cuffColor = diseno === 'mangas' ? c1 : c2;
  const bibLayerHTML = conChaleco
    ? construirCapaChalecoSVG(resolverColorChaleco(c1, colorChaleco))
    : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
  <defs>
    <clipPath id="clip-jersey">
      <path d="${jerseyPath}"/>
    </clipPath>
    <clipPath id="clip-torso">
      <path d="${torsoPath}"/>
    </clipPath>
    <linearGradient id="shade-3d" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#000000" stop-opacity="0.24"/>
      <stop offset="22%" stop-color="#000000" stop-opacity="0.05"/>
      <stop offset="50%" stop-color="#ffffff" stop-opacity="0.16"/>
      <stop offset="78%" stop-color="#000000" stop-opacity="0.05"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0.26"/>
    </linearGradient>
    <linearGradient id="vert-sheen" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.14"/>
      <stop offset="45%" stop-color="#ffffff" stop-opacity="0.0"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0.18"/>
    </linearGradient>
  </defs>

  <!-- Base completa de camiseta -->
  <g clip-path="url(#clip-jersey)">
    <rect x="0" y="0" width="120" height="120" fill="${c1}"/>
    ${(diseno === 'rayas' || diseno === 'franja' || diseno === 'banda')
      ? `<g clip-path="url(#clip-torso)">${patternLayer}</g>`
      : patternLayer}

    <!-- Puños deportivos en mangas -->
    <polygon points="10,27 16,24 27,49 21,53" fill="${cuffColor}"/>
    <polygon points="110,27 104,24 93,49 99,53" fill="${cuffColor}"/>

    <!-- Costuras raglán y pliegues sutiles -->
    <path d="M 43,14 L 36,46" stroke="rgba(0,0,0,0.22)" stroke-width="1.2" fill="none"/>
    <path d="M 77,14 L 84,46" stroke="rgba(0,0,0,0.22)" stroke-width="1.2" fill="none"/>

    <!-- Iluminación y volumen 3D -->
    <rect x="0" y="0" width="120" height="120" fill="url(#shade-3d)"/>
    <rect x="0" y="0" width="120" height="120" fill="url(#vert-sheen)"/>
  </g>

  <!-- Cuello deportivo en V con interior oscuro 3D -->
  <path d="M 44,14 Q 60,21 76,14 L 71,21 Q 60,26 49,21 Z" fill="#151922"/>
  <path d="M 42.5,14.5 L 50,22.5 L 60,26.5 L 70,22.5 L 77.5,14.5" fill="none" stroke="${c2}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M 42.5,14.5 L 50,22.5 L 60,26.5 L 70,22.5 L 77.5,14.5" fill="none" stroke="rgba(0,0,0,0.28)" stroke-width="0.9" stroke-linejoin="round"/>

  <!--Contorno exterior definido -->
  <path d="${jerseyPath}" fill="none" stroke="${strokeBorde}" stroke-width="1.8" stroke-linejoin="round"/>
  ${bibLayerHTML}
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
