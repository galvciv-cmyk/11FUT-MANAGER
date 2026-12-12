import { perfil, plantel, KITS, autoSaveLocal, categoriasData } from "./state.js";
import { generarCamisetaSVG, generarChalecoOverlaySVG } from "./kitDesigner.js";
import { guardarFirebase } from "../services/firebase.js";
import { mostrarNotificacionApp, mostrarConfirmacionApp } from "./config.js";

export function limpiarCanchaYBanco(eq = 'A') {
  mostrarConfirmacionApp('Limpiar Cancha y Banco', '¿Estás seguro de quitar todos los jugadores seleccionados y dejarlos LIBRES?', () => {
    plantel[`tit_${eq}`] = [];
    plantel[`sup_${eq}`] = [];
    plantel[`capitan_${eq}`] = '';

    actualizarTactica(eq);
    renderSuplentes(eq);
    autoSaveLocal();
    guardarFirebase();
    mostrarNotificacionApp('Cancha Limpia', 'Todos los puestos han sido dejados LIBRES.');
  });
}
window._limpiarCanchaYBanco = (eq) => limpiarCanchaYBanco(eq);

export const FORMACIONES = {
  "11": {
    "1-4-4-2": [
      { x: 50, y: 88.5, cat: "por", pos: "POR" },
      { x: 23, y: 70, cat: "def", pos: "LI" },
      { x: 40, y: 73, cat: "def", pos: "DFC" },
      { x: 60, y: 73, cat: "def", pos: "DFC" },
      { x: 77, y: 70, cat: "def", pos: "LD" },
      { x: 23, y: 44, cat: "med", pos: "MI" },
      { x: 40, y: 48, cat: "med", pos: "MC" },
      { x: 60, y: 48, cat: "med", pos: "MC" },
      { x: 77, y: 44, cat: "med", pos: "MD" },
      { x: 37, y: 22, cat: "del", pos: "DC" },
      { x: 63, y: 22, cat: "del", pos: "DC" }
    ],
    "1-4-3-3": [
      { x: 50, y: 88.5, cat: "por", pos: "POR" },
      { x: 23, y: 70, cat: "def", pos: "LI" },
      { x: 40, y: 73, cat: "def", pos: "DFC" },
      { x: 60, y: 73, cat: "def", pos: "DFC" },
      { x: 77, y: 70, cat: "def", pos: "LD" },
      { x: 34, y: 48, cat: "med", pos: "MC" },
      { x: 50, y: 54, cat: "med", pos: "MCD" },
      { x: 66, y: 48, cat: "med", pos: "MC" },
      { x: 25, y: 24, cat: "del", pos: "EI" },
      { x: 50, y: 20, cat: "del", pos: "DC" },
      { x: 75, y: 24, cat: "del", pos: "ED" }
    ],
    "1-4-2-3-1": [
      { x: 50, y: 88.5, cat: "por", pos: "POR" },
      { x: 23, y: 70, cat: "def", pos: "LI" },
      { x: 40, y: 73, cat: "def", pos: "DFC" },
      { x: 60, y: 73, cat: "def", pos: "DFC" },
      { x: 77, y: 70, cat: "def", pos: "LD" },
      { x: 38, y: 56, cat: "med", pos: "MCD" },
      { x: 62, y: 56, cat: "med", pos: "MCD" },
      { x: 24, y: 36, cat: "med", pos: "MI" },
      { x: 50, y: 38, cat: "med", pos: "MCO" },
      { x: 76, y: 36, cat: "med", pos: "MD" },
      { x: 50, y: 20, cat: "del", pos: "DC" }
    ],
    "1-4-1-4-1": [
      { x: 50, y: 88.5, cat: "por", pos: "POR" },
      { x: 23, y: 70, cat: "def", pos: "LI" },
      { x: 40, y: 73, cat: "def", pos: "DFC" },
      { x: 60, y: 73, cat: "def", pos: "DFC" },
      { x: 77, y: 70, cat: "def", pos: "LD" },
      { x: 50, y: 58, cat: "med", pos: "MCD" },
      { x: 23, y: 40, cat: "med", pos: "MI" },
      { x: 40, y: 44, cat: "med", pos: "MC" },
      { x: 60, y: 44, cat: "med", pos: "MC" },
      { x: 77, y: 40, cat: "med", pos: "MD" },
      { x: 50, y: 20, cat: "del", pos: "DC" }
    ],
    "1-4-3-2-1": [
      { x: 50, y: 88.5, cat: "por", pos: "POR" },
      { x: 23, y: 70, cat: "def", pos: "LI" },
      { x: 40, y: 73, cat: "def", pos: "DFC" },
      { x: 60, y: 73, cat: "def", pos: "DFC" },
      { x: 77, y: 70, cat: "def", pos: "LD" },
      { x: 32, y: 52, cat: "med", pos: "MC" },
      { x: 50, y: 56, cat: "med", pos: "MCD" },
      { x: 68, y: 52, cat: "med", pos: "MC" },
      { x: 37, y: 34, cat: "med", pos: "MCO" },
      { x: 63, y: 34, cat: "med", pos: "MCO" },
      { x: 50, y: 20, cat: "del", pos: "DC" }
    ],
    "1-3-5-2": [
      { x: 50, y: 88.5, cat: "por", pos: "POR" },
      { x: 28, y: 73, cat: "def", pos: "DFC" },
      { x: 50, y: 75, cat: "def", pos: "DFC" },
      { x: 72, y: 73, cat: "def", pos: "DFC" },
      { x: 23, y: 48, cat: "med", pos: "CAD" },
      { x: 38, y: 50, cat: "med", pos: "MC" },
      { x: 50, y: 54, cat: "med", pos: "MCD" },
      { x: 62, y: 50, cat: "med", pos: "MC" },
      { x: 77, y: 48, cat: "med", pos: "CAD" },
      { x: 37, y: 22, cat: "del", pos: "DC" },
      { x: 63, y: 22, cat: "del", pos: "DC" }
    ],
    "1-3-4-3": [
      { x: 50, y: 88.5, cat: "por", pos: "POR" },
      { x: 28, y: 73, cat: "def", pos: "DFC" },
      { x: 50, y: 75, cat: "def", pos: "DFC" },
      { x: 72, y: 73, cat: "def", pos: "DFC" },
      { x: 23, y: 48, cat: "med", pos: "MI" },
      { x: 40, y: 52, cat: "med", pos: "MC" },
      { x: 60, y: 52, cat: "med", pos: "MC" },
      { x: 77, y: 48, cat: "med", pos: "MD" },
      { x: 25, y: 24, cat: "del", pos: "EI" },
      { x: 50, y: 20, cat: "del", pos: "DC" },
      { x: 75, y: 24, cat: "del", pos: "ED" }
    ],
    "1-5-3-2": [
      { x: 50, y: 88.5, cat: "por", pos: "POR" },
      { x: 23, y: 68, cat: "def", pos: "CAD" },
      { x: 36, y: 73, cat: "def", pos: "DFC" },
      { x: 50, y: 75, cat: "def", pos: "DFC" },
      { x: 64, y: 73, cat: "def", pos: "DFC" },
      { x: 77, y: 68, cat: "def", pos: "CAD" },
      { x: 34, y: 48, cat: "med", pos: "MC" },
      { x: 50, y: 52, cat: "med", pos: "MCD" },
      { x: 66, y: 48, cat: "med", pos: "MC" },
      { x: 37, y: 22, cat: "del", pos: "DC" },
      { x: 63, y: 22, cat: "del", pos: "DC" }
    ],
    "1-5-4-1": [
      { x: 50, y: 88.5, cat: "por", pos: "POR" },
      { x: 23, y: 68, cat: "def", pos: "CAD" },
      { x: 36, y: 73, cat: "def", pos: "DFC" },
      { x: 50, y: 75, cat: "def", pos: "DFC" },
      { x: 64, y: 73, cat: "def", pos: "DFC" },
      { x: 77, y: 68, cat: "def", pos: "CAD" },
      { x: 25, y: 44, cat: "med", pos: "MI" },
      { x: 41, y: 48, cat: "med", pos: "MC" },
      { x: 59, y: 48, cat: "med", pos: "MC" },
      { x: 75, y: 44, cat: "med", pos: "MD" },
      { x: 50, y: 20, cat: "del", pos: "DC" }
    ],
    "1-4-5-1": [
      { x: 50, y: 88.5, cat: "por", pos: "POR" },
      { x: 23, y: 70, cat: "def", pos: "LI" },
      { x: 40, y: 73, cat: "def", pos: "DFC" },
      { x: 60, y: 73, cat: "def", pos: "DFC" },
      { x: 77, y: 70, cat: "def", pos: "LD" },
      { x: 23, y: 44, cat: "med", pos: "MI" },
      { x: 36, y: 48, cat: "med", pos: "MC" },
      { x: 50, y: 52, cat: "med", pos: "MCD" },
      { x: 64, y: 48, cat: "med", pos: "MC" },
      { x: 77, y: 44, cat: "med", pos: "MD" },
      { x: 50, y: 20, cat: "del", pos: "DC" }
    ]
  },
  "8": {
    "1-3-3-1": [
      { x: 50, y: 88.5, cat: "por", pos: "POR" },
      { x: 25, y: 68, cat: "def", pos: "DFC" },
      { x: 50, y: 72, cat: "def", pos: "DFC" },
      { x: 75, y: 68, cat: "def", pos: "DFC" },
      { x: 25, y: 44, cat: "med", pos: "MC" },
      { x: 50, y: 48, cat: "med", pos: "MC" },
      { x: 75, y: 44, cat: "med", pos: "MC" },
      { x: 50, y: 22, cat: "del", pos: "DC" }
    ],
    "1-3-2-2": [
      { x: 50, y: 88.5, cat: "por", pos: "POR" },
      { x: 25, y: 68, cat: "def", pos: "DFC" },
      { x: 50, y: 72, cat: "def", pos: "DFC" },
      { x: 75, y: 68, cat: "def", pos: "DFC" },
      { x: 36, y: 46, cat: "med", pos: "MC" },
      { x: 64, y: 46, cat: "med", pos: "MC" },
      { x: 36, y: 22, cat: "del", pos: "DC" },
      { x: 64, y: 22, cat: "del", pos: "DC" }
    ],
    "1-2-4-1": [
      { x: 50, y: 88.5, cat: "por", pos: "POR" },
      { x: 34, y: 70, cat: "def", pos: "DFC" },
      { x: 66, y: 70, cat: "def", pos: "DFC" },
      { x: 23, y: 46, cat: "med", pos: "MI" },
      { x: 41, y: 48, cat: "med", pos: "MC" },
      { x: 59, y: 48, cat: "med", pos: "MC" },
      { x: 77, y: 46, cat: "med", pos: "MD" },
      { x: 50, y: 22, cat: "del", pos: "DC" }
    ],
    "1-2-3-2": [
      { x: 50, y: 88.5, cat: "por", pos: "POR" },
      { x: 34, y: 70, cat: "def", pos: "DFC" },
      { x: 66, y: 70, cat: "def", pos: "DFC" },
      { x: 25, y: 46, cat: "med", pos: "MI" },
      { x: 50, y: 48, cat: "med", pos: "MC" },
      { x: 75, y: 46, cat: "med", pos: "MD" },
      { x: 36, y: 22, cat: "del", pos: "DC" },
      { x: 64, y: 22, cat: "del", pos: "DC" }
    ],
    "1-4-2-1": [
      { x: 50, y: 88.5, cat: "por", pos: "POR" },
      { x: 23, y: 70, cat: "def", pos: "LI" },
      { x: 41, y: 73, cat: "def", pos: "DFC" },
      { x: 59, y: 73, cat: "def", pos: "DFC" },
      { x: 77, y: 70, cat: "def", pos: "LD" },
      { x: 36, y: 46, cat: "med", pos: "MC" },
      { x: 64, y: 46, cat: "med", pos: "MC" },
      { x: 50, y: 22, cat: "del", pos: "DC" }
    ],
    "1-3-1-3": [
      { x: 50, y: 88.5, cat: "por", pos: "POR" },
      { x: 25, y: 70, cat: "def", pos: "DFC" },
      { x: 50, y: 74, cat: "def", pos: "DFC" },
      { x: 75, y: 70, cat: "def", pos: "DFC" },
      { x: 50, y: 50, cat: "med", pos: "MCD" },
      { x: 25, y: 24, cat: "del", pos: "EI" },
      { x: 50, y: 20, cat: "del", pos: "DC" },
      { x: 75, y: 24, cat: "del", pos: "ED" }
    ]
  },
  "5": {
    "1-2-2": [
      { x: 50, y: 88.5, cat: "por", pos: "POR" },
      { x: 32, y: 64, cat: "def", pos: "CIE" },
      { x: 68, y: 64, cat: "def", pos: "CIE" },
      { x: 32, y: 28, cat: "del", pos: "PIV" },
      { x: 68, y: 28, cat: "del", pos: "PIV" }
    ],
    "1-1-2-1": [
      { x: 50, y: 88.5, cat: "por", pos: "POR" },
      { x: 50, y: 68, cat: "def", pos: "CIE" },
      { x: 25, y: 46, cat: "med", pos: "ALA" },
      { x: 75, y: 46, cat: "med", pos: "ALA" },
      { x: 50, y: 22, cat: "del", pos: "PIV" }
    ],
    "1-3-1": [
      { x: 50, y: 88.5, cat: "por", pos: "POR" },
      { x: 25, y: 64, cat: "med", pos: "ALA" },
      { x: 50, y: 68, cat: "def", pos: "CIE" },
      { x: 75, y: 64, cat: "med", pos: "ALA" },
      { x: 50, y: 22, cat: "del", pos: "PIV" }
    ],
    "1-4-0": [
      { x: 50, y: 88.5, cat: "por", pos: "POR" },
      { x: 25, y: 55, cat: "med", pos: "UNI" },
      { x: 41, y: 55, cat: "med", pos: "UNI" },
      { x: 59, y: 55, cat: "med", pos: "UNI" },
      { x: 75, y: 55, cat: "med", pos: "UNI" }
    ],
    "1-2-1-1": [
      { x: 50, y: 88.5, cat: "por", pos: "POR" },
      { x: 32, y: 68, cat: "def", pos: "CIE" },
      { x: 68, y: 68, cat: "def", pos: "CIE" },
      { x: 50, y: 45, cat: "med", pos: "ALA" },
      { x: 50, y: 22, cat: "del", pos: "PIV" }
    ],
    "1-1-3": [
      { x: 50, y: 88.5, cat: "por", pos: "POR" },
      { x: 50, y: 68, cat: "def", pos: "CIE" },
      { x: 25, y: 26, cat: "del", pos: "ALA" },
      { x: 50, y: 22, cat: "del", pos: "PIV" },
      { x: 75, y: 26, cat: "del", pos: "ALA" }
    ]
  }
};

export function renderSelectEsquemas(eq) {
  const select = document.getElementById(`esquema-${eq}`);
  if (!select) return;

  const modoSelect = document.getElementById(`modo-${eq}`);
  if (modoSelect && !modoSelect.dataset.userChanged && perfil.modoPredeterminado) {
    modoSelect.value = perfil.modoPredeterminado;
  }
  const modo = modoSelect?.value || perfil.modoPredeterminado || '11';

  const activePlantel = (categoriasData && perfil.categoriaActiva && categoriasData[perfil.categoriaActiva])
    ? categoriasData[perfil.categoriaActiva].plantel
    : (plantel || {});

  let targetEsquema = select.dataset.userSelected === 'true'
    ? select.value
    : (activePlantel[`esquema_${eq}`] || perfil.esquemaPredeterminado || select.value || '1-4-4-2');

  const baseEsquemas = FORMACIONES[modo] ? Object.keys(FORMACIONES[modo]) : ['1-4-4-2'];
  let html = '';

  if (perfil.esquemasCustom && perfil.esquemasCustom.length) {
    const customs = perfil.esquemasCustom.filter(c => c.modo === modo);
    if (customs.length > 0) {
      html += '<optgroup label="⭐ Mis Esquemas Guardados">';
      customs.forEach(c => {
        html += '<option value="custom_' + c.id + '">⭐ ' + c.nombre + '</option>';
      });
      html += '</optgroup>';
    }
  }

  html += '<optgroup label="📋 Esquemas Estándar">';
  baseEsquemas.forEach(esq => {
    html += '<option value="' + esq + '">' + esq + '</option>';
  });
  html += '</optgroup>';

  select.innerHTML = html;

  if (targetEsquema) {
    select.value = targetEsquema;
  }
  if (!select.value && select.options.length > 0) {
    select.selectedIndex = 0;
  }
}

export function guardarEsquemaCustom(eq) {
  const modal = document.getElementById('modal');
  const modalContent = document.getElementById('modal-content');
  if (!modal || !modalContent) return;

  modalContent.innerHTML = `
    <div class="modal-title">💾 GUARDAR ESQUEMA PERSONALIZADO</div>
    <div class="card" style="margin:0;">
      <label style="font-size:12px;color:var(--oro);font-weight:700;">Nombre para este esquema táctico:</label>
      <input type="text" id="custom-scheme-name-input" placeholder="ej. Presión Alta 4-3-3" style="margin-top:6px;margin-bottom:10px;">
      
      <label style="display:flex;align-items:center;gap:8px;font-size:12px;color:#fff;margin-bottom:14px;cursor:pointer;background:#0d0d0d;padding:8px 10px;border-radius:6px;border:1px solid #333;">
        <input type="checkbox" id="custom-scheme-favorito-chk" checked style="width:16px;height:16px;accent-color:var(--oro);">
        <span>⭐ Establecer como <strong>esquema favorito / predeterminado</strong> del club</span>
      </label>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <button class="btn btn-gold" onclick="window._confirmarGuardarEsquema('${eq}')">✅ GUARDAR</button>
        <button class="btn btn-gray" onclick="document.getElementById('modal').style.display='none'">CANCELAR</button>
      </div>
    </div>
  `;

  modal.style.display = 'flex';
  document.getElementById('custom-scheme-name-input')?.focus();
}

window._confirmarGuardarEsquema = async (eq) => {
  const input = document.getElementById('custom-scheme-name-input');
  if (!input) return;
  const nombre = input.value.trim();
  if (!nombre) {
    mostrarNotificacionApp('Nombre Requerido', 'Ingresa un nombre para el esquema.', false);
    return;
  }

  const modo = document.getElementById(`modo-${eq}`)?.value || '11';
  const customPos = (plantel[`pos_custom_${eq}`] || {});
  const esquemaBase = document.getElementById(`esquema-${eq}`)?.value || '1-4-4-2';
  const formBase = (FORMACIONES[modo] && FORMACIONES[modo][esquemaBase]) || FORMACIONES["11"]["1-4-4-2"];

  const posiciones = formBase.map((slot, i) => {
    const posActual = customPos[i];
    return {
      x: posActual ? posActual.x : slot.x,
      y: posActual ? posActual.y : slot.y,
      cat: slot.cat,
      pos: slot.pos
    };
  });

  const nuevoEsquema = {
    id: Date.now().toString(),
    nombre: nombre,
    modo,
    posiciones
  };

  if (!perfil.esquemasCustom) perfil.esquemasCustom = [];
  perfil.esquemasCustom.push(nuevoEsquema);

  const esFavorito = document.getElementById('custom-scheme-favorito-chk')?.checked;
  if (esFavorito) {
    perfil.modoPredeterminado = modo;
    perfil.esquemaPredeterminado = `custom_${nuevoEsquema.id}`;
  }

  renderSelectEsquemas('A');
  renderSelectEsquemas('B');

  const select = document.getElementById(`esquema-${eq}`);
  if (select) select.value = `custom_${nuevoEsquema.id}`;

  document.getElementById('modal').style.display = 'none';

  autoSaveLocal();
  await guardarFirebase();
  actualizarTactica(eq);

  if (typeof window._renderEsquemaPredeterminadoUI === 'function') {
    window._renderEsquemaPredeterminadoUI();
  }

  mostrarNotificacionApp('Esquema Guardado', `✅ Esquema **${nombre}** guardado con éxito.${esFavorito ? ' ⭐ Se estableció como tu esquema táctico favorito predeterminado.' : ' Ya puedes agregarlo a favoritos en Configuración.'}`);
};

const YELLOW_KIT_SVG = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 60 60"><path d="M 18,12 L 24,18 L 36,18 L 42,12 L 54,20 L 46,28 L 44,26 L 44,52 L 16,52 L 16,26 L 14,28 L 6,20 Z" fill="%23ffd700" stroke="%23222222" stroke-width="2.5"/><path d="M 24,18 Q 30,24 36,18" fill="none" stroke="%23222222" stroke-width="2.5"/></svg>`;
const DEFAULT_RED_KIT_SVG = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 60 60"><path d="M 18,12 L 24,18 L 36,18 L 42,12 L 54,20 L 46,28 L 44,26 L 44,52 L 16,52 L 16,26 L 14,28 L 6,20 Z" fill="%23e21e22" stroke="%23ffffff" stroke-width="2.5"/><path d="M 24,18 Q 30,24 36,18" fill="none" stroke="%23ffffff" stroke-width="2.5"/></svg>`;

const EQUIPMENT_SVGS = {
  mina: `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 40 40"><rect x="2" y="2" width="36" height="36" rx="8" fill="#e65100" stroke="#b71c1c" stroke-width="2.5"/><circle cx="20" cy="20" r="12" fill="#ff9800"/><circle cx="20" cy="20" r="6" fill="#e65100"/></svg>`,
  valla: `<svg xmlns="http://www.w3.org/2000/svg" width="44" height="20" viewBox="0 0 60 20"><rect x="4" y="2" width="6" height="16" rx="2" fill="#212121"/><rect x="50" y="2" width="6" height="16" rx="2" fill="#212121"/><rect x="8" y="6" width="44" height="8" rx="2" fill="#d50000" stroke="#b71c1c" stroke-width="1.5"/></svg>`,
  porteria_grande: `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="35" viewBox="0 0 100 40"><rect x="5" y="5" width="90" height="30" fill="none" stroke="#b0bec5" stroke-width="3.5"/><path d="M5 5 L95 5 M5 35 L95 35 M5 5 L5 35 M95 5 L95 35 M20 5 L20 35 M35 5 L35 35 M50 5 L50 35 M65 5 L65 35 M80 5 L80 35 M5 15 L95 15 M5 25 L95 25" stroke="#ffffff" stroke-width="1.2"/><circle cx="5" cy="35" r="4" fill="none" stroke="#37474f" stroke-width="2.5"/><circle cx="95" cy="35" r="4" fill="none" stroke="#37474f" stroke-width="2.5"/></svg>`,
  mini_porteria: `<svg xmlns="http://www.w3.org/2000/svg" width="50" height="28" viewBox="0 0 60 30"><path d="M 5 25 A 25 20 0 0 1 55 25 Z" fill="rgba(255,255,255,0.25)" stroke="#546e7a" stroke-width="3"/><path d="M 5 25 A 25 20 0 0 1 55 25" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-dasharray="3 3"/><line x1="5" y1="25" x2="55" y2="25" stroke="#d50000" stroke-width="4.5" stroke-linecap="round"/><circle cx="5" cy="25" r="3.5" fill="#212121"/><circle cx="55" cy="25" r="3.5" fill="#212121"/></svg>`,
  cono: `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 30 30"><polygon points="15,2 5,26 25,26" fill="#ff6d00" stroke="#e65100" stroke-width="1.5"/><rect x="3" y="24" width="24" height="4" rx="1" fill="#e65100"/></svg>`,
  balon: `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#ffffff" stroke="#111111" stroke-width="2.5"/><polygon points="20,13 25,17 23,23 17,23 15,17" fill="#111111"/><line x1="20" y1="13" x2="20" y2="3" stroke="#111111" stroke-width="2"/><polygon points="16,3 24,3 20,7" fill="#111111"/><line x1="25" y1="17" x2="35" y2="13" stroke="#111111" stroke-width="2"/><polygon points="35,13 38,19 32,20" fill="#111111"/><line x1="23" y1="23" x2="31" y2="32" stroke="#111111" stroke-width="2"/><polygon points="31,32 25,37 25,31" fill="#111111"/><line x1="17" y1="23" x2="9" y2="32" stroke="#111111" stroke-width="2"/><polygon points="9,32 15,37 15,31" fill="#111111"/><line x1="15" y1="17" x2="5" y2="13" stroke="#111111" stroke-width="2"/><polygon points="5,13 2,19 8,20" fill="#111111"/><circle cx="20" cy="20" r="18" fill="none" stroke="#111111" stroke-width="2"/></svg>`
};

export function getImg(eq, tipo) {
  const custom = perfil.customKits || {};

  if (tipo === 'visita' || tipo === 'visitante' || tipo === 'rival') {
    if (custom.visita) return custom.visita;
  }
  if (tipo === 'por_visita' || tipo === 'portero_visita' || tipo === 'por_rival' || tipo === 'portero_rival') {
    if (custom.portero_visita) return custom.portero_visita;
  }
  if (tipo === 'por' || tipo === 'por_local' || tipo === 'portero_local' || tipo === 'por_sup') {
    if (custom.portero_local && tipo !== 'por_sup') return custom.portero_local;
  }
  if (tipo === 'sup') {
    if (custom.sup_local) return custom.sup_local;
  }
  if (tipo === 'ct') {
    if (custom.ct) return custom.ct;
  }
  if (tipo === 'local' || tipo === 'titular' || tipo === 'campo') {
    if (custom.local) return custom.local;
  }

  // 2. Diseñador Vectorial 3D del Club (6 diseños + colores + chaleco en banquillo)
  const kd = perfil.kitDesign;
  if (kd && kd.activo) {
    const colorBib = kd.chalecoColor || 'auto';
    if (tipo === 'por_visita' || tipo === 'portero_visita' || tipo === 'por_rival' || tipo === 'portero_rival') {
      return generarCamisetaSVG({ diseno: 'liso', color1: '#f97316', color2: '#111827' });
    }
    if (tipo === 'visita' || tipo === 'visitante' || tipo === 'rival') {
      return generarCamisetaSVG({
        diseno: kd.visitaDiseno || 'liso',
        color1: kd.visitaColor1 || '#facc15',
        color2: kd.visitaColor2 || '#111827'
      });
    }
    if (tipo === 'por_sup') {
      if (custom.portero_local) return custom.portero_local;
      return generarCamisetaSVG({
        diseno: kd.porDiseno || 'liso',
        color1: kd.porColor1 || '#15803d',
        color2: kd.porColor2 || '#ffffff',
        conChaleco: true,
        colorChaleco: colorBib
      });
    }
    if (tipo === 'por' || tipo === 'por_local' || tipo === 'portero_local') {
      if (custom.portero_local) return custom.portero_local;
      return generarCamisetaSVG({
        diseno: kd.porDiseno || 'liso',
        color1: kd.porColor1 || '#15803d',
        color2: kd.porColor2 || '#ffffff'
      });
    }
    if (tipo === 'sup') {
      if (custom.local) return custom.local;
      return generarCamisetaSVG({
        diseno: kd.diseno || 'liso',
        color1: kd.color1 || '#dc2626',
        color2: kd.color2 || '#ffffff',
        conChaleco: true,
        colorChaleco: colorBib
      });
    }
    if (tipo === 'ct') {
      const kitIdCt = perfil.kitA || 'predeterminado';
      const kitObjCt = (KITS && KITS.length) ? (KITS.find(k => k.id === kitIdCt) || KITS[0]) : null;
      return (kitObjCt && kitObjCt.ct) || 'https://res.cloudinary.com/djhpfdklk/image/upload/v1778985193/cuerpo_tecnico_ysxrjt.png';
    }
    return generarCamisetaSVG({
      diseno: kd.diseno || 'liso',
      color1: kd.color1 || '#dc2626',
      color2: kd.color2 || '#ffffff'
    });
  }

  if (tipo === 'sup' && custom.local) return custom.local;
  if (tipo === 'por_sup' && custom.portero_local) return custom.portero_local;

  const kitId = perfil.kitA || 'predeterminado';
  const kitObj = (KITS && KITS.length) ? (KITS.find(k => k.id === kitId) || KITS[0]) : null;
  if (tipo === 'por_rival' || tipo === 'portero_rival') {
    return (kitObj && (kitObj.portero_visita || kitObj.visita)) ? (kitObj.portero_visita || kitObj.visita) : YELLOW_KIT_SVG;
  }
  if (tipo === 'visitante' || tipo === 'rival') {
    return (kitObj && (kitObj.visita || kitObj.visitante)) ? (kitObj.visita || kitObj.visitante) : YELLOW_KIT_SVG;
  }
  if (!kitObj) return DEFAULT_RED_KIT_SVG;
  if (tipo === 'por' || tipo === 'por_local' || tipo === 'portero_local' || tipo === 'por_sup') {
    return kitObj.portero_local || kitObj.local || DEFAULT_RED_KIT_SVG;
  }
  if (tipo === 'sup') return kitObj.sup_local || kitObj.local || DEFAULT_RED_KIT_SVG;
  if (tipo === 'ct')  return kitObj.ct || 'https://res.cloudinary.com/djhpfdklk/image/upload/v1778985193/cuerpo_tecnico_ysxrjt.png';
  return kitObj.local || DEFAULT_RED_KIT_SVG;
}

/**
 * Renderiza la camiseta de un suplente en el banquillo:
 * - Si el jugador pertenece a plantel.por (Portero Suplente): viste uniforme de Portero + Chaleco.
 * - Si es Jugador de Campo Suplente: viste uniforme de Jugador + Chaleco.
 * - Funciona tanto con el Diseñador Vectorial 3D como con PNGs subidos o kits clásicos de galería.
 */
export function renderCamisetaBanquilloHTML(eq, nombreJugador = '', imgStyle = '') {
  const cleanName = (nombreJugador || '').trim();
  const esPorteroSup = Boolean(cleanName && !cleanName.startsWith('SUP ') && Array.isArray(plantel.por) && plantel.por.includes(cleanName));
  const custom = perfil.customKits || {};
  const kd = perfil.kitDesign || {};
  const colorBib = kd.chalecoColor || 'auto';

  if (esPorteroSup) {
    // Si usa el diseñador vectorial y NO tiene un PNG propio de portero, el SVG de 'por_sup' ya trae uniforme de portero + chaleco integrado
    if (kd.activo && !custom.portero_local) {
      return `<img src="${getImg(eq, 'por_sup')}" alt="Portero Suplente" ${imgStyle ? `style="${imgStyle}"` : ''}>`;
    }
    // Si usa PNG de galería o PNG propio de portero, superponemos el chaleco sin mangas sobre el uniforme de portero
    const basePor = custom.portero_local || getImg(eq, 'por');
    const bibOverlay = generarChalecoOverlaySVG(kd.porColor1 || '#15803d', colorBib);
    return `
      <img src="${basePor}" alt="Portero Suplente" ${imgStyle ? `style="${imgStyle}"` : ''}>
      <img src="${bibOverlay}" alt="Chaleco" style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none;z-index:3;">
    `;
  }

  // Jugador de campo suplente
  if (custom.sup_local) {
    return `<img src="${custom.sup_local}" alt="Suplente" ${imgStyle ? `style="${imgStyle}"` : ''}>`;
  }
  if (custom.local) {
    const bibOverlay = generarChalecoOverlaySVG(kd.color1 || '#dc2626', colorBib);
    return `
      <img src="${custom.local}" alt="Suplente" ${imgStyle ? `style="${imgStyle}"` : ''}>
      <img src="${bibOverlay}" alt="Chaleco" style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none;z-index:3;">
    `;
  }
  return `<img src="${getImg(eq, 'sup')}" alt="Suplente" ${imgStyle ? `style="${imgStyle}"` : ''}>`;
}

export let vistaCanchaActiva = { A: 'completa' };
export let modoPizarraActivo = { A: 'partido' };
export let fichasLibres = { A: [] };

export function setVistaCancha(eq, vista) {
  vistaCanchaActiva[eq] = vista;
  const canchaWrapper = document.getElementById(`cancha-${eq}`);
  const layout = document.getElementById(`pizarra-${eq}`);
  const isFS = layout ? layout.classList.contains('fullscreen') : false;

  if (canchaWrapper) {
    const isMitad = vista === 'mitad';
    canchaWrapper.classList.toggle('vista-mitad', isMitad);
    if (isFS) {
      canchaWrapper.classList.toggle('horizontal', !isMitad);
    }
  }
  const selFs = document.getElementById(`vista-cancha-fs-${eq}`);
  if (selFs && selFs.value !== vista) selFs.value = vista;
  actualizarTactica(eq);
}

export function setModoPizarra(eq, modo) {
  modoPizarraActivo[eq] = modo;
  const contLibreFs = document.getElementById(`cont-modo-libre-fs-${eq}`);
  if (contLibreFs) {
    contLibreFs.style.display = modo === 'libre' ? 'flex' : 'none';
  }
  const selFs = document.getElementById(`modo-pizarra-fs-${eq}`);
  if (selFs && selFs.value !== modo) selFs.value = modo;
  actualizarTactica(eq);
}

export function agregarFichaLibre(eq, tipo = 'local') {
  if (!fichasLibres[eq]) fichasLibres[eq] = [];
  const num = fichasLibres[eq].filter(f => f.tipo === tipo).length + 1;
  let nombre = '';
  if (tipo === 'local') nombre = `L${num}`;
  else if (tipo === 'por_local') nombre = `POR L${num}`;
  else if (tipo === 'rival') nombre = `R${num}`;
  else if (tipo === 'por_rival') nombre = `POR R${num}`;
  else nombre = '';
  
  fichasLibres[eq].push({
    id: Date.now().toString() + Math.random().toString().slice(2, 5),
    tipo,
    x: 35 + (Math.random() * 30),
    y: 35 + (Math.random() * 30),
    nombre,
    rot: 0,
    scale: 1.0
  });
  
  actualizarTactica(eq);
}

export function rotateFicha(eq, id, delta = 10) {
  const item = (fichasLibres[eq] || []).find(f => f.id === id);
  if (item) {
    item.rot = ((item.rot || 0) + delta) % 360;
    const tokenCamisa = document.querySelector(`#cancha-${eq} .jugador-token[data-free-id="${id}"] .token-camisa`);
    if (tokenCamisa) {
      tokenCamisa.style.transform = `rotate(${item.rot}deg) scale(${item.scale || 1.0})`;
    }
  }
}

export function scaleFicha(eq, id, delta = 0.1) {
  const item = (fichasLibres[eq] || []).find(f => f.id === id);
  if (item) {
    item.scale = Math.max(0.2, Math.min(4.0, (item.scale || 1.0) + delta));
    const tokenCamisa = document.querySelector(`#cancha-${eq} .jugador-token[data-free-id="${id}"] .token-camisa`);
    if (tokenCamisa) {
      tokenCamisa.style.transform = `rotate(${item.rot || 0}deg) scale(${item.scale})`;
    }
  }
}

export function limpiarFichasLibres(eq) {
  fichasLibres[eq] = [];
  actualizarTactica(eq);
}

export function abrirModalSustitucion(eq = 'A') {
  const modalSub = document.getElementById('modal-sustitucion');
  const selSale = document.getElementById('sub-sale-titular');
  const selEntra = document.getElementById('sub-entra-suplente');
  if (!modalSub || !selSale || !selEntra) return;

  const titulares = (plantel[`tit_${eq}`] || []).map((n, i) => ({ nombre: n && n !== 'LIBRE' ? n : `Posición #${i+1}`, idx: i }));
  const suplentes = (plantel[`sup_${eq}`] || []).map((n, i) => ({ nombre: n || `Suplente #${i+1}`, idx: i }));

  selSale.innerHTML = titulares.map(t => `<option value="${t.idx}">${t.nombre}</option>`).join('');
  selEntra.innerHTML = suplentes.map(s => `<option value="${s.idx}">${s.nombre}</option>`).join('');

  modalSub.style.display = 'flex';
}

export function ejecutarSustitucion(eq = 'A') {
  const selSale = document.getElementById('sub-sale-titular');
  const selEntra = document.getElementById('sub-entra-suplente');
  if (!selSale || !selEntra) return;

  const saleIdx = parseInt(selSale.value);
  const entraIdx = parseInt(selEntra.value);

  if (isNaN(saleIdx) || isNaN(entraIdx)) return;

  const titularQueSale = (plantel[`tit_${eq}`] || [])[saleIdx] || `Posición #${saleIdx+1}`;
  const suplenteQueEntra = (plantel[`sup_${eq}`] || [])[entraIdx] || `Suplente #${entraIdx+1}`;

  if (!plantel[`tit_${eq}`]) plantel[`tit_${eq}`] = [];
  if (!plantel[`sup_${eq}`]) plantel[`sup_${eq}`] = [];

  plantel[`tit_${eq}`][saleIdx] = suplenteQueEntra;
  plantel[`sup_${eq}`][entraIdx] = titularQueSale;

  if (plantel[`capitan_${eq}`] === titularQueSale) {
    plantel[`capitan_${eq}`] = suplenteQueEntra;
  }

  document.getElementById('modal-sustitucion').style.display = 'none';
  actualizarTactica(eq);
  renderSuplentes(eq);
  autoSaveLocal();
  guardarFirebase();

  mostrarNotificacionApp('Sustitución Realizada', `🔄 Sale ${titularQueSale} (🔴) ➔ Entra ${suplenteQueEntra} (🟢)`);
}

const drawingState = {
  A: { mode: 'none', arrowStyle: 'solid', pencilStyle: 'solid', color: '#d4af37', width: 4, isDashed: false, isDrawing: false, startX: 0, startY: 0, lastX: 0, lastY: 0 },
  B: { mode: 'none', arrowStyle: 'solid', pencilStyle: 'solid', color: '#d4af37', width: 4, isDashed: false, isDrawing: false, startX: 0, startY: 0, lastX: 0, lastY: 0 }
};

export function setPencilStyle(eq, pencilStyle) {
  drawingState[eq].pencilStyle = pencilStyle;
  drawingState[eq].mode = 'pencil';

  const pFs = document.getElementById(`sub-panel-pencil-fs-${eq}`);
  if (pFs) pFs.style.display = 'flex';

  document.querySelectorAll(`#sub-panel-pencil-fs-${eq} .subtool-btn`).forEach(btn => {
    btn.classList.toggle('active', btn.dataset.pencilStyle === pencilStyle);
  });

  ['pencil', 'arrow', 'line', 'eraser', 'none'].forEach(m => {
    const btnFs = document.getElementById(`btn-${m}-fs-${eq}`);
    if (btnFs) btnFs.classList.toggle('active', m === 'pencil');
  });

  const canvas = document.getElementById(`canvas-${eq}`);
  if (canvas) {
    canvas.style.pointerEvents = 'auto';
    canvas.style.cursor = 'crosshair';
  }
}
window._setPencilStyle = setPencilStyle;

export function setArrowStyle(eq, arrowStyle) {
  drawingState[eq].arrowStyle = arrowStyle;
  drawingState[eq].mode = 'arrow';

  const pFs = document.getElementById(`sub-panel-arrows-fs-${eq}`);
  if (pFs) pFs.style.display = 'flex';

  document.querySelectorAll(`#sub-panel-arrows-fs-${eq} .subtool-btn`).forEach(btn => {
    btn.classList.toggle('active', btn.dataset.arrowStyle === arrowStyle);
  });

  ['pencil', 'arrow', 'line', 'eraser', 'none'].forEach(m => {
    const btnFs = document.getElementById(`btn-${m}-fs-${eq}`);
    if (btnFs) btnFs.classList.toggle('active', m === 'arrow');
  });

  const canvas = document.getElementById(`canvas-${eq}`);
  if (canvas) {
    canvas.style.pointerEvents = 'auto';
    canvas.style.cursor = 'crosshair';
  }
}
window._setArrowStyle = setArrowStyle;

export function setDrawingMode(eq, mode) {
  let targetSubPanel = null;
  if (mode === 'pencil') targetSubPanel = document.getElementById(`sub-panel-pencil-fs-${eq}`);
  else if (mode === 'arrow') targetSubPanel = document.getElementById(`sub-panel-arrows-fs-${eq}`);
  else if (mode === 'line') targetSubPanel = document.getElementById(`sub-panel-line-fs-${eq}`);

  const isAlreadyOpen = targetSubPanel && (targetSubPanel.style.display === 'flex');

  // Ocultar todos los subpaneles primero para alternar limpiamente
  ['pencil', 'arrows', 'line'].forEach(type => {
    const p = document.getElementById(`sub-panel-${type}-fs-${eq}`);
    if (p) p.style.display = 'none';
  });

  if (isAlreadyOpen) {
    // Si el subpanel de esta herramienta ya estaba abierto, cerrar y volver a selección limpia
    drawingState[eq].mode = 'none';
    ['pencil', 'arrow', 'line', 'eraser', 'none'].forEach(m => {
      const btnFs = document.getElementById(`btn-${m}-fs-${eq}`);
      if (btnFs) btnFs.classList.toggle('active', m === 'none');
    });
    const canvas = document.getElementById(`canvas-${eq}`);
    if (canvas) {
      canvas.style.pointerEvents = 'none';
      canvas.style.cursor = 'default';
    }
    return;
  }

  // Si no estaba abierto, activar el modo y desplegar su subpanel
  drawingState[eq].mode = mode;

  if (targetSubPanel) {
    targetSubPanel.style.display = 'flex';
  }

  if (mode === 'line') {
    const existingLine = document.querySelector(`#cancha-${eq} .linea-ajustable-wrapper`);
    if (!existingLine) {
      agregarLineaAjustable(eq, 'solid');
    }
  }

  ['pencil', 'arrow', 'line', 'eraser', 'none'].forEach(m => {
    const btnFs = document.getElementById(`btn-${m}-fs-${eq}`);
    if (btnFs) btnFs.classList.toggle('active', m === mode);
  });

  const canvas = document.getElementById(`canvas-${eq}`);
  if (canvas) {
    const isDrawingCanvas = (mode === 'pencil' || mode === 'arrow' || mode === 'eraser');
    canvas.style.pointerEvents = isDrawingCanvas ? 'auto' : 'none';
    canvas.style.cursor = isDrawingCanvas ? 'crosshair' : 'default';
  }
}
window._setDrawingMode = setDrawingMode;

export function agregarLineaAjustable(eq = 'A', style = 'solid') {
  const cancha = document.getElementById(`cancha-${eq}`);
  if (!cancha) return;

  saveCanvasState(eq);
  const lineWrap = document.createElement('div');
  lineWrap.className = 'linea-ajustable-wrapper';
  lineWrap.dataset.style = style;

  const color = drawingState[eq].color || '#d4af37';
  const strokeW = drawingState[eq].width || 4;
  const isDash = style === 'dashed';

  lineWrap.innerHTML = `
    <svg class="linea-ajustable-svg" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;">
      <line class="line-path" x1="30%" y1="50%" x2="70%" y2="50%" stroke="${color}" stroke-width="${strokeW}" ${isDash ? 'stroke-dasharray="8,8"' : ''} />
      ${style === 'blocked' ? `<line class="line-tbar" x1="70%" y1="42%" x2="70%" y2="58%" stroke="${color}" stroke-width="${strokeW + 2}" />` : ''}
    </svg>
    <div class="line-handle p1" style="left:30%;top:50%;" title="Punto 1 (Arrastra para ajustar)">●</div>
    <div class="line-handle p2" style="left:70%;top:50%;" title="Punto 2 (Arrastra para ajustar)">●</div>
    <button class="btn-del-line" title="Eliminar línea" onclick="this.parentElement.remove();">×</button>
  `;

  cancha.appendChild(lineWrap);
  initLineaAjustableHandles(lineWrap, cancha);
}

window._agregarLineaAjustable = agregarLineaAjustable;

function initLineaAjustableHandles(lineWrap, cancha) {
  const p1 = lineWrap.querySelector('.p1');
  const p2 = lineWrap.querySelector('.p2');
  const linePath = lineWrap.querySelector('.line-path');
  const tBar = lineWrap.querySelector('.line-tbar');

  let pos1 = { x: 30, y: 50 };
  let pos2 = { x: 70, y: 50 };

  const updateLine = () => {
    linePath.setAttribute('x1', `${pos1.x}%`);
    linePath.setAttribute('y1', `${pos1.y}%`);
    linePath.setAttribute('x2', `${pos2.x}%`);
    linePath.setAttribute('y2', `${pos2.y}%`);

    if (tBar) {
      const containerRect = cancha.getBoundingClientRect();
      const x1Px = (pos1.x / 100) * containerRect.width;
      const y1Px = (pos1.y / 100) * containerRect.height;
      const x2Px = (pos2.x / 100) * containerRect.width;
      const y2Px = (pos2.y / 100) * containerRect.height;

      const angle = Math.atan2(y2Px - y1Px, x2Px - x1Px);
      const capLen = 14;
      const perpAngle = angle + Math.PI / 2;

      const tx1 = ((x2Px + capLen * Math.cos(perpAngle)) / (containerRect.width || 1)) * 100;
      const ty1 = ((y2Px + capLen * Math.sin(perpAngle)) / (containerRect.height || 1)) * 100;
      const tx2 = ((x2Px - capLen * Math.cos(perpAngle)) / (containerRect.width || 1)) * 100;
      const ty2 = ((y2Px - capLen * Math.sin(perpAngle)) / (containerRect.height || 1)) * 100;

      tBar.setAttribute('x1', `${tx1}%`);
      tBar.setAttribute('y1', `${ty1}%`);
      tBar.setAttribute('x2', `${tx2}%`);
      tBar.setAttribute('y2', `${ty2}%`);
    }
  };

  const makeHandleDraggable = (handle, posObj) => {
    let isDragging = false;
    const onStart = (e) => {
      e.stopPropagation();
      isDragging = true;
    };
    const onMove = (e) => {
      if (!isDragging) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const rect = cancha.getBoundingClientRect();
      let newX = ((clientX - rect.left) / rect.width) * 100;
      let newY = ((clientY - rect.top) / rect.height) * 100;
      posObj.x = Math.max(2, Math.min(98, newX));
      posObj.y = Math.max(2, Math.min(98, newY));
      handle.style.left = `${posObj.x}%`;
      handle.style.top = `${posObj.y}%`;
      updateLine();
    };
    const onEnd = () => { isDragging = false; };

    handle.addEventListener('mousedown', onStart);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onEnd);
    handle.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onEnd);
  };

  makeHandleDraggable(p1, pos1);
  makeHandleDraggable(p2, pos2);
  updateLine();
}

export function setDrawingColor(eq, color) {
  drawingState[eq].color = color;
  document.querySelectorAll(`#colors-${eq} .color-dot, #colors-fs-${eq} .color-dot`).forEach(el => {
    el.classList.toggle('active', el.dataset.color === color);
  });
}
window._setDrawingColor = setDrawingColor;

export function setLineWidth(eq, width) {
  drawingState[eq].width = width;
  ['2', '4', '7'].forEach(w => {
    const b = document.getElementById(`btn-w${w}-${eq}`);
    if (b) b.classList.toggle('active', +w === width);
    const bFs = document.getElementById(`btn-w${w}-fs-${eq}`);
    if (bFs) bFs.classList.toggle('active', +w === width);
  });
}
window._setLineWidth = setLineWidth;

export function setLineDash(eq, isDashed) {
  drawingState[eq].isDashed = isDashed;
  const b = document.getElementById(`btn-dash-${eq}`);
  if (b) b.classList.toggle('active', isDashed);
}

export function agregarMarcador(eq, tipo) {
  const cancha = document.getElementById(`cancha-${eq}`);
  if (!cancha) return;

  const m = document.createElement('div');
  m.className = 'marcador-token';
  if (tipo === 'balon') m.textContent = '⚽';
  else if (tipo === 'cono') m.textContent = '🪧';
  else if (tipo === 'valla') m.textContent = '🚧';
  else if (tipo === 'estaca') m.textContent = '🚩';
  else m.textContent = '⚽';

  m.style.left = '50%';
  m.style.top = '50%';

  hacerMarcadorArrastrable(m, cancha);
  cancha.appendChild(m);
}

function hacerMarcadorArrastrable(elem, contenedor) {
  let isDragging = false, startX = 0, startY = 0, initialLeft = 50, initialTop = 50;

  const onStart = (e) => {
    isDragging = true;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    startX = clientX; startY = clientY;
    const rect = elem.getBoundingClientRect();
    const containerRect = contenedor.getBoundingClientRect();
    initialLeft = ((rect.left + rect.width / 2 - containerRect.left) / containerRect.width) * 100;
    initialTop = ((rect.top + rect.height / 2 - containerRect.top) / containerRect.height) * 100;
  };

  const onMove = (e) => {
    if (!isDragging) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const containerRect = contenedor.getBoundingClientRect();
    let newLeft = initialLeft + ((clientX - startX) / containerRect.width) * 100;
    let newTop = initialTop + ((clientY - startY) / containerRect.height) * 100;
    elem.style.left = `${Math.max(4, Math.min(96, newLeft))}%`;
    elem.style.top = `${Math.max(4, Math.min(96, newTop))}%`;
  };

  const onEnd = () => { isDragging = false; };

  elem.addEventListener('mousedown', onStart);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onEnd);
  elem.addEventListener('touchstart', onStart, { passive: true });
  window.addEventListener('touchmove', onMove, { passive: true });
  window.addEventListener('touchend', onEnd);
}

// ── DESHACER TRAZOS (UNDO CANVAS) ──
const canvasHistory = { A: [] };

export function saveCanvasState(eq = 'A') {
  const canvas = document.getElementById(`canvas-${eq}`);
  if (!canvas) return;
  if (!canvasHistory[eq]) canvasHistory[eq] = [];
  if (canvasHistory[eq].length > 25) canvasHistory[eq].shift();
  canvasHistory[eq].push(canvas.toDataURL());
}

export function undoCanvas(eq = 'A') {
  const canvas = document.getElementById(`canvas-${eq}`);
  if (!canvas || !canvasHistory[eq] || !canvasHistory[eq].length) return;
  const ctx = canvas.getContext('2d');
  canvasHistory[eq].pop(); // Remover estado actual
  const prevState = canvasHistory[eq][canvasHistory[eq].length - 1];

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (prevState) {
    const img = new Image();
    img.onload = () => ctx.drawImage(img, 0, 0);
    img.src = prevState;
  }
}

export function clearCanvas(eq) {
  const canvas = document.getElementById(`canvas-${eq}`);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  canvasHistory[eq] = [];
}

// ── MOTOR DE ANIMACIÓN DE JUGADAS ──
const animState = {
  A: { frames: [], currentFrame: 0, isPlaying: false, intervalId: null }
};

export function grabarPasoAnimacion(eq = 'A') {
  if (!animState[eq]) animState[eq] = { frames: [], currentFrame: 0, isPlaying: false, intervalId: null };
  const tokens = document.querySelectorAll(`#cancha-${eq} .jugador-token`);
  const stepData = [];
  tokens.forEach(t => {
    stepData.push({
      left: t.style.left,
      top: t.style.top,
      id: t.dataset.idx !== undefined ? `idx_${t.dataset.idx}` : `free_${t.dataset.freeId}`
    });
  });

  animState[eq].frames.push(stepData);
  mostrarNotificacionApp('Paso Táctico Grabado', `🎬 Paso #${animState[eq].frames.length} guardado.`);
}

export function reproducirAnimacion(eq = 'A') {
  const st = animState[eq];
  if (!st || !st.frames || !st.frames.length) {
    mostrarNotificacionApp('Sin Animaciones', 'Graba al menos 1 paso con 🔴 PASO (+1) antes de reproducir.', false);
    return;
  }
  detenerAnimacion(eq);
  st.isPlaying = true;
  st.currentFrame = 0;

  st.intervalId = setInterval(() => {
    if (!st.isPlaying) return;
    const frame = st.frames[st.currentFrame];
    if (frame) {
      frame.forEach(item => {
        let selector = '';
        if (item.id.startsWith('idx_')) {
          selector = `#cancha-${eq} .jugador-token[data-idx="${item.id.replace('idx_', '')}"]`;
        } else {
          selector = `#cancha-${eq} .jugador-token[data-free-id="${item.id.replace('free_', '')}"]`;
        }
        const token = document.querySelector(selector);
        if (token) {
          token.style.transition = 'left 0.8s ease-in-out, top 0.8s ease-in-out';
          token.style.left = item.left;
          token.style.top = item.top;
        }
      });
    }
    st.currentFrame = (st.currentFrame + 1) % st.frames.length;
  }, 1200);

  mostrarNotificacionApp('Reproduciendo Jugada', '▶️ Jugada animada en reproducción.');
}

export function detenerAnimacion(eq = 'A') {
  const st = animState[eq];
  if (!st) return;
  st.isPlaying = false;
  if (st.intervalId) {
    clearInterval(st.intervalId);
    st.intervalId = null;
  }
  document.querySelectorAll(`#cancha-${eq} .jugador-token`).forEach(t => {
    t.style.transition = 'transform 0.05s ease-out';
  });
}

export function initCanvas(eq) {
  const canvas = document.getElementById(`canvas-${eq}`);
  const cancha = document.getElementById(`cancha-${eq}`);
  if (!canvas || !cancha) return;

  canvas.width = cancha.clientWidth || 300;
  canvas.height = cancha.clientHeight || 450;

  const ctx = canvas.getContext('2d');

  const getPos = (e) => {
    const rect = canvas.getBoundingClientRect();
    let touch = e;
    if (e.touches && e.touches.length > 0) {
      touch = e.touches[0];
    } else if (e.changedTouches && e.changedTouches.length > 0) {
      touch = e.changedTouches[0];
    }
    const clientX = touch.clientX !== undefined ? touch.clientX : (e.clientX || 0);
    const clientY = touch.clientY !== undefined ? touch.clientY : (e.clientY || 0);
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const startDraw = (e) => {
    const state = drawingState[eq];
    if (!state || state.mode === 'none') return;
    if (e.cancelable) e.preventDefault();

    saveCanvasState(eq);
    state.isDrawing = true;
    const pos = getPos(e);
    state.startX = pos.x;
    state.startY = pos.y;

    if (state.mode === 'pencil') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      state.lastX = pos.x;
      state.lastY = pos.y;
      ctx.strokeStyle = state.color;
      ctx.lineWidth = state.width || 4;

      const pStyle = state.pencilStyle || 'solid';
      if (pStyle === 'dashed') ctx.setLineDash([8, 8]);
      else ctx.setLineDash([]);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    } else if (state.mode === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 20, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const draw = (e) => {
    const state = drawingState[eq];
    if (!state || !state.isDrawing || state.mode === 'none') return;
    if (e.cancelable) e.preventDefault();
    const pos = getPos(e);

    if (state.mode === 'pencil') {
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      state.lastX = pos.x;
      state.lastY = pos.y;
    } else if (state.mode === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 20, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const stopDraw = (e) => {
    const state = drawingState[eq];
    if (!state || !state.isDrawing) return;
    if (e.cancelable) e.preventDefault();
    state.isDrawing = false;

    if (state.mode === 'pencil' && state.pencilStyle === 'blocked') {
      const pos = getPos(e);
      const capLen = 14;
      const angle = Math.atan2(pos.y - state.lastY, pos.x - state.lastX);
      const perpAngle = angle + Math.PI / 2;

      ctx.beginPath();
      ctx.setLineDash([]);
      ctx.moveTo(pos.x + capLen * Math.cos(perpAngle), pos.y + capLen * Math.sin(perpAngle));
      ctx.lineTo(pos.x - capLen * Math.cos(perpAngle), pos.y - capLen * Math.sin(perpAngle));
      ctx.strokeStyle = state.color;
      ctx.lineWidth = (state.width || 4) + 2;
      ctx.stroke();
    } else if (state.mode === 'arrow') {
      ctx.globalCompositeOperation = 'source-over';
      const pos = getPos(e);
      drawArrow(ctx, state.startX, state.startY, pos.x, pos.y, state.color, state.width || 4, state.arrowStyle || 'solid');
    }
    ctx.globalCompositeOperation = 'source-over';
  };

  canvas.onmousedown = startDraw;
  canvas.onmousemove = draw;
  canvas.onmouseup = stopDraw;

  canvas.addEventListener('touchstart', startDraw, { passive: false });
  canvas.addEventListener('touchmove', draw, { passive: false });
  canvas.addEventListener('touchend', stopDraw, { passive: false });
}

function drawArrow(ctx, fromX, fromY, toX, toY, color, width = 4, arrowStyle = 'solid') {
  const headlen = 14;
  const angle = Math.atan2(toY - fromY, toX - fromX);

  if (arrowStyle === 'curved') {
    // 3. Flecha Curva (Centro / Pase Filtrado / Desdoblamiento)
    const midX = (fromX + toX) / 2;
    const midY = (fromY + toY) / 2;
    const dx = toX - fromX;
    const dy = toY - fromY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const normX = -dy / (dist || 1);
    const normY = dx / (dist || 1);
    const cpX = midX + normX * (dist * 0.25);
    const cpY = midY + normY * (dist * 0.25);

    ctx.beginPath();
    ctx.setLineDash([]);
    ctx.moveTo(fromX, fromY);
    ctx.quadraticCurveTo(cpX, cpY, toX, toY);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    const curveAngle = Math.atan2(toY - cpY, toX - cpX);
    ctx.beginPath();
    ctx.moveTo(toX, toY);
    ctx.lineTo(toX - headlen * Math.cos(curveAngle - Math.PI / 6), toY - headlen * Math.sin(curveAngle - Math.PI / 6));
    ctx.lineTo(toX - headlen * Math.cos(curveAngle + Math.PI / 6), toY - headlen * Math.sin(curveAngle + Math.PI / 6));
    ctx.lineTo(toX, toY);
    ctx.fillStyle = color;
    ctx.fill();
  } else if (arrowStyle === 'zigzag') {
    // 4. Flecha Zig-Zag (Regate / Cambio de Dirección / Finta)
    const dx = toX - fromX;
    const dy = toY - fromY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const segments = Math.max(4, Math.floor(dist / 18));
    const normX = -dy / (dist || 1);
    const normY = dx / (dist || 1);
    const amp = 10;

    ctx.beginPath();
    ctx.setLineDash([]);
    ctx.moveTo(fromX, fromY);

    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const px = fromX + dx * t;
      const py = fromY + dy * t;
      const side = (i % 2 === 1) ? 1 : -1;
      ctx.lineTo(px + normX * amp * side, py + normY * amp * side);
    }
    ctx.lineTo(toX, toY);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(toX, toY);
    ctx.lineTo(toX - headlen * Math.cos(angle - Math.PI / 6), toY - headlen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(toX - headlen * Math.cos(angle + Math.PI / 6), toY - headlen * Math.sin(angle + Math.PI / 6));
    ctx.lineTo(toX, toY);
    ctx.fillStyle = color;
    ctx.fill();
  } else if (arrowStyle === 'blocked') {
    // 5. Línea Bloqueada / Con Tope T (Cortina / Bloqueo Defensivo)
    ctx.beginPath();
    ctx.setLineDash([]);
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(toX, toY);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    const capLen = 14;
    const perpAngle = angle + Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(toX + capLen * Math.cos(perpAngle), toY + capLen * Math.sin(perpAngle));
    ctx.lineTo(toX - capLen * Math.cos(perpAngle), toY - capLen * Math.sin(perpAngle));
    ctx.strokeStyle = color;
    ctx.lineWidth = width + 2;
    ctx.stroke();
  } else {
    // 1 & 2. Flecha Continua (solid) o Discontinua (dashed)
    const isDashed = (arrowStyle === 'dashed');

    ctx.beginPath();
    if (isDashed) ctx.setLineDash([8, 8]);
    else ctx.setLineDash([]);

    ctx.moveTo(fromX, fromY);
    ctx.lineTo(toX, toY);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    ctx.beginPath();
    ctx.setLineDash([]);
    ctx.moveTo(toX, toY);
    ctx.lineTo(toX - headlen * Math.cos(angle - Math.PI / 6), toY - headlen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(toX - headlen * Math.cos(angle + Math.PI / 6), toY - headlen * Math.sin(angle + Math.PI / 6));
    ctx.lineTo(toX, toY);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

export function salirFullscreenTotal(eq = 'A') {
  const layout = document.getElementById(`pizarra-${eq}`);
  const canchaWrapper = document.getElementById(`cancha-${eq}`);
  const colBanca = document.querySelector('.col-banca-der');
  const drawer = document.getElementById(`fs-drawer-${eq}`);

  if (document.exitFullscreen && (document.fullscreenElement || document.webkitFullscreenElement)) {
    document.exitFullscreen().catch(() => {});
  } else if (document.webkitExitFullscreen && document.webkitFullscreenElement) {
    document.webkitExitFullscreen();
  }

  if (screen.orientation && screen.orientation.unlock) {
    try { screen.orientation.unlock(); } catch (e) {}
  }

  if (layout) layout.classList.remove('fullscreen');
  document.body.classList.remove('body-fullscreen-active');

  if (canchaWrapper) {
    canchaWrapper.classList.remove('vista-mitad', 'horizontal');
  }

  if (drawer) {
    drawer.classList.remove('open');
  }

  if (colBanca) {
    colBanca.style.display = 'flex';
  }

  modoPizarraActivo[eq] = 'partido';
  vistaCanchaActiva[eq] = 'completa';

  const btn = document.getElementById(`btn-fs-${eq}`);
  if (btn) btn.textContent = '⛶ PANTALLA COMPLETA';

  actualizarTactica(eq);

  if (typeof window._verificarMembresiaYLock === 'function') {
    window._verificarMembresiaYLock();
  }
}

window._salirFullscreenTotal = salirFullscreenTotal;

export function toggleFullscreen(eq) {
  const layout = document.getElementById(`pizarra-${eq}`);
  const canchaWrapper = document.getElementById(`cancha-${eq}`);
  const colBanca = document.querySelector('.col-banca-der');
  const drawer = document.getElementById(`fs-drawer-${eq}`);
  if (!layout || !canchaWrapper) return;

  const isNativeFS = !!(document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement);
  const isFS = layout.classList.contains('fullscreen');

  const aplicarGiroFallback = () => {
    if (window.innerHeight > window.innerWidth) {
      layout.classList.add('force-landscape');
    }
  };

  const intentarBloqueoLandscape = () => {
    if (screen.orientation && screen.orientation.lock) {
      screen.orientation.lock('landscape-primary')
        .catch(() => screen.orientation.lock('landscape'))
        .catch(() => {
          aplicarGiroFallback();
        });
    } else {
      aplicarGiroFallback();
    }
  };

  if (!isNativeFS && !isFS) {
    // Entrar a Fullscreen Nativo del Navegador (Estilo YouTube / Video)
    const target = layout;
    if (target.requestFullscreen) {
      target.requestFullscreen().then(() => {
        setTimeout(intentarBloqueoLandscape, 80);
      }).catch(() => {
        intentarBloqueoLandscape();
      });
    } else if (target.webkitRequestFullscreen) {
      target.webkitRequestFullscreen();
      setTimeout(intentarBloqueoLandscape, 100);
    } else if (target.msRequestFullscreen) {
      target.msRequestFullscreen();
      setTimeout(intentarBloqueoLandscape, 100);
    }

    intentarBloqueoLandscape();

    if (window.innerWidth < 768 && window.innerHeight > window.innerWidth) {
      mostrarNotificacionApp('📱 Rotación Recomendada', '🔄 ¡Gira tu teléfono en posición HORIZONTAL (Landscape) para aprovechar al máximo la Pizarra Táctica en pantalla completa!', false);
    }

    layout.classList.add('fullscreen');
    document.body.classList.add('body-fullscreen-active');
    
    const isMitad = vistaCanchaActiva[eq] === 'mitad';
    canchaWrapper.classList.toggle('horizontal', true);
    canchaWrapper.classList.toggle('vista-mitad', isMitad);

    if (drawer) drawer.classList.remove('open');
    if (colBanca) colBanca.style.display = 'none';

    const btn = document.getElementById(`btn-fs-${eq}`);
    if (btn) btn.textContent = '🗗 SALIR FULLSCREEN';
    
    actualizarTactica(eq);
  } else {
    // Salir del Modo Fullscreen de forma unificada
    salirFullscreenTotal(eq);
  }
}

// Handler de eventos nativos del sistema al presionar ESC o el botón (X) flotante del navegador
if (typeof document !== 'undefined') {
  const syncFullscreenExit = () => {
    const isNativeFS = !!(document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement);
    if (!isNativeFS) {
      ['A'].forEach(eq => {
        salirFullscreenTotal(eq);
      });
    } else {
      if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock('landscape-primary')
          .catch(() => screen.orientation.lock('landscape'))
          .catch(() => {});
      }
    }
  };

  document.addEventListener('fullscreenchange', syncFullscreenExit);
  document.addEventListener('webkitfullscreenchange', syncFullscreenExit);
  document.addEventListener('msfullscreenchange', syncFullscreenExit);
}

export function actualizarTactica(eq) {
  renderSelectEsquemas(eq);
  const modo = document.getElementById(`modo-${eq}`)?.value || '11';
  const esquemaVal = document.getElementById(`esquema-${eq}`)?.value || '1-4-4-2';
  const cancha = document.getElementById(`cancha-${eq}`);
  const banco = document.getElementById(`banco-${eq}`);
  const layout = document.getElementById(`pizarra-${eq}`);
  const isHorizontal = cancha ? cancha.classList.contains('horizontal') : false;
  if (!cancha || !banco) return;

  const isMitad = vistaCanchaActiva[eq] === 'mitad';
  cancha.classList.toggle('vista-mitad', isMitad);

  cancha.innerHTML = `<canvas id="canvas-${eq}" class="canvas-dibujo"></canvas>`;
  banco.innerHTML = '';

  initCanvas(eq);

  let form = [];
  if (esquemaVal.startsWith('custom_')) {
    const customId = esquemaVal.replace('custom_', '');
    const esqObj = (perfil.esquemasCustom || []).find(c => c.id === customId);
    if (esqObj) form = esqObj.posiciones;
    else form = FORMACIONES["11"]["1-4-4-2"];
  } else {
    form = (FORMACIONES[modo] && FORMACIONES[modo][esquemaVal]) || FORMACIONES["11"]["1-4-4-2"];
  }

  const customPos = (esquemaVal && esquemaVal.startsWith('custom_')) ? (plantel[`pos_custom_${eq}`] || {}) : {};
  const capitanActual = plantel[`capitan_${eq}`] || '';

  const titularesActuales = form.map((slot, i) => {
    const val = (plantel[`tit_${eq}`] && plantel[`tit_${eq}`][i]);
    return (val && val !== '') ? val : 'LIBRE';
  });

  renderSelectorCapitanInCard(eq, titularesActuales);

  // En modo normal (fuera de fullscreen), SIEMPRE se muestra el modo partido con los titulares
  const isFS = layout ? layout.classList.contains('fullscreen') : false;
  const modoPizarra = isFS ? (modoPizarraActivo[eq] || 'partido') : 'partido';

  // Mostrar/Ocultar el Panel Replegable del Banquillo en Fullscreen solo en Modo Partido
  const drawerBench = document.getElementById(`fs-drawer-bench-${eq}`);
  if (drawerBench) {
    if (isFS && modoPizarra === 'partido') {
      drawerBench.classList.add('modo-partido-activo');
    } else {
      drawerBench.classList.remove('modo-partido-activo', 'open');
    }
  }

  if (modoPizarra === 'partido') {
    form.forEach((slot, i) => {
      const token = document.createElement('div');
      token.className = 'jugador-token';

      const savedPos = customPos[i];
      let posX = Math.max(23, Math.min(77, savedPos ? savedPos.x : slot.x));
      let posY = Math.max(14, Math.min(89.5, savedPos ? savedPos.y : slot.y));

      // Conversión bidireccional si la cancha está en modo horizontal
      if (isHorizontal) {
        const origX = posX;
        posX = Math.max(14, Math.min(86, 100 - posY));
        posY = Math.max(20, Math.min(80, origX));
      }

      token.style.left = `${posX}%`;
      token.style.top = `${posY}%`;
      token.dataset.idx = i;
      token.dataset.eq = eq;

      const nombreGuardado = titularesActuales[i];
      const esLibre = !nombreGuardado || nombreGuardado === 'LIBRE';
      const esCapitan = !esLibre && capitanActual === nombreGuardado;
      const textoLabel = esLibre ? slot.pos : nombreGuardado;

      token.innerHTML = `
        <div class="token-camisa">
          <img src="${getImg(eq, slot.cat === 'por' ? 'por' : 'campo')}">
          ${esCapitan ? `<span class="capitan-badge">C</span>` : ''}
        </div>
        <div class="nombre-label" style="${esLibre ? 'opacity:0.75;font-style:italic;' : ''}">${textoLabel}</div>
      `;

      token.onclick = (e) => {
        e.stopPropagation();
        if (window._justDragged || token.dataset.wasDragged === 'true') {
          token.dataset.wasDragged = 'false';
          window._justDragged = false;
          return;
        }
        abrirModalJugador(eq, i, slot.cat);
      };

      hacerTokenArrastrable(token, cancha);
      cancha.appendChild(token);
    });
  }

  // RENDERIZADO DE FICHAS LIBRES Y EQUIPAMIENTO (EXCLUSIVO MODO FULLSCREEN)
  (fichasLibres[eq] || []).forEach(f => {
    if (!isFS) return;
    const isEquip = ['balon', 'cono', 'mina', 'valla', 'porteria_grande', 'mini_porteria'].includes(f.tipo);

    const token = document.createElement('div');
    token.className = `jugador-token ${isEquip ? 'equip-' + f.tipo : (f.tipo === 'rival' ? 'rival' : '')}`;
    token.style.left = `${f.x}%`;
    token.style.top = `${f.y}%`;
    token.style.transform = `translate(-50%, -50%)`;

    token.dataset.eq = eq;
    token.dataset.freeId = f.id;

    let imgKit = getImg(eq, f.tipo);

    const isRotateAllowed = (f.tipo === 'valla' || f.tipo === 'porteria_grande' || f.tipo === 'mini_porteria');
    const isScaleAllowed = (f.tipo === 'porteria_grande' || f.tipo === 'mini_porteria');

    let controlsHtml = '';
    if (isRotateAllowed || isScaleAllowed) {
      controlsHtml = `
        <div class="token-controls-overlay">
          ${isRotateAllowed ? `<button class="ctrl-btn ctrl-rotate" title="Girar 10°">🔄</button>` : ''}
          ${isScaleAllowed ? `<button class="ctrl-btn ctrl-scale-up" title="Agrandar">➕</button>` : ''}
          ${isScaleAllowed ? `<button class="ctrl-btn ctrl-scale-down" title="Encoger">➖</button>` : ''}
          <button class="ctrl-btn ctrl-delete" title="Borrar">🗑️</button>
        </div>
      `;
    }

    const equipSvg = EQUIPMENT_SVGS[f.tipo];

    token.innerHTML = `
      ${controlsHtml}
      <div class="token-camisa" style="transform: rotate(${f.rot || 0}deg) scale(${f.scale || 1.0}); transform-origin: center center;">
        ${equipSvg ? equipSvg : `<img src="${imgKit}">`}
      </div>
      ${f.nombre ? `<div class="nombre-label" style="font-weight:900;${f.tipo === 'rival' ? 'color:#ffd700;' : ''}">${f.nombre}</div>` : ''}
    `;

    if (isRotateAllowed || isScaleAllowed) {
      token.querySelector('.ctrl-rotate')?.addEventListener('click', (e) => {
        e.stopPropagation();
        rotateFicha(eq, f.id, 10);
      });
      token.querySelector('.ctrl-scale-up')?.addEventListener('click', (e) => {
        e.stopPropagation();
        scaleFicha(eq, f.id, 0.1);
      });
      token.querySelector('.ctrl-scale-down')?.addEventListener('click', (e) => {
        e.stopPropagation();
        scaleFicha(eq, f.id, -0.1);
      });
      token.querySelector('.ctrl-delete')?.addEventListener('click', (e) => {
        e.stopPropagation();
        fichasLibres[eq] = fichasLibres[eq].filter(item => item.id !== f.id);
        actualizarTactica(eq);
      });
    }

    token.onclick = (e) => {
      if (drawingState[eq] && drawingState[eq].mode === 'eraser') {
        e.stopPropagation();
        fichasLibres[eq] = fichasLibres[eq].filter(item => item.id !== f.id);
        actualizarTactica(eq);
      }
    };

    hacerTokenArrastrable(token, cancha);
    cancha.appendChild(token);
  });

  renderSuplentes(eq);
  renderCT(eq);
}

function renderSelectorCapitanInCard(eq, titulares) {
  const select = document.getElementById(`select-capitan-${eq}`);
  if (!select) return;

  const capitanActual = plantel[`capitan_${eq}`] || '';
  const oficialesCapitanes = (plantel.capitanes && Array.isArray(plantel.capitanes)) 
    ? plantel.capitanes.filter(Boolean)
    : [];

  let opciones = oficialesCapitanes.length 
    ? oficialesCapitanes 
    : [...new Set(titulares)].filter(n => n && n !== 'LIBRE');

  let html = `<option value="">-- Sin Capitán --</option>`;
  opciones.forEach((n, idx) => {
    const label = oficialesCapitanes.length ? `[C] Capitán #${idx + 1}: ${n}` : `${n}`;
    html += `<option value="${n}" ${n === capitanActual ? 'selected' : ''}>${label}</option>`;
  });

  select.innerHTML = html;

  select.onchange = (e) => {
    plantel[`capitan_${eq}`] = e.target.value;
    autoSaveLocal();
    actualizarTactica(eq);
  };
}

function hacerTokenArrastrable(token, contenedor) {
  let isDragging = false;
  let startX = 0, startY = 0;
  let initialLeft = 0, initialTop = 0;

  const onStart = (e) => {
    const eq = token.dataset.eq;
    if (drawingState[eq] && drawingState[eq].mode !== 'none') return;
    if (e.target && e.target.closest && e.target.closest('.ctrl-btn')) return;

    isDragging = true;
    token.dataset.wasDragged = 'false';
    window._justDragged = false;

    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    startX = clientX;
    startY = clientY;

    const rect = token.getBoundingClientRect();
    const containerRect = contenedor.getBoundingClientRect();

    initialLeft = ((rect.left + rect.width / 2 - containerRect.left) / containerRect.width) * 100;
    initialTop = ((rect.top + rect.height / 2 - containerRect.top) / containerRect.height) * 100;

    token.classList.add('dragging');
  };

  const onMove = (e) => {
    if (!isDragging) return;
    if (e.cancelable) e.preventDefault();

    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    const deltaX = clientX - startX;
    const deltaY = clientY - startY;

    if (Math.abs(deltaX) > 2 || Math.abs(deltaY) > 2) {
      token.dataset.wasDragged = 'true';
      window._justDragged = true;
    }

    const containerRect = contenedor.getBoundingClientRect();
    let newLeft = initialLeft + (deltaX / containerRect.width) * 100;
    let newTop = initialTop + (deltaY / containerRect.height) * 100;

    newLeft = Math.max(3, Math.min(97, newLeft));
    newTop = Math.max(3, Math.min(97, newTop));

    token.style.left = `${newLeft}%`;
    token.style.top = `${newTop}%`;
  };

  const onEnd = () => {
    if (!isDragging) return;
    isDragging = false;
    token.classList.remove('dragging');

    if (token.dataset.wasDragged === 'true') {
      window._justDragged = true;
      setTimeout(() => {
        window._justDragged = false;
      }, 350);
    }

    const eq = token.dataset.eq;
    const idx = token.dataset.idx;
    const isHorizontal = contenedor.classList.contains('horizontal');

    let currentLeft = parseFloat(token.style.left);
    let currentTop = parseFloat(token.style.top);

    // Mapeo inverso si se arrastra en pantalla completa horizontal para actualizar vista vertical
    if (isHorizontal) {
      const origLeft = currentLeft;
      currentLeft = currentTop;
      currentTop = 100 - origLeft;
    }

    if (token.dataset.freeId) {
      const fObj = (fichasLibres[eq] || []).find(f => f.id === token.dataset.freeId);
      if (fObj) {
        fObj.x = parseFloat(currentLeft.toFixed(1));
        fObj.y = parseFloat(currentTop.toFixed(1));
      }
      return;
    }

    if (!plantel[`pos_custom_${eq}`]) plantel[`pos_custom_${eq}`] = {};
    plantel[`pos_custom_${eq}`][idx] = {
      x: parseFloat(currentLeft.toFixed(1)),
      y: parseFloat(currentTop.toFixed(1))
    };
    autoSaveLocal();
  };

  token.addEventListener('mousedown', onStart);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onEnd);

  token.addEventListener('touchstart', onStart, { passive: false });
  window.addEventListener('touchmove', onMove, { passive: false });
  window.addEventListener('touchend', onEnd);
}

const STADIUM_SEAT_SVG = `
<svg viewBox="0 0 60 70" class="stadium-seat-icon" fill="none" xmlns="http://www.w3.org/2000/svg">
  <ellipse cx="30" cy="65" rx="22" ry="4" fill="rgba(0,0,0,0.5)"/>
  <path d="M12 50 C12 46, 18 44, 30 44 C42 44, 48 46, 48 50 L46 60 C46 63, 40 64, 30 64 C20 64, 14 63, 14 60 Z" fill="#8f0f13" stroke="#540507" stroke-width="1.5"/>
  <rect x="15" y="45" width="30" height="12" rx="4" fill="#d3191d" stroke="#8f0f13" stroke-width="1"/>
  <line x1="30" y1="46" x2="30" y2="56" stroke="#8f0f13" stroke-width="1"/>
  <path d="M16 10 C16 6, 20 4, 30 4 C40 4, 44 6, 44 10 L46 44 C46 47, 40 48, 30 48 C20 48, 14 47, 14 44 Z" fill="#d3191d" stroke="#68080b" stroke-width="1.5"/>
  <rect x="18" y="6" width="24" height="10" rx="3" fill="#ff2b30" stroke="#8f0f13" stroke-width="1"/>
  <path d="M16 14 C16 14, 20 25, 18 40" stroke="#68080b" stroke-width="2" stroke-linecap="round"/>
  <path d="M44 14 C44 14, 40 25, 42 40" stroke="#68080b" stroke-width="2" stroke-linecap="round"/>
</svg>
`;

const STADIUM_CT_SEAT_SVG = `
<svg viewBox="0 0 60 70" class="stadium-seat-icon" fill="none" xmlns="http://www.w3.org/2000/svg">
  <ellipse cx="30" cy="65" rx="22" ry="4" fill="rgba(0,0,0,0.5)"/>
  <path d="M12 50 C12 46, 18 44, 30 44 C42 44, 48 46, 48 50 L46 60 C46 63, 40 64, 30 64 C20 64, 14 63, 14 60 Z" fill="#085226" stroke="#042d14" stroke-width="1.5"/>
  <rect x="15" y="45" width="30" height="12" rx="4" fill="#00ab55" stroke="#06783d" stroke-width="1"/>
  <line x1="30" y1="46" x2="30" y2="56" stroke="#085226" stroke-width="1"/>
  <path d="M16 10 C16 6, 20 4, 30 4 C40 4, 44 6, 44 10 L46 44 C46 47, 40 48, 30 48 C20 48, 14 47, 14 44 Z" fill="#00ab55" stroke="#042d14" stroke-width="1.5"/>
  <rect x="18" y="6" width="24" height="10" rx="3" fill="#2bd47d" stroke="#06783d" stroke-width="1"/>
</svg>
`;

function renderSuplentes(eq) {
  const containers = [
    document.getElementById(`banco-${eq}`),
    document.getElementById(`banco-fs-${eq}`)
  ].filter(Boolean);

  if (!containers.length) return;

  const suplentes = (plantel[`sup_${eq}`] || []);
  const maxSup = plantel[`maxSup_${eq}`] || 7;

  containers.forEach(banco => {
    banco.innerHTML = '';
    for (let i = 0; i < maxSup; i++) {
      const slot = document.createElement('div');
      slot.className = 'banca-slot';
      const nombre = suplentes[i] || `SUP ${i + 1}`;

      slot.innerHTML = `
        <div style="font-size:11px;color:var(--oro);margin-bottom:0;font-weight:900;z-index:2;">#${i + 1}</div>
        <div class="dugout-seat-wrapper">
          ${STADIUM_SEAT_SVG}
          <div class="token-camisa" style="width:48px;height:48px;z-index:2;position:relative;margin-top:2px;">
            ${renderCamisetaBanquilloHTML(eq, suplentes[i])}
          </div>
        </div>
        <div class="nombre-label" style="font-size:11px;z-index:2;margin-top:0;font-weight:900;">${nombre}</div>
      `;

      slot.onclick = () => abrirModalSuplente(eq, i);
      banco.appendChild(slot);
    }

    // BOTONES DE ACCIÓN + Y - (APILADOS VERTICALMENTE UNO ENCIMA DEL OTRO)
    const actionsCol = document.createElement('div');
    actionsCol.className = 'banca-actions-col';
    actionsCol.innerHTML = `
      <div class="banca-add-btn" title="Agregar asiento al banco">+</div>
      ${maxSup > 1 ? `<div class="banca-remove-btn" title="Quitar asiento del banco">-</div>` : ''}
    `;

    actionsCol.querySelector('.banca-add-btn').onclick = () => {
      plantel[`maxSup_${eq}`] = (plantel[`maxSup_${eq}`] || 7) + 1;
      renderSuplentes(eq);
      autoSaveLocal();
    };

    if (maxSup > 1) {
      actionsCol.querySelector('.banca-remove-btn').onclick = () => {
        plantel[`maxSup_${eq}`] = Math.max(1, (plantel[`maxSup_${eq}`] || 7) - 1);
        if (plantel[`sup_${eq}`] && plantel[`sup_${eq}`].length > plantel[`maxSup_${eq}`]) {
          plantel[`sup_${eq}`].pop();
        }
        renderSuplentes(eq);
        autoSaveLocal();
      };
    }

    banco.appendChild(actionsCol);
  });
}

let modalJugadorActivo = { eq: '', idx: -1, cat: '' };

export function abrirModalJugador(eq, idx, cat) {
  modalJugadorActivo = { eq, idx, cat };
  const modal = document.getElementById('modal');
  const modalContent = document.getElementById('modal-content');
  if (!modal || !modalContent) return;

  const jugadorActualEnSlot = (plantel[`tit_${eq}`] || [])[idx];
  const asignadosTit = (plantel[`tit_${eq}`] || []).filter((n, i) => i !== idx && n && n !== 'LIBRE');
  const asignadosSup = (plantel[`sup_${eq}`] || []).filter(Boolean);
  const ocupados = new Set([...asignadosTit, ...asignadosSup]);

  const listaCat = (plantel[cat] && plantel[cat].length) ? plantel[cat] : [];
  const todosLos25 = [...plantel.por, ...plantel.def, ...plantel.med, ...plantel.del];
  const pool = listaCat.length ? [...new Set([...listaCat, ...todosLos25])] : [...new Set(todosLos25)];
  
  const disponibles = pool.filter(n => n && !ocupados.has(n));

  const lesionesCat = (categoriasData && perfil.categoriaActiva && categoriasData[perfil.categoriaActiva]?.lesiones) || {};
  let html = `<div class="modal-title">⚽ SELECCIONAR TITULAR</div>`;
  html += `<div style="display:flex;flex-direction:column;gap:6px;">`;

  if (!todosLos25.length) {
    html += `
      <div style="color:#ccc;font-size:12px;text-align:center;padding:12px;line-height:1.6;">
        Aún no has registrado jugadores en el plantel de <strong>${perfil.categoriaActiva || 'esta categoría'}</strong>.
      </div>
      <button class="btn btn-gold" style="margin:4px 0 8px;width:100%;font-weight:900;" onclick="document.getElementById('modal').style.display='none'; if(window._switchTab) window._switchTab(3);">
        👥 INSCRIBIR JUGADORES EN PLANTEL →
      </button>
    `;
  } else if (!disponibles.length) {
    html += `<div style="color:#aaa;font-size:12px;text-align:center;padding:10px;">No hay más jugadores disponibles (todos ya están ubicados en la cancha o el banco).</div>`;
  } else {
    disponibles.forEach(n => {
      const esElMismo = n === jugadorActualEnSlot;
      const badgeLes = lesionesCat[n] ? `<span style="float:right;font-size:10px;background:rgba(168,85,247,0.22);color:#e9d5ff;border:1px solid rgba(168,85,247,0.45);padding:1px 6px;border-radius:6px;font-weight:800;">🏥 Lesionado</span>` : '';
      html += `<button class="btn ${esElMismo ? 'btn-gold' : 'btn-gray'}" style="text-align:left;padding:10px;" onclick="window._seleccionarTitular('${n}')">${n} ${esElMismo ? '✓ (ACTUAL)' : ''}${badgeLes}</button>`;
    });
  }

  html += `<button class="btn btn-red" style="margin-top:8px;" onclick="window._seleccionarTitular('LIBRE')">BORRAR / LIBRE</button>`;
  html += `</div>`;

  modalContent.innerHTML = html;
  modal.style.display = 'flex';
}

window._seleccionarTitular = (nombre) => {
  const { eq, idx } = modalJugadorActivo;
  if (!plantel[`tit_${eq}`]) plantel[`tit_${eq}`] = [];

  if (nombre !== 'LIBRE') {
    // Si el jugador ya estaba en otra posición de titulares, liberarla
    plantel[`tit_${eq}`] = plantel[`tit_${eq}`].map((p, i) => (i !== idx && p === nombre) ? 'LIBRE' : p);
    // Si el jugador estaba en los suplentes, liberarlo del banco
    if (plantel[`sup_${eq}`]) {
      plantel[`sup_${eq}`] = plantel[`sup_${eq}`].filter(p => p !== nombre);
    }
  }

  plantel[`tit_${eq}`][idx] = nombre;
  document.getElementById('modal').style.display = 'none';
  actualizarTactica(eq);
  autoSaveLocal();
};

export function abrirModalSuplente(eq, idx) {
  modalJugadorActivo = { eq, idx, cat: 'sup' };
  const modal = document.getElementById('modal');
  const modalContent = document.getElementById('modal-content');
  if (!modal || !modalContent) return;

  const suplenteActualEnSlot = (plantel[`sup_${eq}`] || [])[idx];
  const asignadosTit = (plantel[`tit_${eq}`] || []).filter(Boolean);
  const asignadosSup = (plantel[`sup_${eq}`] || []).filter((n, i) => i !== idx && n);
  const ocupados = new Set([...asignadosTit, ...asignadosSup]);

  const todosLos25 = [...new Set([...plantel.por, ...plantel.def, ...plantel.med, ...plantel.del])];
  const disponibles = todosLos25.filter(n => n && !ocupados.has(n));

  const lesionesCat = (categoriasData && perfil.categoriaActiva && categoriasData[perfil.categoriaActiva]?.lesiones) || {};
  let html = `<div class="modal-title">🔄 SELECCIONAR SUPLENTE</div>`;
  html += `<div style="display:flex;flex-direction:column;gap:6px;">`;

  if (!todosLos25.length) {
    html += `
      <div style="color:#ccc;font-size:12px;text-align:center;padding:12px;line-height:1.6;">
        Aún no has registrado jugadores en el plantel de <strong>${perfil.categoriaActiva || 'esta categoría'}</strong>.
      </div>
      <button class="btn btn-gold" style="margin:4px 0 8px;width:100%;font-weight:900;" onclick="document.getElementById('modal').style.display='none'; if(window._switchTab) window._switchTab(3);">
        👥 INSCRIBIR JUGADORES EN PLANTEL →
      </button>
    `;
  } else if (!disponibles.length) {
    html += `<div style="color:#aaa;font-size:12px;text-align:center;padding:10px;">No hay más jugadores disponibles (todos ya están ubicados en la cancha o el banco).</div>`;
  } else {
    disponibles.forEach(n => {
      const esElMismo = n === suplenteActualEnSlot;
      const badgeLes = lesionesCat[n] ? `<span style="float:right;font-size:10px;background:rgba(168,85,247,0.22);color:#e9d5ff;border:1px solid rgba(168,85,247,0.45);padding:1px 6px;border-radius:6px;font-weight:800;">🏥 Lesionado</span>` : '';
      html += `<button class="btn ${esElMismo ? 'btn-gold' : 'btn-gray'}" style="text-align:left;padding:10px;" onclick="window._seleccionarSuplente('${n}')">${n} ${esElMismo ? '✓ (ACTUAL)' : ''}${badgeLes}</button>`;
    });
  }

  html += `<button class="btn btn-red" style="margin-top:8px;" onclick="window._seleccionarSuplente('LIBRE')">BORRAR / LIBRE</button>`;
  html += `</div>`;

  modalContent.innerHTML = html;
  modal.style.display = 'flex';
};

window._seleccionarSuplente = (nombre) => {
  const { eq, idx } = modalJugadorActivo;
  if (!plantel[`sup_${eq}`]) plantel[`sup_${eq}`] = [];

  if (nombre !== 'LIBRE') {
    // Si el jugador estaba en los titulares, liberarlo del campo
    if (plantel[`tit_${eq}`]) {
      plantel[`tit_${eq}`] = plantel[`tit_${eq}`].map(p => p === nombre ? 'LIBRE' : p);
    }
    // Si el jugador estaba en otra posición del banco, liberarlo
    plantel[`sup_${eq}`] = plantel[`sup_${eq}`].map((p, i) => (i !== idx && p === nombre) ? '' : p);
  }

  plantel[`sup_${eq}`][idx] = nombre;
  document.getElementById('modal').style.display = 'none';
  renderSuplentes(eq);
  actualizarTactica(eq);
  autoSaveLocal();
};

export function getCuerpoTecnicoLista(eq = 'A') {
  let misCT = [];
  if (Array.isArray(plantel.cuerpoTecnico)) {
    misCT = plantel.cuerpoTecnico.filter(m => m && m.nombre && m.nombre.trim());
  } else if (plantel.cuerpoTecnico && typeof plantel.cuerpoTecnico === 'object') {
    const obj = plantel.cuerpoTecnico;
    if (obj.dt) misCT.push({ rol: 'DT', nombre: obj.dt });
    if (obj.at) misCT.push({ rol: 'AT', nombre: obj.at });
    if (obj.pa) misCT.push({ rol: 'PA', nombre: obj.pa });
    if (obj.pf) misCT.push({ rol: 'PF', nombre: obj.pf });
    if (obj.del) misCT.push({ rol: 'DEL', nombre: obj.del });
    if (obj.med) misCT.push({ rol: 'MED', nombre: obj.med });
  }

  // Fallback si no hay en plantel pero sí en plantel['ct_' + eq]
  if (!misCT.length && Array.isArray(plantel['ct_' + eq])) {
    misCT = plantel['ct_' + eq].filter(m => m && m.nombre && m.nombre.trim());
  }
  return misCT;
}

const MAPA_ROLES_OFFICIAL = {
  DT: 'Director Técnico',
  AT: 'Segundo Entrenador / Asistente',
  PA: 'Preparador de Porteros',
  PF: 'Preparador Físico',
  DEL: 'Delegado de Equipo',
  MED: 'Médico',
  FIS: 'Fisioterapeuta',
  REA: 'Readaptador Físico',
  ANA: 'Analista Táctico',
  UTI: 'Utillero / Material',
  NUT: 'Nutricionista',
  PSI: 'Psicólogo Deportivo'
};

const MAPA_ROLES_BADGE = {
  DT: 'DIR. TÉCNICO',
  AT: '2° ENTRENADOR',
  PA: 'PREP. PORTEROS',
  PF: 'PREP. FÍSICO',
  DEL: 'DELEGADO',
  MED: 'MÉDICO',
  FIS: 'FISIOTERAPIA',
  REA: 'READAPTADOR',
  ANA: 'ANALISTA',
  UTI: 'UTILLERO',
  NUT: 'NUTRICIÓN',
  PSI: 'PSICOLOGÍA'
};

export function renderCT(eq) {
  const containers = [
    document.getElementById('ct-' + eq),
    document.getElementById('ct-fs-' + eq)
  ].filter(Boolean);

  if (!containers.length) return;

  const misCT = getCuerpoTecnicoLista(eq);

  containers.forEach(cont => {
    cont.innerHTML = '';

    if (!misCT.length) {
      cont.innerHTML = `
        <div style="font-size:11px;color:#64748b;text-align:center;padding:12px 8px;background:rgba(255,255,255,0.02);border:1px dashed rgba(255,255,255,0.1);border-radius:8px;width:100%;">
          Sin cuerpo técnico asignado en el plantel.
          <button type="button" class="btn btn-gold" style="width:auto;margin:6px auto 0;font-size:10px;padding:4px 10px;" onclick="if(window._switchTab) window._switchTab(3)">➕ Inscribir en Plantel</button>
        </div>
      `;
      return;
    }

    misCT.forEach((m, i) => {
      const slot = document.createElement('div');
      slot.className = 'ct-slot';
      const rolRaw = m.rol || 'CT';
      const rolLabel = MAPA_ROLES_BADGE[rolRaw] || rolRaw;

      slot.innerHTML = `
        <div style="font-size:9.5px;color:var(--oro);margin-bottom:0;font-weight:900;z-index:2;letter-spacing:0.5px;max-width:88px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${MAPA_ROLES_OFFICIAL[rolRaw] || rolLabel}">${rolLabel}</div>
        <div class="dugout-seat-wrapper ct-seat-wrapper">
          ${STADIUM_CT_SEAT_SVG}
          <div class="token-camisa" style="width:50px;height:50px;z-index:2;position:relative;margin-top:2px;">
            <img src="${getImg(eq, 'ct')}">
          </div>
        </div>
        <span class="ct-label" style="font-size:11px;z-index:2;margin-top:0;font-weight:900;color:#fff;max-width:90px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${m.nombre}</span>
      `;
      cont.appendChild(slot);
    });
  });
}

const CT_ROLES = ['DT', 'ASIST.', 'PREP.F', 'UTILERO', 'OTRO'];
let ctActivo = { eq: '', idx: -1 };

export function abrirModalCT(eq, idx) {
  ctActivo = { eq, idx };
  const misCT = plantel['ct_' + eq] || [];
  const m = misCT[idx] || { nombre: '', rol: 'DT' };

  const modal = document.getElementById('modal');
  const modalContent = document.getElementById('modal-content');
  if (!modal || !modalContent) return;

  modalContent.innerHTML = `
    <div class="modal-title">🧥 CUERPO TÉCNICO</div>
    <div class="card" style="margin-bottom:10px;">
      <input type="text" id="ct-input-nombre" placeholder="Nombre completo" value="${m.nombre || ''}" style="margin-bottom:8px;">
      <select id="ct-input-rol">
        ${CT_ROLES.map(r => `<option value="${r}" ${m.rol === r ? 'selected' : ''}>${r}</option>`).join('')}
      </select>
      <button class="btn btn-blue" style="margin-top:8px;" onclick="window._guardarCTSlot()">✅ GUARDAR</button>
      ${idx < misCT.length ? `<button class="btn btn-gray" style="margin-top:6px;" onclick="window._borrarCTSlot()">🗑️ ELIMINAR</button>` : ''}
    </div>`;

  modal.style.display = 'flex';
}

window._guardarCTSlot = () => {
  const nombre = document.getElementById('ct-input-nombre').value.trim();
  const rol    = document.getElementById('ct-input-rol').value;
  if (!nombre) return mostrarNotificacionApp('Datos incompletos', 'Ingresa el nombre completo', false);
  const eq = ctActivo.eq;
  if (!plantel['ct_' + eq]) plantel['ct_' + eq] = [];
  plantel['ct_' + eq][ctActivo.idx] = { nombre, rol };
  document.getElementById('modal').style.display = 'none';
  renderCT(eq);
  autoSaveLocal();
};

window._borrarCTSlot = () => {
  const eq = ctActivo.eq;
  if (plantel['ct_' + eq]) {
    plantel['ct_' + eq].splice(ctActivo.idx, 1);
    document.getElementById('modal').style.display = 'none';
    renderCT(eq);
    autoSaveLocal();
  }
};

/**
 * Construye el elemento DOM fuera de pantalla del Banquillo Oficial
 * (Suplentes + Cuerpo Técnico del Plantel) para ser capturado en alta definición.
 */
function crearBanquilloExportElement(eq, minHeightPx) {
  const container = document.createElement('div');
  container.style.cssText = `
    width: 490px;
    min-height: ${minHeightPx ? minHeightPx + 'px' : 'auto'};
    background: linear-gradient(180deg, #0c121d 0%, #060910 100%);
    border: 2px solid rgba(212, 175, 55, 0.5);
    border-radius: 16px;
    padding: 18px 16px;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 16px;
    color: #ffffff;
    font-family: 'Barlow Condensed', -apple-system, sans-serif;
  `;

  // 1. Header del Banquillo
  const headerHtml = `
    <div style="background: linear-gradient(90deg, rgba(212,175,55,0.22), rgba(0,0,0,0.5)); border: 1px solid rgba(212,175,55,0.4); border-radius: 10px; padding: 10px 14px; display: flex; align-items: center; justify-content: space-between;">
      <div style="display: flex; align-items: center; gap: 8px;">
        <span style="font-size: 20px;">🏟️</span>
        <span style="font-size: 16px; font-weight: 900; color: #d4af37; letter-spacing: 0.8px;">BANQUILLO Y CUERPO TÉCNICO</span>
      </div>
      <span style="font-size: 11px; font-weight: 900; background: #d4af37; color: #060910; padding: 3px 8px; border-radius: 4px; letter-spacing: 0.5px;">OFICIAL</span>
    </div>
  `;

  // 2. Sección Suplentes
  const suplentes = (plantel[`sup_${eq}`] || []);
  const maxSup = Math.max(suplentes.length, plantel[`maxSup_${eq}`] || 7);
  let suplentesSlotsHtml = '';

  for (let i = 0; i < maxSup; i++) {
    const nombre = suplentes[i] || `SUP ${i + 1}`;
    const tieneJugador = !!(suplentes[i] && suplentes[i].trim() && suplentes[i] !== `SUP ${i + 1}`);
    suplentesSlotsHtml += `
      <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; background: rgba(255,255,255,0.03); border: 1px solid ${tieneJugador ? 'rgba(212,175,55,0.35)' : 'rgba(255,255,255,0.07)'}; border-radius: 10px; padding: 6px 4px; min-height: 80px; position: relative;">
        <div style="font-size: 10px; font-weight: 900; color: #d4af37; margin-bottom: 1px;">#${i + 1}</div>
        <div style="width: 40px; height: 40px; position: relative; display: flex; align-items: center; justify-content: center;">
          <div style="position: absolute; inset: 0; width: 40px; height: 40px; opacity: 0.85;">${STADIUM_SEAT_SVG}</div>
          <div style="width: 32px; height: 32px; position: relative; z-index: 2; margin-top: 2px; display: flex; align-items: center; justify-content: center;">
            ${renderCamisetaBanquilloHTML(eq, suplentes[i], 'width: 32px; height: 32px; object-fit: contain;')}
          </div>
        </div>
        <div style="font-size: 10.5px; font-weight: 900; color: ${tieneJugador ? '#ffffff' : '#94a3b8'}; margin-top: 3px; max-width: 95px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
          ${nombre}
        </div>
      </div>
    `;
  }

  const numAsignados = suplentes.filter(s => s && s.trim() && !s.startsWith('SUP ')).length;
  const secSuplentesHtml = `
    <div>
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 4px;">
        <div style="font-size: 13px; font-weight: 900; color: #f1f5f9; letter-spacing: 0.5px; display: flex; align-items: center; gap: 6px;">
          <span>🪑</span> JUGADORES SUPLENTES
        </div>
        <div style="font-size: 11px; font-weight: 800; color: #d4af37;">
          ${numAsignados > 0 ? `${numAsignados} EN BANCA` : `${maxSup} ASIENTOS`}
        </div>
      </div>
      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px;">
        ${suplentesSlotsHtml}
      </div>
    </div>
  `;

  // 3. Sección Cuerpo Técnico del Plantel
  const misCT = getCuerpoTecnicoLista(eq);

  let ctSlotsHtml = '';
  if (!misCT.length) {
    ctSlotsHtml = `
      <div style="grid-column: 1 / -1; text-align: center; color: #94a3b8; font-size: 12px; font-weight: 700; padding: 14px; background: rgba(255,255,255,0.02); border: 1px dashed rgba(255,255,255,0.1); border-radius: 8px;">
        Sin cuerpo técnico asignado en el plantel
      </div>
    `;
  } else {
    misCT.forEach((m) => {
      const rolRaw = m.rol || 'CT';
      const rolLabel = MAPA_ROLES_BADGE[rolRaw] || rolRaw;
      ctSlotsHtml += `
        <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; background: rgba(212,175,55,0.05); border: 1px solid rgba(212,175,55,0.4); border-radius: 10px; padding: 8px 4px; min-height: 84px;">
          <div style="font-size: 9px; font-weight: 900; color: #d4af37; background: rgba(212,175,55,0.18); border: 1px solid rgba(212,175,55,0.45); border-radius: 4px; padding: 1px 6px; margin-bottom: 3px; max-width: 125px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-transform: uppercase;">
            ${rolLabel}
          </div>
          <div style="width: 40px; height: 40px; position: relative; display: flex; align-items: center; justify-content: center;">
            <div style="position: absolute; inset: 0; width: 40px; height: 40px; opacity: 0.9;">${STADIUM_CT_SEAT_SVG}</div>
            <img src="${getImg(eq, 'ct')}" style="width: 34px; height: 34px; object-fit: contain; z-index: 2; position: relative; margin-top: 2px;">
          </div>
          <div style="font-size: 11px; font-weight: 900; color: #ffffff; margin-top: 3px; max-width: 120px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
            ${m.nombre}
          </div>
        </div>
      `;
    });
  }

  const secCTHtml = `
    <div>
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 4px;">
        <div style="font-size: 13px; font-weight: 900; color: #f1f5f9; letter-spacing: 0.5px; display: flex; align-items: center; gap: 6px;">
          <span>🧥</span> CUERPO TÉCNICO OFICIAL
        </div>
        <div style="font-size: 11px; font-weight: 800; color: #d4af37;">
          ${misCT.length} INTEGRANTES
        </div>
      </div>
      <div style="display: grid; grid-template-columns: repeat(${misCT.length > 2 ? '3' : '2'}, 1fr); gap: 7px;">
        ${ctSlotsHtml}
      </div>
    </div>
  `;

  // 4. Valla LED oficial inferior del banquillo
  const marqueeHtml = `
    <div style="background: linear-gradient(90deg, #05080e, #111a2e, #05080e); border: 1px solid rgba(212,175,55,0.3); border-radius: 8px; padding: 8px 12px; display: flex; align-items: center; justify-content: center; gap: 10px;">
      <img src="https://res.cloudinary.com/djhpfdklk/image/upload/v1785381403/gk_nova_logo_spdofl.png" style="height: 18px; filter: drop-shadow(0 0 4px rgba(212,175,55,0.4));">
      <span style="font-size: 11px; font-weight: 800; color: #d4af37; letter-spacing: 0.5px;">G&K NOVA</span>
      <span style="color: #64748b;">⚡</span>
      <img src="https://res.cloudinary.com/djhpfdklk/image/upload/v1785381498/11fut_logo_iqnyxk.png" style="height: 18px; filter: drop-shadow(0 0 4px rgba(212,175,55,0.4));">
      <span style="font-size: 11px; font-weight: 800; color: #ffffff; letter-spacing: 0.5px;">11FUT MANAGER</span>
    </div>
  `;

  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 14px;">
      ${headerHtml}
      ${secSuplentesHtml}
      ${secCTHtml}
    </div>
    ${marqueeHtml}
  `;

  return container;
}

export async function exportarPNG(eq, btnElement) {
  const el = document.getElementById(`cancha-${eq}`) || document.getElementById(`pizarra-${eq}`);
  if (!el || !btnElement) return;

  const eqName = (perfil[`eq${eq}`] || 'EQUIPO').toUpperCase();
  const clubName = (perfil.club || eqName || '11FUT MANAGER').toUpperCase();
  const catName = (perfil.categoriaActiva || '').toUpperCase();
  const esquemaVal = document.getElementById(`esquema-${eq}`)?.value || '';
  const modoVal = document.getElementById(`modo-${eq}`)?.value || '11';

  const orig = btnElement.innerHTML;
  btnElement.innerHTML = '⏳ GENERANDO PNG CON CANCHA Y BANQUILLO...';
  btnElement.disabled = true;

  try {
    const html2canvasModule = await import("html2canvas");
    const html2canvas = html2canvasModule.default || html2canvasModule;

    // 1. Capturar la Cancha con todas sus fichas, dorsales y trazos tácticos
    const pitchCanvas = await html2canvas(el, {
      backgroundColor: '#070a10',
      scale: 2.5,
      useCORS: true,
      allowTaint: true,
      logging: false,
      imageTimeout: 0
    });

    // 2. Construir y capturar el Banquillo Oficial (Suplentes + Cuerpo Técnico del Plantel)
    const minBenchHeight = Math.max(el.clientHeight || 550, 600);
    const benchEl = crearBanquilloExportElement(eq, minBenchHeight);
    benchEl.style.position = 'fixed';
    benchEl.style.left = '-9999px';
    benchEl.style.top = '0';
    benchEl.style.zIndex = '-9999';
    document.body.appendChild(benchEl);

    let benchCanvas;
    try {
      benchCanvas = await html2canvas(benchEl, {
        backgroundColor: '#070a10',
        scale: 2.5,
        useCORS: true,
        allowTaint: true,
        logging: false,
        imageTimeout: 0
      });
    } finally {
      benchEl.remove();
    }

    // 3. Determinar disposición y dimensiones de la imagen final compuesta
    const isPitchHorizontal = pitchCanvas.width > pitchCanvas.height;
    const padding = Math.round(pitchCanvas.width * 0.025);
    const gap = Math.round(pitchCanvas.width * 0.02);

    let totalWidth, totalHeight, pitchX, pitchY, benchX, benchY;
    let headerHeight, footerHeight;

    if (isPitchHorizontal) {
      totalWidth = Math.max(pitchCanvas.width, benchCanvas.width) + (padding * 2);
      headerHeight = Math.round(totalWidth * 0.06);
      footerHeight = Math.round(totalWidth * 0.038);
      totalHeight = headerHeight + pitchCanvas.height + gap + benchCanvas.height + footerHeight + (padding * 2);

      pitchX = padding + Math.round((totalWidth - (padding * 2) - pitchCanvas.width) / 2);
      pitchY = headerHeight + padding;
      benchX = padding + Math.round((totalWidth - (padding * 2) - benchCanvas.width) / 2);
      benchY = pitchY + pitchCanvas.height + gap;
    } else {
      totalWidth = pitchCanvas.width + benchCanvas.width + gap + (padding * 2);
      headerHeight = Math.round(totalWidth * 0.055);
      footerHeight = Math.round(totalWidth * 0.032);
      const contentHeight = Math.max(pitchCanvas.height, benchCanvas.height);
      totalHeight = headerHeight + contentHeight + footerHeight + (padding * 2);

      pitchX = padding;
      pitchY = headerHeight + padding + Math.round((contentHeight - pitchCanvas.height) / 2);
      benchX = padding + pitchCanvas.width + gap;
      benchY = headerHeight + padding + Math.round((contentHeight - benchCanvas.height) / 2);
    }

    const outCanvas = document.createElement('canvas');
    outCanvas.width = totalWidth;
    outCanvas.height = totalHeight;
    const ctx = outCanvas.getContext('2d');

    // Fondo global oscuro con gradiente premium de estadio
    const bgGrad = ctx.createLinearGradient(0, 0, outCanvas.width, outCanvas.height);
    bgGrad.addColorStop(0, '#06080c');
    bgGrad.addColorStop(0.5, '#0a0f19');
    bgGrad.addColorStop(1, '#05070a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);

    // ── HEADER SUPERIOR ELEGANTE ──
    const gradHeader = ctx.createLinearGradient(0, 0, outCanvas.width, 0);
    gradHeader.addColorStop(0, '#0a0f18');
    gradHeader.addColorStop(0.5, '#141c2c');
    gradHeader.addColorStop(1, '#0a0f18');
    ctx.fillStyle = gradHeader;
    ctx.fillRect(0, 0, outCanvas.width, headerHeight);

    // Borde dorado inferior del header
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(0, headerHeight - 3, outCanvas.width, 3);

    // Textos del Header
    const fontBase = Math.round(totalWidth * 0.018);
    ctx.fillStyle = '#d4af37';
    ctx.font = `bold ${Math.round(fontBase * 1.35)}px 'Barlow Condensed', sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(clubName + (catName ? ` • ${catName}` : ''), padding + 12, Math.round(headerHeight * 0.62));

    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${fontBase}px 'Barlow Condensed', sans-serif`;
    ctx.textAlign = 'right';
    const esquemaTxt = esquemaVal ? `SISTEMA: ${esquemaVal.toUpperCase()} (FÚTBOL ${modoVal})` : `FÚTBOL ${modoVal}`;
    ctx.fillText(esquemaTxt, outCanvas.width - padding - 12, Math.round(headerHeight * 0.62));

    // ── DIBUJAR CANCHA Y BANQUILLO ──
    ctx.drawImage(pitchCanvas, pitchX, pitchY);
    ctx.drawImage(benchCanvas, benchX, benchY);

    // ── FOOTER ELEGANTE ──
    const gradFooter = ctx.createLinearGradient(0, 0, outCanvas.width, 0);
    gradFooter.addColorStop(0, '#070a10');
    gradFooter.addColorStop(0.5, '#0d131f');
    gradFooter.addColorStop(1, '#070a10');
    ctx.fillStyle = gradFooter;
    ctx.fillRect(0, outCanvas.height - footerHeight, outCanvas.width, footerHeight);

    // Borde dorado superior del footer
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(0, outCanvas.height - footerHeight, outCanvas.width, 2);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = `600 ${Math.round(fontBase * 0.85)}px 'Barlow Condensed', sans-serif`;
    ctx.textAlign = 'center';
    const fechaHoy = new Date().toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' });
    ctx.fillText(`11FUT MANAGER • ALINEACIÓN Y BANQUILLO OFICIAL • ${fechaHoy.toUpperCase()}`, outCanvas.width / 2, outCanvas.height - Math.round(footerHeight * 0.38));

    // Descarga del PNG
    const link = document.createElement('a');
    link.download = `tactica_${eqName}_${new Date().toLocaleDateString('es-ES').replace(/\//g, '-')}.png`;
    link.href = outCanvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    mostrarNotificacionApp('Imagen Guardada', '✅ Imagen táctica con banquillo y cuerpo técnico descargada en alta resolución.');
  } catch (e) {
    mostrarNotificacionApp('Error al exportar', 'Ocurrió un error al generar la imagen PNG.', false);
    console.error(e);
  } finally {
    btnElement.innerHTML = orig;
    btnElement.disabled = false;
  }
}

export async function compartirTactica(eq, btnElement) {
  const el = document.getElementById(`cancha-${eq}`) || document.getElementById(`pizarra-${eq}`);
  if (!el || !btnElement) return;

  const eqName = (perfil[`eq${eq}`] || 'EQUIPO').toUpperCase();
  const clubName = (perfil.club || eqName || '11FUT MANAGER').toUpperCase();
  const catName = (perfil.categoriaActiva || '').toUpperCase();
  const esquemaVal = document.getElementById(`esquema-${eq}`)?.value || '';
  const modoVal = document.getElementById(`modo-${eq}`)?.value || '11';

  const orig = btnElement.innerHTML;
  btnElement.innerHTML = '⏳ PREPARANDO ENVÍO...';
  btnElement.disabled = true;

  try {
    const html2canvasModule = await import("html2canvas");
    const html2canvas = html2canvasModule.default || html2canvasModule;

    const pitchCanvas = await html2canvas(el, {
      backgroundColor: '#070a10',
      scale: 2.2,
      useCORS: true,
      allowTaint: true,
      logging: false,
      imageTimeout: 0
    });

    const minBenchHeight = Math.max(el.clientHeight || 550, 600);
    const benchEl = crearBanquilloExportElement(eq, minBenchHeight);
    benchEl.style.position = 'fixed';
    benchEl.style.left = '-9999px';
    benchEl.style.top = '0';
    benchEl.style.zIndex = '-9999';
    document.body.appendChild(benchEl);

    let benchCanvas;
    try {
      benchCanvas = await html2canvas(benchEl, {
        backgroundColor: '#070a10',
        scale: 2.2,
        useCORS: true,
        allowTaint: true,
        logging: false,
        imageTimeout: 0
      });
    } finally {
      benchEl.remove();
    }

    const isPitchHorizontal = pitchCanvas.width > pitchCanvas.height;
    const padding = Math.round(pitchCanvas.width * 0.025);
    const gap = Math.round(pitchCanvas.width * 0.02);
    let totalWidth, totalHeight, pitchX, pitchY, benchX, benchY;
    let headerHeight, footerHeight;

    if (isPitchHorizontal) {
      totalWidth = Math.max(pitchCanvas.width, benchCanvas.width) + (padding * 2);
      headerHeight = Math.round(totalWidth * 0.06);
      footerHeight = Math.round(totalWidth * 0.038);
      totalHeight = headerHeight + pitchCanvas.height + gap + benchCanvas.height + footerHeight + (padding * 2);
      pitchX = padding + Math.round((totalWidth - (padding * 2) - pitchCanvas.width) / 2);
      pitchY = headerHeight + padding;
      benchX = padding + Math.round((totalWidth - (padding * 2) - benchCanvas.width) / 2);
      benchY = pitchY + pitchCanvas.height + gap;
    } else {
      totalWidth = pitchCanvas.width + benchCanvas.width + gap + (padding * 2);
      headerHeight = Math.round(totalWidth * 0.055);
      footerHeight = Math.round(totalWidth * 0.032);
      const contentHeight = Math.max(pitchCanvas.height, benchCanvas.height);
      totalHeight = headerHeight + contentHeight + footerHeight + (padding * 2);
      pitchX = padding;
      pitchY = headerHeight + padding + Math.round((contentHeight - pitchCanvas.height) / 2);
      benchX = padding + pitchCanvas.width + gap;
      benchY = headerHeight + padding + Math.round((contentHeight - benchCanvas.height) / 2);
    }

    const outCanvas = document.createElement('canvas');
    outCanvas.width = totalWidth;
    outCanvas.height = totalHeight;
    const ctx = outCanvas.getContext('2d');

    const bgGrad = ctx.createLinearGradient(0, 0, outCanvas.width, outCanvas.height);
    bgGrad.addColorStop(0, '#06080c');
    bgGrad.addColorStop(0.5, '#0a0f19');
    bgGrad.addColorStop(1, '#05070a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);

    const gradHeader = ctx.createLinearGradient(0, 0, outCanvas.width, 0);
    gradHeader.addColorStop(0, '#0a0f18');
    gradHeader.addColorStop(0.5, '#141c2c');
    gradHeader.addColorStop(1, '#0a0f18');
    ctx.fillStyle = gradHeader;
    ctx.fillRect(0, 0, outCanvas.width, headerHeight);

    ctx.fillStyle = '#d4af37';
    ctx.fillRect(0, headerHeight - 3, outCanvas.width, 3);

    const fontBase = Math.round(totalWidth * 0.018);
    ctx.fillStyle = '#d4af37';
    ctx.font = `bold ${Math.round(fontBase * 1.35)}px 'Barlow Condensed', sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(clubName + (catName ? ` • ${catName}` : ''), padding + 12, Math.round(headerHeight * 0.62));

    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${fontBase}px 'Barlow Condensed', sans-serif`;
    ctx.textAlign = 'right';
    const esquemaTxt = esquemaVal ? `SISTEMA: ${esquemaVal.toUpperCase()} (FÚTBOL ${modoVal})` : `FÚTBOL ${modoVal}`;
    ctx.fillText(esquemaTxt, outCanvas.width - padding - 12, Math.round(headerHeight * 0.62));

    ctx.drawImage(pitchCanvas, pitchX, pitchY);
    ctx.drawImage(benchCanvas, benchX, benchY);

    const gradFooter = ctx.createLinearGradient(0, 0, outCanvas.width, 0);
    gradFooter.addColorStop(0, '#070a10');
    gradFooter.addColorStop(0.5, '#0d131f');
    gradFooter.addColorStop(1, '#070a10');
    ctx.fillStyle = gradFooter;
    ctx.fillRect(0, outCanvas.height - footerHeight, outCanvas.width, footerHeight);

    ctx.fillStyle = '#d4af37';
    ctx.fillRect(0, outCanvas.height - footerHeight, outCanvas.width, 2);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = `600 ${Math.round(fontBase * 0.85)}px 'Barlow Condensed', sans-serif`;
    ctx.textAlign = 'center';
    const fechaHoy = new Date().toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' });
    ctx.fillText(`11FUT MANAGER • ALINEACIÓN Y BANQUILLO OFICIAL • ${fechaHoy.toUpperCase()}`, outCanvas.width / 2, outCanvas.height - Math.round(footerHeight * 0.38));

    // Web Share API
    const blobPromise = new Promise(resolve => outCanvas.toBlob(resolve, 'image/png'));
    const blob = await blobPromise;

    if (blob && navigator.share && navigator.canShare) {
      const fileName = `alineacion_${eqName}_${fechaHoy.replace(/\//g, '-')}.png`;
      const file = new File([blob], fileName, { type: 'image/png' });

      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Alineación Oficial - ${clubName}`,
          text: `📋 Convocatoria y táctica oficial de ${clubName} (${esquemaTxt}). Generado con 11FUT MANAGER.`,
          files: [file]
        });
        mostrarNotificacionApp('Alineación Compartida', '✅ Compartida exitosamente.');
        return;
      }
    }

    // Fallback: descarga directa
    const link = document.createElement('a');
    link.download = `tactica_${eqName}_${new Date().toLocaleDateString('es-ES').replace(/\//g, '-')}.png`;
    link.href = outCanvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    mostrarNotificacionApp('Imagen Guardada', '✅ Imagen táctica descargada en tu dispositivo (puedes adjuntarla en WhatsApp).');
  } catch (e) {
    if (e.name !== 'AbortError') {
      mostrarNotificacionApp('Error al compartir', 'Ocurrió un error al preparar la imagen.', false);
      console.error(e);
    }
  } finally {
    btnElement.innerHTML = orig;
    btnElement.disabled = false;
  }
}

export function mostrarToastPizarraFullscreen(eq = 'A', titulo, mensaje, esExito = true) {
  const banner = document.getElementById(`fs-toast-banner-${eq}`);
  if (!banner) return;
  banner.innerHTML = `
    <span style="font-size:22px;flex-shrink:0;">${esExito ? '✅' : '🔔'}</span>
    <div>
      <div style="font-weight:900;color:${esExito ? 'var(--verde-campo)' : 'var(--oro)'};letter-spacing:0.5px;">${titulo.toUpperCase()}</div>
      <div style="font-size:12px;color:#eee;margin-top:2px;">${mensaje}</div>
    </div>
  `;
  banner.style.display = 'flex';

  clearTimeout(banner._timer);
  banner._timer = setTimeout(() => {
    banner.style.display = 'none';
  }, 5000);
}

window._mostrarToastPizarraFullscreen = mostrarToastPizarraFullscreen;

window._toggleRotacionPizarra = (eq = 'A') => {
  const layout = document.getElementById(`pizarra-${eq}`);
  if (!layout) return;
  layout.classList.toggle('force-landscape');
  const isRotated = layout.classList.contains('force-landscape');
  mostrarNotificacionApp('Orientación Cambiada', isRotated ? '🔄 Cancha rotada a modo Horizontal.' : '📱 Cancha en orientación Normal.');
};

window._toggleTacticaSection = (secId) => {
  const target = document.getElementById(secId);
  const arrow = document.getElementById(`arrow-${secId}`);
  const btn = target ? target.parentElement.querySelector('.tactica-accordion-header') : null;
  if (!target) return;

  const isCurrentlyOpen = target.style.display !== 'none';
  if (isCurrentlyOpen) {
    target.style.display = 'none';
    if (arrow) arrow.textContent = '►';
    if (btn) btn.classList.remove('active');
  } else {
    target.style.display = 'block';
    if (arrow) arrow.textContent = '▼';
    if (btn) btn.classList.add('active');
  }
};
