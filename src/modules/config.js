import { perfil, setPinHash, setCategoriaActiva, autoSaveLocal, updateStats, updateHistorial, categoriasData, plantel, currentProfile, isSuperAdmin, DEFAULT_PLANTEL, DEFAULT_PERFIL, DEFAULT_PLANTILLA_CONVOCATORIA, aplicarPlantillaConvocatoria, obtenerAvatarPerfil, sincronizarAvataresConLogoClub, esAdminOEntrenadorUnico, TABLA_PLANES_SAAS, TABLA_SAAS_PLANES, obtenerPlanPorDTs, KITS, generarFechaVencimientoPrueba, asegurarPerfilFisioterapia } from "./state.js";
import { guardarFirebase, hashPin, getPublicId, auth, db, sincronizarEstadoDesdeNube } from "../services/firebase.js";
import { doc, setDoc } from "firebase/firestore";
import { signOut, signInWithEmailAndPassword } from "firebase/auth";
import { isBiometricSupported, hasBiometricRegistered, getBiometricLinkedAccount, registerBiometric, unlinkBiometric, clearLocalStoragePreservingBiometric, updateBiometricSecretIfLinked } from "./biometric.js";
import { obtenerConfiguracionPasarelas } from "./superAdmin.js";
import { subirImagenCloudinary, subirKitCloudinary, resizarImagenPNG, resizarImagen } from "../services/cloudinary.js";
import { renderStats } from "./stats.js";
import { renderHistorial } from "./history.js";
import { actualizarTactica, FORMACIONES, renderSelectEsquemas } from "./tactics.js";
import { KIT_DESIGNS, KIT_COLOR_PALETTE, CHALECO_COLOR_PALETTE, KIT_QUICK_PRESETS, DEFAULT_KIT_DESIGN, generarCamisetaSVG } from "./kitDesigner.js";

const DEFAULT_LOGO = "https://res.cloudinary.com/djhpfdklk/image/upload/v1785381498/11fut_logo_iqnyxk.png";

let historialNotificaciones = [];

export function limpiarHistorialNotificaciones() {
  historialNotificaciones = [];
  const badge = document.getElementById('notif-count-badge');
  const lista = document.getElementById('lista-notificaciones-historial');
  if (badge) {
    badge.style.display = 'none';
    badge.textContent = '0';
  }
  if (lista) {
    lista.innerHTML = '<div style="font-size:11px;color:#aaa;text-align:center;padding:10px;">Sin notificaciones recientes.</div>';
  }
}

export function agregarNotificacionCampana(titulo, mensaje, esExito = true) {

  const badge = document.getElementById('notif-count-badge');
  const lista = document.getElementById('lista-notificaciones-historial');

  const notifObj = {
    id: Date.now(),
    titulo,
    mensaje,
    esExito,
    hora: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  };

  historialNotificaciones.unshift(notifObj);
  if (historialNotificaciones.length > 25) historialNotificaciones.pop();

  if (badge) {
    badge.style.display = 'flex';
    badge.textContent = historialNotificaciones.length;
  }

  if (lista) {
    lista.innerHTML = historialNotificaciones.map(n => `
      <div style="background:rgba(255,255,255,0.05);border-left:3px solid ${n.esExito ? 'var(--verde-campo)' : 'var(--oro)'};padding:8px 10px;border-radius:6px;margin-bottom:4px;">
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:${n.esExito ? 'var(--verde-campo)' : 'var(--oro)'};">
          <span>${n.esExito ? '✅' : '🔔'} ${n.titulo}</span>
          <span style="font-size:9px;color:#888;">${n.hora}</span>
        </div>
        <div style="font-size:11px;color:#eee;margin-top:2px;">${n.mensaje}</div>
      </div>
    `).join('');
  }
}

export function mostrarToastRapido(titulo, mensaje, esExito = true) {
  agregarNotificacionCampana(titulo, mensaje, esExito);
  if (typeof window._mostrarToastPizarraFullscreen === 'function') {
    window._mostrarToastPizarraFullscreen('A', titulo, mensaje, esExito);
  }

  const activeFS = document.fullscreenElement ||
    document.webkitFullscreenElement ||
    document.msFullscreenElement ||
    document.querySelector('.campo-layout.fullscreen');

  const targetContainer = activeFS || document.body;

  // Limpiar contenedores huérfanos anteriores
  document.querySelectorAll('#toast-app-container').forEach(el => el.remove());

  const toast = document.createElement('div');
  toast.id = 'toast-app-container';
  const isMobile = window.innerWidth <= 600;

  toast.style.cssText = isMobile
    ? 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:99999999;display:flex;flex-direction:column;gap:8px;pointer-events:none;width:90%;max-width:400px;'
    : 'position:fixed;top:20px;right:20px;z-index:99999999;display:flex;flex-direction:column;gap:8px;pointer-events:none;max-width:400px;';

  targetContainer.appendChild(toast);

  const toastItem = document.createElement('div');
  toastItem.style.cssText = `background:rgba(10,14,20,0.96);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border:1px solid ${esExito ? 'var(--verde-campo)' : 'var(--oro)'};color:#fff;padding:14px 18px;border-radius:12px;font-size:13px;box-shadow:0 10px 35px rgba(0,0,0,0.9);display:flex;align-items:center;gap:12px;pointer-events:auto;width:100%;box-sizing:border-box;animation:fadeIn 0.3s ease;`;
  toastItem.innerHTML = `
    <span style="font-size:24px;flex-shrink:0;">${esExito ? '✅' : '🔔'}</span>
    <div style="flex:1;">
      <div style="font-weight:900;color:${esExito ? 'var(--verde-campo)' : 'var(--oro)'};font-size:13px;font-family:'Barlow Condensed',sans-serif;letter-spacing:0.8px;">${titulo.toUpperCase()}</div>
      <div style="font-size:12px;color:#eee;margin-top:2px;line-height:1.3;">${mensaje}</div>
    </div>
  `;

  toast.appendChild(toastItem);

  // Extender tiempo de visualización en pantalla a 5000ms (5 segundos)
  setTimeout(() => {
    toastItem.style.opacity = '0';
    toastItem.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
    toastItem.style.transform = 'translateY(-10px)';
    setTimeout(() => {
      toastItem.remove();
      if (toast.children.length === 0) toast.remove();
    }, 400);
  }, 5000);
}

export function mostrarNotificacionApp(titulo, mensaje, esExito = true) {
  mostrarToastRapido(titulo, mensaje, esExito);
}

export function mostrarConfirmacionApp(titulo, mensaje, onConfirm) {
  const modal = document.getElementById('modal');
  const modalContent = document.getElementById('modal-content');
  if (!modal || !modalContent) return;

  window._modalCallbackConfirm = () => {
    document.getElementById('modal').style.display = 'none';
    if (typeof onConfirm === 'function') onConfirm();
  };

  modalContent.innerHTML = `
    <div class="modal-title">❓ ${titulo.toUpperCase()}</div>
    <div class="card" style="text-align:center;padding:20px 14px;">
      <div style="font-size:14px;color:#eee;margin-bottom:16px;">${mensaje}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <button class="btn btn-red" onclick="window._modalCallbackConfirm()">SÍ, CONFIRMAR</button>
        <button class="btn btn-gray" onclick="document.getElementById('modal').style.display='none'">CANCELAR</button>
      </div>
    </div>
  `;

  modal.style.display = 'flex';
}


let _autoSaveTimer = null;

function _dispararAutoGuardado(inmediato = false) {
  clearTimeout(_autoSaveTimer);
  _autoSaveTimer = null;
  const ejecutar = () => {
    // Capturar valores de los campos del modal antes de guardar
    const cfgClubInput = document.getElementById('cfg-club');
    if (cfgClubInput && cfgClubInput.value.trim()) {
      perfil.club = cfgClubInput.value.trim();
      perfil.eqA = perfil.club;
    }
    // Auto-guardar PINs, nombres y equipos de perfiles
    if (perfil.profiles) {
      perfil.profiles.forEach(p => {
        const inputPin = document.getElementById(`cfg-pin-input-${p.id}`);
        const inputNombre = document.getElementById(`cfg-nombre-input-${p.id}`);
        const inputEquipos = document.getElementById(`cfg-equipos-input-${p.id}`);
        if (inputPin !== null) p.pin = inputPin.value.trim();
        if (inputNombre && inputNombre.value.trim()) p.nombre = inputNombre.value.trim();
        if (inputEquipos !== null) {
          const eqList = inputEquipos.value ? inputEquipos.value.split(',').map(s => s.trim()).filter(Boolean).slice(0, 3) : [];
          p.equipos = eqList;
          if (eqList.length > 0 && !p.categoria) p.categoria = eqList[0];
        }
        p.avatar = obtenerAvatarPerfil(p);
      });
    }    // Auto-guardar modo y esquema táctico favorito predeterminado
    const modoSelect = document.getElementById('cfg-modo-predeterminado');
    const esqSelect = document.getElementById('cfg-esquema-predeterminado');
    if (modoSelect && modoSelect.value) {
      perfil.modoPredeterminado = modoSelect.value;
    }
    if (esqSelect && esqSelect.value) {
      perfil.esquemaPredeterminado = esqSelect.value;
    }
    const convTplArea = document.getElementById('cfg-convocatoria-template');
    const convScopeSel = document.getElementById('cfg-conv-scope');
    if (convTplArea && convTplArea.value.trim()) {
      const sc = convScopeSel?.value || '__club__';
      if (sc.startsWith('cat:')) {
        const catKey = sc.slice(4);
        if (categoriasData[catKey]) categoriasData[catKey].plantillaConvocatoria = convTplArea.value.trim();
      } else {
        perfil.plantillaConvocatoria = convTplArea.value.trim();
      }
    }

    autoSaveLocal();
    guardarFirebase();
    // Indicador sutil de guardado automático
    const ind = document.getElementById('cfg-autosave-indicator');
    if (ind) {
      ind.textContent = '✅ Guardado automáticamente';
      ind.style.opacity = '1';
      setTimeout(() => { ind.style.opacity = '0'; }, 2000);
    }
  };

  if (inmediato) {
    ejecutar();
  } else {
    _autoSaveTimer = setTimeout(ejecutar, 800);
  }
}

export async function abrirConfig() {
  const modal = document.getElementById('config-modal');
  if (!modal) return;

  modal.style.zIndex = '10001';
  modal.style.display = 'flex';

  try {
    await sincronizarEstadoDesdeNube().catch(() => {});
    asegurarPerfilFisioterapia();

    const emailDisplay = document.getElementById('cfg-email-display');
    if (emailDisplay) emailDisplay.textContent = perfil.email || 'Invitado';

    const clubDisplay = document.getElementById('cfg-club-display');
    if (clubDisplay) clubDisplay.textContent = perfil.club || '11FUT MANAGER';

    const cfgClubInput = document.getElementById('cfg-club');
    if (cfgClubInput) cfgClubInput.value = perfil.club || '';

    const cfgPersonalEmail = document.getElementById('cfg-personal-email');
    if (cfgPersonalEmail) cfgPersonalEmail.value = perfil.email || '';

    const cfgPersonalWA = document.getElementById('cfg-personal-wa');
    if (cfgPersonalWA) cfgPersonalWA.value = perfil.whatsapp || perfil.telefono || '';

    const planStatusEl = document.getElementById('cfg-plan-status');
    if (planStatusEl) {
      const st = perfil.estadoCuenta || 'PRUEBA';
      planStatusEl.textContent = st;
      planStatusEl.className = st === 'ACTIVO' ? 'badge-verde' : (st === 'EN_REVISION' ? 'badge-blue' : 'badge-gold');
    }

    const planVencEl = document.getElementById('cfg-plan-vencimiento');
    if (planVencEl) {
      if (isSuperAdmin()) {
        planVencEl.textContent = 'ACCESO VITALICIO';
      } else {
        const maxP = perfil.maxPerfiles || 1;
        const dtsPlan = maxP <= 1 ? 1 : (maxP - 1);
        const planInfo = obtenerPlanPorDTs(dtsPlan);
        const planTxt = dtsPlan > 10 ? `Plan Institucional (${dtsPlan} DTs)` : planInfo.nombre;
        let vencTxt = '';
        if (perfil.fechaVencimiento) {
          try {
            vencTxt = ' • Vence: ' + new Date(perfil.fechaVencimiento).toLocaleDateString();
          } catch (e) {
            vencTxt = ' • Vence: ' + perfil.fechaVencimiento;
          }
        }
        planVencEl.textContent = `${planTxt}${vencTxt}`;
      }
    }

    renderCategoriasConfigUI();
    renderKitGallery('A');
    renderEsquemaPredeterminadoUI();
    renderPerfilesPinsUI();
    renderPlantillaConvocatoriaConfigUI();
    renderBiometricConfigUI();

    const imgPrev = document.getElementById('img-prev-cfg-logo');
    const divPrev = document.getElementById('prev-cfg-logo');
    const icoLogo = document.getElementById('ico-cfg-logo');

    const logoActual = perfil.logo || DEFAULT_LOGO;
    if (imgPrev) imgPrev.src = logoActual;
    if (divPrev) divPrev.style.display = 'block';
    if (icoLogo) icoLogo.style.display = 'none';

    setTimeout(() => {
      modal.querySelectorAll('input, select, textarea').forEach(el => {
        el.removeEventListener('change', _dispararAutoGuardado);
        el.removeEventListener('input', _dispararAutoGuardado);
        el.addEventListener('change', _dispararAutoGuardado);
        el.addEventListener('input', _dispararAutoGuardado);
      });
    }, 100);
  } catch (e) {
    console.error('Error al cargar datos del modal de configuración:', e);
  }
}

export function renderEsquemaPredeterminadoUI() {
  const modoSelect = document.getElementById('cfg-modo-predeterminado');
  const esqSelect = document.getElementById('cfg-esquema-predeterminado');
  if (!modoSelect || !esqSelect) return;

  const modoActual = modoSelect.value || perfil.modoPredeterminado || '11';
  modoSelect.value = modoActual;

  const formacionesModo = FORMACIONES[modoActual] || FORMACIONES['11'];
  const esqActual = perfil.esquemaPredeterminado || '1-4-4-2';

  let html = '';

  // 1. Esquemas personalizados del club (filtrados por formato de juego)
  const customs = (perfil.esquemasCustom || []).filter(c => c.modo === modoActual);
  if (customs.length > 0) {
    html += '<optgroup label="⭐ Mis Esquemas Personalizados">';
    customs.forEach(c => {
      const val = 'custom_' + c.id;
      html += '<option value="' + val + '" ' + (val === esqActual ? 'selected' : '') + '>⭐ ' + c.nombre + ' (Personalizado)</option>';
    });
    html += '</optgroup>';
  }

  // 2. Esquemas base estándar
  html += '<optgroup label="📋 Esquemas Estándar (Fútbol ' + modoActual + ')">';
  Object.keys(formacionesModo).forEach(key => {
    html += '<option value="' + key + '" ' + (key === esqActual ? 'selected' : '') + '>' + key + '</option>';
  });
  html += '</optgroup>';

  esqSelect.innerHTML = html;
  if (esqActual) {
    esqSelect.value = esqActual;
  }

  // Actualizar badge indicador del esquema favorito
  const badgeEl = document.getElementById('cfg-esquema-favorito-badge');
  if (badgeEl) {
    const textoOpcion = esqSelect.options[esqSelect.selectedIndex]?.text || esqActual;
    badgeEl.innerHTML = '<span>⭐ Favorito Activo:</span> <strong style="color:var(--oro);margin-left:4px;">' + textoOpcion + '</strong>';
  }

  renderListaEsquemasCustomConfig(modoActual);
}

export function renderListaEsquemasCustomConfig(modoActual) {
  const listaCont = document.getElementById('cfg-lista-esquemas-custom');
  if (!listaCont) return;

  const esquemas = perfil.esquemasCustom || [];
  if (esquemas.length === 0) {
    listaCont.innerHTML = '<div style="font-size:11px;color:#777;padding:10px;background:#0d0d0d;border-radius:6px;border:1px dashed #333;text-align:center;">' +
      'No tienes esquemas personalizados creados aún.<br>' +
      '<span style="color:#aaa;">Ve a la <strong>Cancha Táctica</strong>, mueve tus jugadores y toca <strong>"💾 GUARDAR ESQUEMA"</strong> para crear y agregarlo a tus favoritos.</span>' +
      '</div>';
    return;
  }

  const esqFavorito = perfil.esquemaPredeterminado || '1-4-4-2';

  let html = '<div style="display:flex;flex-direction:column;gap:6px;">';
  esquemas.forEach(esq => {
    const val = 'custom_' + esq.id;
    const esFavorito = esqFavorito === val;
    html += '<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;background:#141414;border-radius:8px;border:1px solid ' + (esFavorito ? 'var(--oro)' : '#2a2a2a') + ';">' +
      '<div>' +
      '<div style="font-size:12px;font-weight:800;color:' + (esFavorito ? 'var(--oro)' : '#fff') + ';display:flex;align-items:center;gap:6px;">' +
      (esFavorito ? '⭐' : '📋') + ' ' + esq.nombre + ' ' +
      (esFavorito ? '<span style="font-size:9px;background:var(--oro);color:#000;padding:1px 6px;border-radius:10px;font-weight:900;">FAVORITO</span>' : '') +
      '</div>' +
      '<div style="font-size:10px;color:#888;">Formato: Fútbol ' + (esq.modo || '11') + '</div>' +
      '</div>' +
      '<div style="display:flex;gap:6px;align-items:center;">' +
      (!esFavorito ? '<button type="button" class="btn btn-gold" onclick="window._establecerEsquemaFavoritoDirecto(\'' + val + '\', \'' + (esq.modo || '11') + '\')" style="font-size:10px;padding:4px 8px;">⭐ Hacer Favorito</button>' : '<span style="font-size:11px;color:#2ecc71;font-weight:700;">✅ Activo</span>') +
      '<button type="button" class="btn btn-red" onclick="window._eliminarEsquemaCustom(\'' + esq.id + '\')" style="font-size:10px;padding:4px 6px;" title="Eliminar este esquema">🗑️</button>' +
      '</div>' +
      '</div>';
  });
  html += '</div>';
  listaCont.innerHTML = html;
}

window._renderEsquemaPredeterminadoUI = renderEsquemaPredeterminadoUI;
window._renderListaEsquemasCustomConfig = renderListaEsquemasCustomConfig;

export function guardarEsquemaPredeterminadoConfig() {
  const modoSelect = document.getElementById('cfg-modo-predeterminado');
  const esqSelect = document.getElementById('cfg-esquema-predeterminado');
  if (!modoSelect || !esqSelect) return;

  perfil.modoPredeterminado = modoSelect.value;
  perfil.esquemaPredeterminado = esqSelect.value;

  const activePlantel = (categoriasData && perfil.categoriaActiva && categoriasData[perfil.categoriaActiva])
    ? categoriasData[perfil.categoriaActiva].plantel
    : (plantel || {});
  if (activePlantel) {
    activePlantel.esquema_A = perfil.esquemaPredeterminado;
    delete activePlantel.pos_custom_A;
  }

  autoSaveLocal();
  guardarFirebase();

  const modoA = document.getElementById('modo-A');
  const esquemaA = document.getElementById('esquema-A');
  if (modoA && perfil.modoPredeterminado) {
    modoA.value = perfil.modoPredeterminado;
  }
  if (esquemaA) {
    esquemaA.dataset.userSelected = 'false';
    renderSelectEsquemas('A');
    esquemaA.value = perfil.esquemaPredeterminado;
  }

  actualizarTactica('A');
  renderEsquemaPredeterminadoUI();

  const nombreEsq = esqSelect.options[esqSelect.selectedIndex]?.text || perfil.esquemaPredeterminado;
  mostrarNotificacionApp('Esquema Favorito Guardado', '⭐ Se estableció **' + nombreEsq + '** (Fútbol ' + perfil.modoPredeterminado + ') como el esquema táctico favorito y predeterminado.');
}

window._guardarEsquemaPredeterminadoConfig = guardarEsquemaPredeterminadoConfig;

window._establecerEsquemaFavoritoDirecto = (esqVal, modoVal) => {
  const modoSelect = document.getElementById('cfg-modo-predeterminado');
  const esqSelect = document.getElementById('cfg-esquema-predeterminado');
  if (modoSelect) modoSelect.value = modoVal;
  perfil.modoPredeterminado = modoVal;
  perfil.esquemaPredeterminado = esqVal;

  renderEsquemaPredeterminadoUI();
  guardarEsquemaPredeterminadoConfig();
};

window._eliminarEsquemaCustom = (esqId) => {
  const esquema = (perfil.esquemasCustom || []).find(e => e.id === esqId);
  const nombre = esquema ? esquema.nombre : 'este esquema';
  if (!confirm('¿Estás seguro de eliminar el esquema táctico "' + nombre + '"?')) return;

  perfil.esquemasCustom = (perfil.esquemasCustom || []).filter(e => e.id !== esqId);
  if (perfil.esquemaPredeterminado === 'custom_' + esqId) {
    perfil.esquemaPredeterminado = '1-4-4-2';
  }

  autoSaveLocal();
  guardarFirebase();
  renderSelectEsquemas('A');
  renderEsquemaPredeterminadoUI();
  actualizarTactica('A');
  mostrarNotificacionApp('Esquema Eliminado', '🗑️ Se eliminó el esquema "' + nombre + '".');
};

export function renderPerfilesPinsUI() {
  const cont = document.getElementById('cfg-lista-perfiles-pins');
  if (!cont) return;

  const isMaster = isSuperAdmin();
  const maxContratado = isMaster ? 11 : (perfil.maxPerfiles || 1);
  const esAdmin = esAdminOEntrenadorUnico(currentProfile);
  const puedeGestionarPins = esAdmin || maxContratado === 1 || isMaster;

  if (!puedeGestionarPins) {
    cont.innerHTML = `
      <div style="font-size:12px;color:#aaa;padding:14px;text-align:center;background:#0d0d0d;border-radius:8px;border:1px dashed #444;">
        🔒 La gestión de PINs y perfiles está reservada para el <strong>Director Deportivo (ADMIN)</strong> del club.
      </div>
    `;
    return;
  }

  if (!perfil.profiles || !Array.isArray(perfil.profiles) || perfil.profiles.length === 0) {
    perfil.profiles = [{
      id: "dt_principal",
      nombre: perfil.club ? `Entrenador ${perfil.club}` : "Entrenador Principal",
      rol: maxContratado === 1 ? "DT" : "ADMIN",
      categoria: perfil.categoriaActiva || "Principal",
      equipos: [perfil.categoriaActiva || "Principal"],
      pin: "1234",
      avatar: perfil.logo || DEFAULT_LOGO
    }];
  }

  if (maxContratado === 1 && !isMaster) {
    // Cuenta de 1 solo perfil (Plan DT Individual)
    let soloPerfil = perfil.profiles[0];
    if (!soloPerfil) {
      soloPerfil = {
        id: "dt_principal",
        nombre: "Entrenador Principal",
        rol: "DT",
        categoria: perfil.categoriaActiva || "Principal",
        equipos: [perfil.categoriaActiva || "Principal"],
        pin: "1234",
        avatar: perfil.logo || DEFAULT_LOGO
      };
      perfil.profiles = [soloPerfil];
    }
  } else {
    // Sincronizar: garantizar que el perfil predeterminado ADMIN exista siempre en cuentas multi-perfil
    let defaultAdmin = perfil.profiles.find(p => p.id === 'admin' || p.rol === 'ADMIN');
    if (!defaultAdmin) {
      defaultAdmin = {
        id: "admin",
        nombre: "Director Deportivo",
        rol: "ADMIN",
        pin: isMaster ? "1901" : "1234",
        equipos: ["Dirección General"],
        avatar: perfil.logo || DEFAULT_LOGO
      };
      perfil.profiles.unshift(defaultAdmin);
    } else {
      defaultAdmin.id = 'admin'; // Forzar ID protegido
    }
    asegurarPerfilFisioterapia();
    if (defaultAdmin) {
      defaultAdmin.rol = 'ADMIN';
    }
  }

  // Garantizar estructura de arreglo para equipos (máx 3) sin forzar valores por defecto
  perfil.profiles.forEach(p => {
    if (!p.equipos || !Array.isArray(p.equipos)) {
      p.equipos = p.categoria ? [p.categoria] : [];
    }
    p.equipos = p.equipos.slice(0, 3);
  });

  const totalPerfiles = perfil.profiles.filter(p => p.rol !== 'FISIO' && p.id !== 'fisio' && p.rol !== 'GK_COACH' && p.id !== 'gk_coach').length;

  cont.innerHTML = `
    ${maxContratado === 1 && !isMaster ? `
      <div style="background:rgba(212,175,55,0.08);border:1px solid rgba(212,175,55,0.3);border-radius:10px;padding:12px;margin-bottom:12px;font-size:12px;">
        <div style="display:flex;align-items:center;gap:6px;font-weight:900;color:var(--oro);margin-bottom:4px;">
          <span>🧢 PERFIL DE ENTRENADOR ACTIVO (PLAN INDIVIDUAL 1 DT)</span>
        </div>
        <div style="color:#ccc;font-size:11px;line-height:1.4;">
          Tu cuenta dispone de <strong>1 DT activo</strong> con permisos completos de administración. Aquí puedes personalizar tu nombre, equipos a cargo y tu PIN numérico de acceso:
        </div>
      </div>
    ` : ''}

    <!-- LISTA DE PERFILES -->
    ${perfil.profiles.map(p => {
    const tienePIN = p.pin && p.pin.trim() !== '';
    const pinIcon = tienePIN ? '🔒' : '🔓';
    const pinColor = tienePIN ? '#d4af37' : '#555';
    const esFisio = p.rol === 'FISIO' || p.id === 'fisio';
    const esGkCoach = p.rol === 'GK_COACH' || p.id === 'gk_coach';
    const esEspecializado = esFisio || esGkCoach;
    const esPredeterminado = p.id === 'admin' || esEspecializado || (maxContratado === 1 && !isMaster);
    const tieneEquipos = p.equipos && p.equipos.length > 0;
    const equiposTexto = tieneEquipos ? p.equipos.join(', ') : '';
    const subLabel = tieneEquipos ? `(${equiposTexto})` : '<small style="color:#888;">(Sin equipos asignados)</small>';
    const rolDisplay = esFisio ? '🏥 FISIOTERAPIA / ENFERMERÍA' : (esGkCoach ? '🧤 PREPARADOR DE PORTEROS' : ((maxContratado === 1 && !isMaster) ? 'DT (ADMIN)' : p.rol));

    const usaFotoPropia = Boolean(p.avatarPersonalizado && p.avatarCustom);
    const avatarMostrar = obtenerAvatarPerfil(p);

    return `
      <div style="background:#0d0d0d;border:1px solid ${esPredeterminado ? 'var(--oro)' : '#222'};padding:12px;border-radius:10px;margin-bottom:8px;display:flex;flex-direction:column;gap:8px;">
        <!-- Fila superior: rol + ícono PIN + botón eliminar -->
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:13px;font-weight:700;display:flex;align-items:center;gap:6px;">
            <span class="badge-gold">${rolDisplay}</span> ${subLabel} ${esPredeterminado ? '<small style="color:var(--oro);font-weight:800;">(PREDETERMINADO)</small>' : ''}
            <span style="font-size:14px;margin-left:4px;" title="${tienePIN ? 'PIN asignado' : 'Sin PIN — acceso libre'}">${pinIcon}</span>
          </span>
          ${!esPredeterminado ? `<button type="button" onclick="window._eliminarPerfilConfig('${p.id}')" style="background:rgba(231,76,60,0.15);border:1px solid rgba(231,76,60,0.4);color:#e74c3c;padding:4px 8px;border-radius:6px;cursor:pointer;font-size:11px;font-weight:700;" title="Eliminar este perfil DT">ELIMINAR</button>` : `<span style="font-size:10px;color:var(--oro);font-weight:700;background:rgba(212,175,55,0.12);padding:2px 8px;border-radius:6px;">Protegido</span>`}
        </div>
        <!-- Foto de Perfil vs Logo Predeterminado del Club -->
        <div style="display:flex;align-items:center;gap:12px;background:#131720;border:1px solid #252d3d;border-radius:8px;padding:8px 10px;">
          <div style="width:50px;height:50px;min-width:50px;border-radius:50%;border:2px solid ${usaFotoPropia ? '#2ecc71' : 'var(--oro)'};background:#0a0c10;display:flex;align-items:center;justify-content:center;overflow:hidden;">
            <img id="prev-avatar-prof-${p.id}" src="${avatarMostrar}" alt="Avatar" style="width:100%;height:100%;border-radius:50%;object-fit:${usaFotoPropia ? 'cover' : 'contain'};padding:${usaFotoPropia ? '0' : '3px'};box-sizing:border-box;" onerror="this.src='${DEFAULT_LOGO}'">
          </div>
          <div style="flex:1;min-width:0;">
            <div style="font-size:10.5px;font-weight:800;color:${usaFotoPropia ? '#34d399' : 'var(--oro)'};margin-bottom:5px;">
              ${usaFotoPropia ? '📷 Usando Foto de Perfil Propia' : '🏅 Usando Logo Predeterminado del Club'}
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <label class="btn btn-gold" style="width:auto;margin:0;padding:5px 10px;font-size:10.5px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;">
                📷 Subir Foto
                <input type="file" accept="image/*" style="display:none;" onchange="window._subirFotoPerfilIndividual('${p.id}', this)">
              </label>
              <button type="button" class="btn ${usaFotoPropia ? 'btn-gray' : 'btn-blue'}" onclick="window._usarLogoClubEnPerfil('${p.id}')" style="width:auto;margin:0;padding:5px 10px;font-size:10.5px;${!usaFotoPropia ? 'opacity:0.85;' : ''}" title="Usar siempre el logo actual del club">
                🏅 Logo del Club
              </button>
            </div>
          </div>
        </div>
        <!-- Nombre -->
        <input type="text" id="cfg-nombre-input-${p.id}" value="${p.nombre || ''}" placeholder="Nombre del Entrenador / Perfil" style="flex:1;font-size:13px;padding:8px;background:#181818;border:1px solid #333;color:#fff;border-radius:6px;">
        <!-- Equipos (máximo 3) -->
        <div style="display:flex;flex-direction:column;gap:2px;">
          <label style="font-size:10px;color:#aaa;font-weight:700;">Equipos asignados a este perfil (máx 3, sep. por coma):</label>
          ${esFisio ? `<div style="font-size:11px;color:#fca5a5;background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.3);border-radius:6px;padding:6px 8px;">🏥 Supervisión médica transversal de <strong>todas las categorías del club</strong> (Incluido en planes con Admin).</div>` : (esGkCoach ? `<div style="font-size:11px;color:#7dd3fc;background:rgba(56,189,248,0.12);border:1px solid rgba(56,189,248,0.3);border-radius:6px;padding:6px 8px;">🧤 Gestión técnica transversal de <strong>todos los porteros del club</strong> (Incluido en planes con Admin).</div>` : `<input type="text" id="cfg-equipos-input-${p.id}" value="${equiposTexto}" placeholder="Sin equipos. Escribe hasta 3 equipos (ej. Sub-16 A, Sub-16 B)" style="font-size:12px;padding:6px 8px;background:#181818;border:1px solid #333;color:#fff;border-radius:6px;">`)}
        </div>
        <!-- PIN -->
        <div style="display:flex;align-items:center;gap:8px;">
          <label style="font-size:11px;color:#aaa;font-weight:700;white-space:nowrap;">PIN (4 dígitos — dejar vacío = sin PIN):</label>
          <div style="position:relative;display:flex;align-items:center;">
            <input type="tel" id="cfg-pin-input-${p.id}" class="pin-masked-input" data-pin-field="true" value="${p.pin || ''}" maxlength="4" inputmode="numeric" pattern="[0-9]*" autocomplete="off" data-lpignore="true" data-1p-ignore="true" data-form-type="other" spellcheck="false" placeholder="****" style="width:90px;text-align:center;font-size:14px;font-weight:900;letter-spacing:3px;padding:4px 28px 4px 4px;background:#181818;border:1px solid ${pinColor};color:#fff;border-radius:6px;">
            <button type="button" onclick="window._togglePasswordVisibility('cfg-pin-input-${p.id}', this)" class="btn-toggle-eye" title="Mostrar / Ocultar PIN">${SVG_EYE}</button>
          </div>
        </div>
      </div>`;
  }).join('')}

    <!-- BOTÓN DE GUARDAR PERFILES Y PINS -->
    <button type="button" class="btn btn-gold" id="btn-cfg-guardar-pins" onclick="window._guardarPinsConfig()" style="font-size:12px;font-weight:900;padding:12px;width:100%;margin-top:10px;margin-bottom:12px;display:flex;align-items:center;justify-content:center;gap:8px;box-shadow:0 4px 15px rgba(212,175,55,0.25);">
      💾 GUARDAR CAMBIOS DE PERFILES Y PINS
    </button>

    <!-- AGREGAR NUEVO PERFIL O BANNER DE UPGRADE -->
    ${maxContratado === 1 && !isMaster ? `
      <div style="margin-top:10px;padding:14px;background:rgba(212,175,55,0.06);border:1px dashed var(--oro);border-radius:10px;text-align:center;">
        <div style="font-size:13px;color:var(--oro);font-weight:900;margin-bottom:6px;">¿DESEAS AGREGAR MÁS ENTRENADORES O CATEGORÍAS?</div>
        <div style="font-size:11px;color:#ccc;margin-bottom:12px;line-height:1.5;">
          Pasa a un <strong>Plan Club o Academia</strong> para desbloquear el <strong>Panel de Director Deportivo (Supervisión Global)</strong> y asignar accesos independientes a cada entrenador.
        </div>
        <button type="button" class="btn btn-gold" onclick="window._mostrarModalTablaPlanes && window._mostrarModalTablaPlanes()" style="font-size:11px;padding:9px 16px;font-weight:900;">
          📊 VER TABLA DE PLANES Y TARIFAS
        </button>
      </div>
    ` : `
      <div style="margin-top:10px;padding:12px;background:#080808;border:1px dashed var(--oro);border-radius:10px;">
        <div style="font-size:12px;color:var(--oro);font-weight:700;margin-bottom:6px;">AGREGAR NUEVO PERFIL DE ENTRENADOR (DT)</div>
        <div style="font-size:10px;color:#666;margin-bottom:8px;">Tu plan actual permite <strong style="color:#aaa;">${maxContratado} perfil(es)</strong>. Tienes <strong style="color:#2ecc71;">${totalPerfiles}</strong> activos.</div>
        ${totalPerfiles < maxContratado ? `
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:4px;">
            <input type="text" id="cfg-nuevo-nombre-perfil" placeholder="Nombre del Entrenador (ej. DT Carlos Pérez)" style="font-size:12px;padding:8px;background:#181818;border:1px solid #333;color:#fff;border-radius:6px;">
            <div style="display:flex;gap:8px;">
              <input type="text" id="cfg-nueva-cat-perfil" placeholder="Equipos/Categorías (opcional, máx 3, ej: Sub-16 A, Sub-16 B)" style="flex:1;font-size:12px;padding:8px;background:#181818;border:1px solid #333;color:#fff;border-radius:6px;">
              <div style="position:relative;display:flex;align-items:center;">
                <input type="tel" id="cfg-nuevo-pin-perfil" class="pin-masked-input" data-pin-field="true" placeholder="PIN (4 dig)" maxlength="4" inputmode="numeric" pattern="[0-9]*" autocomplete="off" data-lpignore="true" data-1p-ignore="true" data-form-type="other" spellcheck="false" style="width:110px;text-align:center;font-size:12px;padding:8px 28px 8px 8px;background:#181818;border:1px solid #333;color:#fff;border-radius:6px;">
                <button type="button" onclick="window._togglePasswordVisibility('cfg-nuevo-pin-perfil', this)" class="btn-toggle-eye" title="Mostrar / Ocultar PIN">${SVG_EYE}</button>
              </div>
            </div>
            <button type="button" class="btn btn-gold" onclick="window._agregarNuevoPerfilDT()" style="font-size:12px;padding:9px;width:100%;font-weight:700;">CREAR Y GUARDAR NUEVO PERFIL DT</button>
          </div>
        ` : `
          <div style="font-size:11px;color:#aaa;margin-bottom:6px;">Límite de perfiles alcanzado para tu plan (${totalPerfiles}/${maxContratado}).</div>
          <button type="button" class="btn btn-green" onclick="window._mostrarModalTablaPlanes && window._mostrarModalTablaPlanes()" style="font-size:11px;padding:6px 12px;width:auto;">AMPLIAR PLAN O PERFILES</button>
        `}
      </div>
    `}
  `;
}

export async function guardarPinsConfig() {
  if (!perfil.profiles) return;

  const btn = document.getElementById('btn-cfg-guardar-pins');
  let hasError = false;

  // Validación previa de PINs
  for (const p of perfil.profiles) {
    const inputPin = document.getElementById(`cfg-pin-input-${p.id}`);
    if (inputPin) {
      const pinVal = inputPin.value.trim();
      inputPin.classList.remove('input-invalid', 'input-valid');
      if (pinVal && (!/^\d{4}$/.test(pinVal))) {
        inputPin.classList.add('input-invalid');
        mostrarNotificacionApp('PIN Inválido', `El PIN para ${p.nombre || 'el perfil'} debe tener exactamente 4 dígitos numéricos (ej. 1234).`, false);
        hasError = true;
        break;
      } else if (pinVal) {
        inputPin.classList.add('input-valid');
      }
    }
  }

  if (hasError) return;

  if (btn) {
    btn.disabled = true;
    btn.classList.add('btn-loading');
    btn.innerHTML = '⏳ Guardando perfiles y PINs...';
  }

  try {
    perfil.profiles.forEach(p => {
      const inputPin = document.getElementById(`cfg-pin-input-${p.id}`);
      const inputNombre = document.getElementById(`cfg-nombre-input-${p.id}`);
      const inputEquipos = document.getElementById(`cfg-equipos-input-${p.id}`);

      if (inputPin !== null) {
        p.pin = inputPin.value.trim();
      }
      if (inputNombre && inputNombre.value) {
        p.nombre = inputNombre.value.trim();
      }
      if (inputEquipos !== null) {
        const eqList = inputEquipos.value ? inputEquipos.value.split(',').map(s => s.trim()).filter(Boolean).slice(0, 3) : [];
        p.equipos = eqList;
        p.categoria = eqList.length > 0 ? eqList[0] : '';
      }
      p.avatar = obtenerAvatarPerfil(p);
    });

    autoSaveLocal();
    await guardarFirebase();
    mostrarNotificacionApp('Perfiles Guardados', '🔑 Nombres, Equipos y PINs actualizados correctamente.');
    renderPerfilesPinsUI();
  } catch (err) {
    console.error('Error guardando pins:', err);
    mostrarNotificacionApp('Error', 'No se pudieron guardar los perfiles: ' + err.message, false);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.classList.remove('btn-loading');
      btn.innerHTML = '💾 GUARDAR CAMBIOS DE PERFILES Y PINS';
    }
  }
}

window._abrirConfig = abrirConfig;
window._guardarPinsConfig = guardarPinsConfig;

window._eliminarPerfilConfig = (profId) => {
  if (!perfil.profiles) return;
  if (profId === 'admin' || profId === 'fisio' || profId === 'gk_coach') {
    return mostrarNotificacionApp('Perfil Protegido', 'Este perfil institucional es predeterminado de la academia y no se puede eliminar.', false);
  }
  const idx = perfil.profiles.findIndex(p => p.id === profId);
  if (idx === -1) return;

  mostrarConfirmacionApp('Eliminar Perfil DT', '¿Estás seguro de eliminar este perfil de entrenador?', async () => {
    perfil.profiles.splice(idx, 1);
    autoSaveLocal();
    await guardarFirebase();
    renderPerfilesPinsUI();
    if (window._refrescarVisibilidadTabs) {
      window._refrescarVisibilidadTabs();
    }
    mostrarToastRapido('Perfil Eliminado', 'El perfil de Entrenador fue eliminado correctamente.', true);
  });
};

window._agregarNuevoPerfilDT = () => {
  const isMaster = isSuperAdmin();
  const maxContratado = isMaster ? 11 : (perfil.maxPerfiles || 1);
  const _perfilesSinFisio = (perfil.profiles || []).filter(p => p.rol !== 'FISIO' && p.id !== 'fisio' && p.rol !== 'GK_COACH' && p.id !== 'gk_coach');
  if (_perfilesSinFisio.length >= maxContratado && false) { /* skip old */ }
  if (_perfilesSinFisio.length >= maxContratado) {
    return mostrarModalUpgradePlan(perfil.profiles.length, maxContratado);
  }

  const inputNombre = document.getElementById('cfg-nuevo-nombre-perfil')?.value.trim();
  const inputPin = document.getElementById('cfg-nuevo-pin-perfil')?.value.trim();
  const inputCatRaw = document.getElementById('cfg-nueva-cat-perfil')?.value.trim();

  let eqList = inputCatRaw
    ? inputCatRaw.split(',').map(s => s.trim()).filter(Boolean).slice(0, 3)
    : [];

  const catPrincipal = eqList.length > 0 ? eqList[0] : '';
  const nombreFinal = inputNombre || (catPrincipal ? `DT ${catPrincipal}` : 'Nuevo Entrenador');

  perfil.profiles.push({
    id: `dt_${Date.now()}`,
    nombre: nombreFinal,
    rol: 'DT',
    categoria: catPrincipal,
    equipos: eqList,
    pin: inputPin || '',
    avatar: perfil.logo || DEFAULT_LOGO
  });

  autoSaveLocal();
  guardarFirebase();
  renderPerfilesPinsUI();
  if (window._refrescarVisibilidadTabs) {
    window._refrescarVisibilidadTabs();
  }
  mostrarToastRapido('Perfil Creado', `Se creó el perfil "${nombreFinal}" correctamente.`, true);
};


export function abrirSoporteWhatsApp() {
  const link = `https://wa.me/584241895407?text=${encodeURIComponent('Hola, quisiera solicitar un kit de uniforme personalizado para mi equipo en 11FUT MANAGER.')}`;
  window.open(link, '_blank');
}

export function getTorneosCategoria(catNombre) {
  if (!categoriasData[catNombre]) {
    categoriasData[catNombre] = { torneos: ['Torneo Oficial'] };
  }
  if (!categoriasData[catNombre].torneos || !Array.isArray(categoriasData[catNombre].torneos) || !categoriasData[catNombre].torneos.length) {
    const single = categoriasData[catNombre].torneo || 'Torneo Oficial';
    categoriasData[catNombre].torneos = [single];
  }
  return categoriasData[catNombre].torneos;
}

export function renderCategoriasConfigUI() {
  const cont = document.getElementById('cfg-lista-categorias');
  if (!cont) return;

  const esAdmin = esAdminOEntrenadorUnico(currentProfile);
  let cats = Array.isArray(perfil.categorias) ? perfil.categorias : [];

  // Los DT solo ven sus equipos asignados en la configuración de torneos
  if (!esAdmin) {
    const misEquipos = (currentProfile && currentProfile.equipos && Array.isArray(currentProfile.equipos) && currentProfile.equipos.length)
      ? currentProfile.equipos
      : (currentProfile && currentProfile.categoria ? [currentProfile.categoria] : []);
    if (misEquipos.length) {
      cats = cats.filter(c => misEquipos.includes(c));
    }
  }

  if (cats.length === 0) {
    cont.innerHTML = `
      <div style="font-size:12px;color:#aaa;padding:12px;text-align:center;background:#0d0d0d;border-radius:8px;border:1px dashed #444;margin-bottom:10px;">
        ⚠️ No tienes categorías asignadas actualmente. Agrega una nueva categoría abajo a tu gusto.
      </div>
    `;
    return;
  }

  cont.innerHTML = cats.map(c => {
    const torneos = getTorneosCategoria(c);
    return `
      <div style="background:#0d0d0d;border:1px solid #222;padding:12px;border-radius:10px;margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:6px;">
          <span style="font-weight:700;color:var(--oro);">${c} ${c === perfil.categoriaActiva ? '⭐ (ACTIVA)' : ''}</span>
          ${esAdmin ? `
            <button onclick="window._eliminarCategoriaConfig('${c}')" style="background:rgba(231,76,60,0.15);border:1px solid rgba(231,76,60,0.4);color:#e74c3c;padding:4px 8px;border-radius:6px;cursor:pointer;font-size:11px;font-weight:700;" title="Eliminar esta categoría de la institución">🗑️ ELIMINAR</button>
          ` : `
            <span style="font-size:10px;color:#888;background:#181818;padding:2px 6px;border-radius:4px;border:1px solid #333;">🔒 Equipo Institucional</span>
          `}
        </div>
        
        <div style="font-size:11px;color:#aaa;margin-bottom:6px;font-weight:600;">🏆 Torneos de esta categoría:</div>
        <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:8px;">
          ${torneos.map((t, idx) => `
            <div style="display:flex;gap:6px;align-items:center;">
              <input type="text" value="${t}" placeholder="Nombre del Torneo" style="margin:0;font-size:12px;padding:6px 10px;" onchange="window._guardarTorneoCategoriaIndex('${c}', ${idx}, this.value)">
              ${torneos.length > 1 ? `<button onclick="window._eliminarTorneoCategoriaIndex('${c}', ${idx})" style="background:none;border:none;color:var(--rojo);cursor:pointer;font-size:14px;" title="Eliminar torneo">🗑️</button>` : ''}
            </div>
          `).join('')}
        </div>

        <button class="btn btn-gray" style="font-size:11px;padding:6px 10px;width:auto;" onclick="window._agregarTorneoACategoria('${c}')">➕ AÑADIR TORNEO</button>
      </div>
    `;
  }).join('');
}

window._guardarTorneoCategoriaIndex = (catNombre, idx, val) => {
  const torneos = getTorneosCategoria(catNombre);
  if (torneos[idx] !== undefined) {
    torneos[idx] = val.trim() || 'Torneo Oficial';
    categoriasData[catNombre].torneo = torneos[0];
    autoSaveLocal();
    guardarFirebase();
  }
};

window._eliminarTorneoCategoriaIndex = (catNombre, idx) => {
  const torneos = getTorneosCategoria(catNombre);
  if (torneos.length <= 1) return;
  torneos.splice(idx, 1);
  categoriasData[catNombre].torneo = torneos[0];
  renderCategoriasConfigUI();
  autoSaveLocal();
  guardarFirebase();
};

export function mostrarPromptModal(titulo, placeholder, onConfirm) {
  const modal = document.getElementById('modal');
  const modalContent = document.getElementById('modal-content');
  if (!modal || !modalContent) return;

  window._modalCallbackPrompt = () => {
    const val = document.getElementById('modal-prompt-input')?.value.trim();
    document.getElementById('modal').style.display = 'none';
    if (val && typeof onConfirm === 'function') onConfirm(val);
  };

  modalContent.innerHTML = `
    <div class="modal-title" style="display:flex;align-items:center;justify-content:center;gap:8px;">
      <span>${titulo.toUpperCase()}</span>
    </div>
    <div class="card" style="text-align:center;padding:20px 14px;">
      <input type="text" id="modal-prompt-input" placeholder="${placeholder}" style="margin-bottom:16px;">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <button class="btn btn-gold" onclick="window._modalCallbackPrompt()">ACEPTAR</button>
        <button class="btn btn-gray" onclick="document.getElementById('modal').style.display='none'">CANCELAR</button>
      </div>
    </div>
  `;

  modal.style.display = 'flex';
  setTimeout(() => {
    const inputEl = document.getElementById('modal-prompt-input');
    if (inputEl) {
      inputEl.focus();
      inputEl.onkeydown = (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          window._modalCallbackPrompt();
        }
      };
    }
  }, 100);
}

window._agregarTorneoACategoria = (catNombre) => {
  mostrarPromptModal('Añadir Torneo', `Nombre del torneo para ${catNombre}`, (nuevoNombre) => {
    const torneos = getTorneosCategoria(catNombre);
    torneos.push(nuevoNombre.trim());
    categoriasData[catNombre].torneo = torneos[0];
    renderCategoriasConfigUI();
    autoSaveLocal();
    guardarFirebase();
  });
};

export function mostrarModalUpgradePlan(actual, max) {
  const modal = document.getElementById('modal');
  const modalContent = document.getElementById('modal-content');
  if (!modal || !modalContent) return;

  const waLink = `https://wa.me/584241895407?text=${encodeURIComponent(`Hola, quisiera solicitar la ampliación de mi plan en 11FUT MANAGER. Actualmente tengo ${max} perfil(es) contratado(s).`)}`;

  modalContent.innerHTML = `
    <div class="modal-title">⚠️ LÍMITE DE MEMBRESÍA ALCANZADO</div>
    <div class="card" style="text-align:center;padding:20px 14px;">
      <div style="font-size:14px;color:#eee;margin-bottom:12px;line-height:1.4;">
        Has alcanzado el límite de <b>${max} perfil(es) de DT contratado(s)</b> en tu plan actual (${actual}/${max} perfiles ocupados).
      </div>
      <div style="font-size:12px;color:#aaa;margin-bottom:16px;line-height:1.4;">
        Para habilitar un nuevo entrenador o categoría en tu institución, solicita la ampliación de tu membresía a 2 o más perfiles (máx. 8).
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        <button class="btn btn-green" onclick="window.open('${waLink}', '_blank'); document.getElementById('modal').style.display='none';">💬 AMPLIAR PLAN VÍA WHATSAPP</button>
        <button class="btn btn-gray" onclick="document.getElementById('modal').style.display='none'">ENTENDIDO</button>
      </div>
    </div>
  `;

  modal.style.display = 'flex';
}

window.mostrarModalUpgradePlan = mostrarModalUpgradePlan;

export async function agregarNuevaCategoriaConfig() {
  const esDT = currentProfile && currentProfile.rol === 'DT';

  if (esDT) {
    if (!currentProfile.equipos) currentProfile.equipos = currentProfile.categoria ? [currentProfile.categoria] : [];
    if (currentProfile.equipos.length >= 3) {
      return mostrarNotificacionApp('Límite Alcanzado', '⚠️ Cada perfil de Entrenador (DT) puede gestionar hasta 3 equipos individuales.', false);
    }
  }

  const inputCat = document.getElementById('cfg-nueva-cat-input');
  const inputTor = document.getElementById('cfg-nuevo-torneo-input');
  if (!inputCat) return;

  const catVal = inputCat.value.trim();
  const torVal = inputTor ? inputTor.value.trim() : 'Torneo Oficial';
  if (!catVal) return mostrarNotificacionApp('Datos incompletos', 'Ingresa el nombre del equipo o categoría', false);

  if (!perfil.categorias) perfil.categorias = [];
  if (!perfil.categorias.includes(catVal)) {
    perfil.categorias.push(catVal);
  }

  // Asociar la nueva categoría exclusivamente al perfil activo si es DT
  if (esDT) {
    if (!currentProfile.equipos) currentProfile.equipos = [];
    if (!currentProfile.equipos.includes(catVal)) {
      currentProfile.equipos.push(catVal);
    }
    const targetProf = (perfil.profiles || []).find(p => p.id === currentProfile.id);
    if (targetProf) {
      targetProf.equipos = [...currentProfile.equipos];
    }
  }

  if (!categoriasData[catVal]) {
    categoriasData[catVal] = {
      plantel: JSON.parse(JSON.stringify(DEFAULT_PLANTEL)),
      stats: {},
      historial: [],
      juegosProgramados: [],
      torneos: [torVal || 'Torneo Oficial'],
      torneo: torVal || 'Torneo Oficial'
    };
  } else {
    categoriasData[catVal].torneos = [torVal || 'Torneo Oficial'];
    categoriasData[catVal].torneo = torVal || 'Torneo Oficial';
  }

  setCategoriaActiva(catVal);

  inputCat.value = '';
  if (inputTor) inputTor.value = '';

  renderCategoriasConfigUI();
  if (typeof window._renderSelectorCategoria === 'function') {
    window._renderSelectorCategoria();
  }
  autoSaveLocal();
  await guardarFirebase();
  mostrarNotificacionApp('Equipo Creado', `Equipo "${catVal}" creado con éxito para este perfil.`);
}

export function eliminarCategoriaConfig(catNombre) {
  const esAdmin = esAdminOEntrenadorUnico(currentProfile);
  if (!esAdmin) {
    return mostrarNotificacionApp('Acceso Restringido', '🔒 Se requieren permisos de Director Deportivo o Entrenador de la cuenta para eliminar categorías.', false);
  }

  mostrarConfirmacionApp('Eliminar Categoría', `¿Estás seguro de eliminar la categoría ${catNombre}?`, async () => {
    perfil.categorias = (perfil.categorias || []).filter(c => c !== catNombre);
    if (categoriasData[catNombre]) {
      delete categoriasData[catNombre];
    }
    if (perfil.categoriaActiva === catNombre) {
      setCategoriaActiva(perfil.categorias.length > 0 ? perfil.categorias[0] : '');
    }

    renderCategoriasConfigUI();
    if (typeof window._renderSelectorCategoria === 'function') {
      window._renderSelectorCategoria();
    }
    autoSaveLocal();
    await guardarFirebase();
    mostrarToastRapido('Categoría Eliminada', `La categoría "${catNombre}" fue eliminada correctamente.`, true);
  });
}

window._eliminarCategoriaConfig = (c) => eliminarCategoriaConfig(c);

export function cerrarConfig() {
  const modal = document.getElementById('config-modal');
  if (modal) modal.style.display = 'none';
  if (_autoSaveTimer) {
    _dispararAutoGuardado(true);
  }
}

export function copiarEnlacePublico() {
  const pubId = getPublicId();
  const cat = perfil.categoriaActiva || '';
  const url = `${window.location.origin}${window.location.pathname}?public=${pubId}&cat=${encodeURIComponent(cat)}`;

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(() => {
      mostrarNotificacionApp('Enlace Copiado', `📋 Enlace de tu perfil público copiado al portapapeles:\n${url}`);
    }).catch(() => {
      prompt('Copia este enlace de tu perfil público:', url);
    });
  } else {
    prompt('Copia este enlace de tu perfil público:', url);
  }
}

window._copiarEnlacePublico = () => copiarEnlacePublico();

export async function guardarNombres() {
  const cfgClubInput = document.getElementById('cfg-club');
  const club = cfgClubInput ? cfgClubInput.value.trim() : '';

  if (club) {
    perfil.club = club;
    perfil.eqA = club;
  }

  aplicarPerfil();
  autoSaveLocal();
  await guardarFirebase();
  cerrarConfig();
  mostrarNotificacionApp('Guardado', 'Nombre del Club actualizado correctamente.');
}

let kitSeleccionadoA = '';

export function renderCustomKitsPreviews() {
  const custom = perfil.customKits || {};
  const tipos = ['local', 'visita', 'portero_local', 'portero_visita', 'sup_local'];

  tipos.forEach(t => {
    const prev = document.getElementById(`prev-kit-${t}`);
    if (prev) {
      if (custom[t]) {
        prev.innerHTML = `<img src="${custom[t]}" style="height:40px;object-fit:contain;">`;
      } else {
        const icon = t.includes('portero') ? '🧤' : (t.includes('sup') ? '🎽' : '👕');
        prev.innerHTML = `<span style="font-size:24px;">${icon}</span>`;
      }
    }
  });
}

window._subirCustomKit = async (fileInput, tipo) => {
  const esAdmin = esAdminOEntrenadorUnico(currentProfile);
  if (!esAdmin) {
    return mostrarNotificacionApp('Acceso Restringido', '🔒 La configuración de uniformes está reservada para el Director Deportivo o Entrenador de la cuenta.', false);
  }

  if (!fileInput || !fileInput.files.length) return;
  const file = fileInput.files[0];

  mostrarToastRapido('Uniforme', 'Optimizando camiseta...', true);

  try {
    const optimizedUrl = await subirKitCloudinary(file, tipo, perfil.club);
    if (!perfil.customKits) perfil.customKits = {};
    perfil.customKits[tipo] = optimizedUrl;

    autoSaveLocal();
    guardarFirebase().catch(() => { });
    renderCustomKitsPreviews();
    if (typeof actualizarTactica === 'function') actualizarTactica('A');
    mostrarToastRapido('Uniforme Actualizado', `Kit ${tipo.replace('_', ' ').toUpperCase()} aplicado a la cancha.`, true);
  } catch (err) {
    console.error('Error subiendo kit personalizado:', err);
    mostrarToastRapido('Aviso', 'No se pudo procesar la imagen del uniforme.', false);
  }
};

window._limpiarCustomKits = async () => {
  const esAdmin = esAdminOEntrenadorUnico(currentProfile);
  if (!esAdmin) {
    return mostrarNotificacionApp('Acceso Restringido', '🔒 La configuración de uniformes está reservada para el Director Deportivo o Entrenador de la cuenta.', false);
  }

  delete perfil.customKits;
  autoSaveLocal();
  await guardarFirebase();
  renderCustomKitsPreviews();
  if (typeof actualizarTactica === 'function') actualizarTactica('A');
  mostrarToastRapido('Kits Restaurados', 'Se restauraron los kits oficiales prediseñados.', true);
};

let _kitPiezaEditando = 'titular'; // 'titular' | 'portero' | 'visita'

function _asegurarKitDesign() {
  if (!perfil.kitDesign || typeof perfil.kitDesign !== 'object') {
    perfil.kitDesign = { ...DEFAULT_KIT_DESIGN };
  }
  return perfil.kitDesign;
}

export function renderKitDesignerUI(eq = 'A') {
  const targets = [
    document.getElementById(`cfg-kit-designer-${eq}`),
    document.getElementById('wiz-kit-designer')
  ].filter(Boolean);
  if (targets.length === 0) return;

  const kd = _asegurarKitDesign();
  const isActivo = Boolean(kd.activo);
  const tieneCustomPNG = Boolean(perfil.customKits && Object.keys(perfil.customKits).length > 0);

  const svgTitular = generarCamisetaSVG({ diseno: kd.diseno || 'liso', color1: kd.color1 || '#dc2626', color2: kd.color2 || '#ffffff' });
  const svgPortero = generarCamisetaSVG({ diseno: kd.porDiseno || 'liso', color1: kd.porColor1 || '#15803d', color2: kd.porColor2 || '#ffffff' });
  const svgVisita = generarCamisetaSVG({ diseno: kd.visitaDiseno || 'liso', color1: kd.visitaColor1 || '#facc15', color2: kd.visitaColor2 || '#111827' });
  const svgSupCampo = generarCamisetaSVG({ diseno: kd.diseno || 'liso', color1: kd.color1 || '#dc2626', color2: kd.color2 || '#ffffff', conChaleco: true, colorChaleco: kd.chalecoColor || 'auto' });
  const svgSupPortero = generarCamisetaSVG({ diseno: kd.porDiseno || 'liso', color1: kd.porColor1 || '#15803d', color2: kd.porColor2 || '#ffffff', conChaleco: true, colorChaleco: kd.chalecoColor || 'auto' });
  const chalecoSel = kd.chalecoColor || 'auto';

  let disenoActual = kd.diseno || 'liso';
  let c1Actual = kd.color1 || '#dc2626';
  let c2Actual = kd.color2 || '#ffffff';
  if (_kitPiezaEditando === 'portero') {
    disenoActual = kd.porDiseno || 'liso';
    c1Actual = kd.porColor1 || '#15803d';
    c2Actual = kd.porColor2 || '#ffffff';
  } else if (_kitPiezaEditando === 'visita') {
    disenoActual = kd.visitaDiseno || 'liso';
    c1Actual = kd.visitaColor1 || '#facc15';
    c2Actual = kd.visitaColor2 || '#111827';
  }

  const swatchesC1 = KIT_COLOR_PALETTE.map(hex => {
    const sel = c1Actual.toLowerCase() === hex.toLowerCase();
    return `<button type="button" onclick="window._cambiarColorKitDesign('c1', '${hex}')" title="${hex}" style="width:24px;height:24px;border-radius:50%;background:${hex};border:${sel ? '2.5px solid var(--oro)' : '1.5px solid #444'};cursor:pointer;box-shadow:${sel ? '0 0 8px rgba(212,175,55,0.75)' : 'none'};transform:${sel ? 'scale(1.12)' : 'scale(1)'};transition:transform 0.15s ease;padding:0;"></button>`;
  }).join('');

  const swatchesC2 = KIT_COLOR_PALETTE.map(hex => {
    const sel = c2Actual.toLowerCase() === hex.toLowerCase();
    return `<button type="button" onclick="window._cambiarColorKitDesign('c2', '${hex}')" title="${hex}" style="width:24px;height:24px;border-radius:50%;background:${hex};border:${sel ? '2.5px solid var(--oro)' : '1.5px solid #444'};cursor:pointer;box-shadow:${sel ? '0 0 8px rgba(212,175,55,0.75)' : 'none'};transform:${sel ? 'scale(1.12)' : 'scale(1)'};transition:transform 0.15s ease;padding:0;"></button>`;
  }).join('');

  const designerHTML = `
    <div style="background:linear-gradient(145deg, #0b131e 0%, #090c12 100%);border:1.5px solid ${isActivo ? 'var(--oro)' : '#263042'};border-radius:12px;padding:12px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
        <div style="font-size:12.5px;font-weight:900;color:var(--oro);letter-spacing:0.4px;">🎨 DISEÑADOR DE UNIFORME (DISEÑOS Y COLORES)</div>
        <span style="font-size:10px;font-weight:800;padding:2px 8px;border-radius:10px;background:${isActivo ? 'rgba(46,204,113,0.16)' : 'rgba(255,255,255,0.06)'};color:${isActivo ? '#2ecc71' : '#94a3b8'};border:1px solid ${isActivo ? 'rgba(46,204,113,0.4)' : '#333'};">
          ${isActivo ? '✅ EN USO EN CANCHA' : 'Toca un diseño o color para activar'}
        </span>
      </div>

      ${tieneCustomPNG ? `<div style="font-size:10.5px;color:#facc15;background:rgba(250,204,21,0.08);border:1px solid rgba(250,204,21,0.28);border-radius:6px;padding:6px 8px;margin-bottom:10px;">⚠️ Tienes imágenes PNG propias cargadas abajo (tienen prioridad). Pulsa <b>"🧹 USAR KITS PREDETERMINADOS"</b> abajo si deseas ver este uniforme diseñado en la cancha.</div>` : ''}

      <!-- ESCENARIO DE VISTA PREVIA EN VIVO (CAMPO + BANQUILLO CON CHALECO) -->
      <div style="background:radial-gradient(ellipse at 50% 60%, rgba(16,185,129,0.16) 0%, rgba(6,10,16,0.95) 80%);border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:10px 6px;margin-bottom:12px;text-align:center;">
        <div style="display:grid;grid-template-columns:repeat(3, 1fr);gap:8px;margin-bottom:8px;">
          <div onclick="window._cambiarPiezaKitDesign('titular')" style="cursor:pointer;padding:4px;border-radius:8px;border:1px solid ${_kitPiezaEditando === 'titular' ? 'var(--oro)' : 'transparent'};background:${_kitPiezaEditando === 'titular' ? 'rgba(212,175,55,0.08)' : 'transparent'};">
            <img src="${svgTitular}" alt="Titular" style="height:54px;object-fit:contain;filter:drop-shadow(0 4px 8px rgba(0,0,0,0.75));">
            <div style="font-size:9.5px;font-weight:800;color:${_kitPiezaEditando === 'titular' ? 'var(--oro)' : '#cbd5e1'};margin-top:2px;">👕 TITULAR</div>
          </div>
          <div onclick="window._cambiarPiezaKitDesign('portero')" style="cursor:pointer;padding:4px;border-radius:8px;border:1px solid ${_kitPiezaEditando === 'portero' ? 'var(--oro)' : 'transparent'};background:${_kitPiezaEditando === 'portero' ? 'rgba(212,175,55,0.08)' : 'transparent'};">
            <img src="${svgPortero}" alt="Portero" style="height:54px;object-fit:contain;filter:drop-shadow(0 4px 8px rgba(0,0,0,0.75));">
            <div style="font-size:9.5px;font-weight:800;color:${_kitPiezaEditando === 'portero' ? 'var(--oro)' : '#cbd5e1'};margin-top:2px;">🧤 PORTERO</div>
          </div>
          <div onclick="window._cambiarPiezaKitDesign('visita')" style="cursor:pointer;padding:4px;border-radius:8px;border:1px solid ${_kitPiezaEditando === 'visita' ? 'var(--oro)' : 'transparent'};background:${_kitPiezaEditando === 'visita' ? 'rgba(212,175,55,0.08)' : 'transparent'};">
            <img src="${svgVisita}" alt="Visitante" style="height:54px;object-fit:contain;filter:drop-shadow(0 4px 8px rgba(0,0,0,0.75));">
            <div style="font-size:9.5px;font-weight:800;color:${_kitPiezaEditando === 'visita' ? 'var(--oro)' : '#cbd5e1'};margin-top:2px;">👕 VISITA</div>
          </div>
        </div>

        <!-- FILA DE BANQUILLO EN VIVO: JUGADOR + CHALECO Y PORTERO + CHALECO -->
        <div style="border-top:1px dashed rgba(255,255,255,0.12);padding-top:8px;display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div style="display:flex;align-items:center;justify-content:center;gap:8px;background:rgba(255,255,255,0.03);border-radius:8px;padding:5px 6px;">
            <img src="${svgSupCampo}" alt="Suplente Campo" style="height:44px;object-fit:contain;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.75));">
            <div style="text-align:left;">
              <div style="font-size:9.5px;font-weight:900;color:#bef264;">🎽 BANCA JUGADOR</div>
              <div style="font-size:8.5px;color:#94a3b8;">Uniforme + Chaleco</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;justify-content:center;gap:8px;background:rgba(255,255,255,0.03);border-radius:8px;padding:5px 6px;">
            <img src="${svgSupPortero}" alt="Portero Suplente" style="height:44px;object-fit:contain;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.75));">
            <div style="text-align:left;">
              <div style="font-size:9.5px;font-weight:900;color:#34d399;">🧤 BANCA PORTERO</div>
              <div style="font-size:8.5px;color:#94a3b8;">Portero + Chaleco</div>
            </div>
          </div>
        </div>
      </div>

      <!-- PRESETS RÁPIDOS DE 1 TOQUE -->
      <div style="margin-bottom:12px;">
        <div style="font-size:10.5px;color:#94a3b8;font-weight:800;margin-bottom:6px;">⚡ COMBINACIONES CLÁSICAS RÁPIDAS (1 TOQUE):</div>
        <div style="display:grid;grid-template-columns:repeat(5, 1fr);gap:6px;">
          ${KIT_QUICK_PRESETS.map(pr => {
    const imgPr = generarCamisetaSVG({ diseno: pr.diseno, color1: pr.color1, color2: pr.color2 });
    const esPresetActivo = isActivo && kd.diseno === pr.diseno && (kd.color1 || '').toLowerCase() === pr.color1.toLowerCase() && (kd.color2 || '').toLowerCase() === pr.color2.toLowerCase();
    return `
              <button type="button" onclick="window._aplicarPresetKitDesign('${pr.id}')" style="background:#111622;border:1.5px solid ${esPresetActivo ? 'var(--oro)' : '#232c3d'};border-radius:8px;padding:5px 3px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;transition:transform 0.12s ease;">
                <img src="${imgPr}" alt="${pr.nombre}" style="height:32px;object-fit:contain;">
                <span style="font-size:8.8px;color:${esPresetActivo ? 'var(--oro)' : '#cbd5e1'};font-weight:700;line-height:1.1;text-align:center;">${pr.nombre}</span>
              </button>
            `;
  }).join('')}
        </div>
      </div>

      <!-- SELECTOR DE PIEZA A EDITAR -->
      <div style="display:grid;grid-template-columns:repeat(3, 1fr);gap:6px;margin-bottom:10px;">
        <button type="button" class="filter-chip ${_kitPiezaEditando === 'titular' ? 'active' : ''}" onclick="window._cambiarPiezaKitDesign('titular')" style="justify-content:center;text-align:center;">👕 Editar Titular</button>
        <button type="button" class="filter-chip ${_kitPiezaEditando === 'portero' ? 'active' : ''}" onclick="window._cambiarPiezaKitDesign('portero')" style="justify-content:center;text-align:center;">🧤 Editar Portero</button>
        <button type="button" class="filter-chip ${_kitPiezaEditando === 'visita' ? 'active' : ''}" onclick="window._cambiarPiezaKitDesign('visita')" style="justify-content:center;text-align:center;">👕 Editar Visita</button>
      </div>

      <!-- SELECTOR DE LOS 6 DISEÑOS CON LOS COLORES ACTUALES -->
      <div style="margin-bottom:12px;">
        <div style="font-size:10.5px;color:#94a3b8;font-weight:800;margin-bottom:6px;">📐 DISEÑO DE LA CAMISETA (${_kitPiezaEditando.toUpperCase()}):</div>
        <div style="display:grid;grid-template-columns:repeat(3, 1fr);gap:6px;">
          ${KIT_DESIGNS.map(d => {
    const sel = disenoActual === d.id;
    const prevSvg = generarCamisetaSVG({ diseno: d.id, color1: c1Actual, color2: c2Actual });
    return `
              <button type="button" onclick="window._cambiarPatronKitDesign('${d.id}')" style="background:${sel ? 'rgba(212,175,55,0.14)' : '#121722'};border:1.5px solid ${sel ? 'var(--oro)' : '#252f42'};border-radius:8px;padding:6px 4px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:3px;">
                <img src="${prevSvg}" alt="${d.nombre}" style="height:36px;object-fit:contain;">
                <span style="font-size:9.5px;font-weight:800;color:${sel ? 'var(--oro)' : '#e2e8f0'};">${d.nombre}</span>
              </button>
            `;
  }).join('')}
        </div>
      </div>

      <!-- SELECTORES DE COLOR PRINCIPAL Y SECUNDARIO -->
      <div style="background:#0d1119;border:1px solid #1f2838;border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:10px;">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <span style="font-size:10.5px;color:var(--oro);font-weight:800;">🎨 COLOR PRINCIPAL:</span>
            <label style="display:inline-flex;align-items:center;gap:5px;font-size:10px;color:#cbd5e1;cursor:pointer;background:#171e2c;padding:2px 8px;border-radius:6px;border:1px solid #2d3a52;">
              <span>Libre:</span>
              <input type="color" value="${c1Actual}" oninput="window._cambiarColorKitDesign('c1', this.value)" style="width:20px;height:20px;border:none;padding:0;background:none;cursor:pointer;">
            </label>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">${swatchesC1}</div>
        </div>

        <div style="border-top:1px solid #1b2230;padding-top:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <span style="font-size:10.5px;color:var(--oro);font-weight:800;">🎨 COLOR SECUNDARIO / DETALLES:</span>
            <div style="display:flex;align-items:center;gap:6px;">
              <button type="button" onclick="window._invertirColoresKitDesign()" style="background:#171e2c;border:1px solid #2d3a52;color:var(--oro);font-size:10px;font-weight:800;padding:3px 8px;border-radius:6px;cursor:pointer;" title="Intercambiar color principal y secundario">⇄ Invertir</button>
              <label style="display:inline-flex;align-items:center;gap:5px;font-size:10px;color:#cbd5e1;cursor:pointer;background:#171e2c;padding:2px 8px;border-radius:6px;border:1px solid #2d3a52;">
                <span>Libre:</span>
                <input type="color" value="${c2Actual}" oninput="window._cambiarColorKitDesign('c2', this.value)" style="width:20px;height:20px;border:none;padding:0;background:none;cursor:pointer;">
              </label>
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">${swatchesC2}</div>
        </div>

        <div style="border-top:1px solid #1b2230;padding-top:8px;">
          <div style="font-size:10.5px;color:#bef264;font-weight:800;margin-bottom:6px;">🎽 COLOR DEL CHALECO DE SUPLENTES EN BANQUILLO:</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
            ${CHALECO_COLOR_PALETTE.map(ch => {
              const isChSel = (chalecoSel || 'auto').toLowerCase() === ch.hex.toLowerCase();
              if (ch.hex === 'auto') {
                return `<button type="button" onclick="window._cambiarColorChalecoKit('auto')" style="background:${isChSel ? 'rgba(190,242,100,0.18)' : '#171e2c'};border:1.5px solid ${isChSel ? '#bef264' : '#2d3a52'};color:${isChSel ? '#bef264' : '#cbd5e1'};border-radius:12px;padding:3px 9px;font-size:9.5px;font-weight:800;cursor:pointer;">✨ Auto</button>`;
              }
              return `<button type="button" onclick="window._cambiarColorChalecoKit('${ch.hex}')" title="${ch.nombre}" style="width:23px;height:23px;border-radius:50%;background:${ch.hex};border:${isChSel ? '2.5px solid #ffffff' : '1.5px solid #333'};cursor:pointer;box-shadow:${isChSel ? '0 0 8px ' + ch.hex : 'none'};transform:${isChSel ? 'scale(1.12)' : 'scale(1)'};padding:0;"></button>`;
            }).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
  targets.forEach(t => { t.innerHTML = designerHTML; });
}

function _guardarYRefrescarKitDesign() {
  const kd = _asegurarKitDesign();
  kd.activo = true;
  wizardTempKit = '__designer__';
  if (typeof actualizarTactica === 'function') actualizarTactica('A');
  renderKitDesignerUI('A');
  renderKitGallery('A');
  renderWizardKitsUI();
  autoSaveLocal();
  guardarFirebase().catch(() => { });
}

window._cambiarPiezaKitDesign = (pieza) => {
  _kitPiezaEditando = pieza || 'titular';
  renderKitDesignerUI('A');
};

window._aplicarPresetKitDesign = (presetId) => {
  const pr = KIT_QUICK_PRESETS.find(p => p.id === presetId);
  if (!pr) return;
  perfil.kitDesign = {
    activo: true,
    diseno: pr.diseno,
    color1: pr.color1,
    color2: pr.color2,
    porDiseno: 'liso',
    porColor1: pr.porColor1,
    porColor2: pr.porColor2,
    visitaDiseno: 'liso',
    visitaColor1: pr.visitaColor1,
    visitaColor2: pr.visitaColor2,
    chalecoColor: (perfil.kitDesign && perfil.kitDesign.chalecoColor) || 'auto'
  };
  _guardarYRefrescarKitDesign();
  mostrarToastRapido('Uniforme Aplicado', `👕 Combinación "${pr.nombre}" aplicada a la cancha.`);
};

window._cambiarPatronKitDesign = (disenoId) => {
  const kd = _asegurarKitDesign();
  if (_kitPiezaEditando === 'portero') kd.porDiseno = disenoId;
  else if (_kitPiezaEditando === 'visita') kd.visitaDiseno = disenoId;
  else kd.diseno = disenoId;
  _guardarYRefrescarKitDesign();
};

window._cambiarColorKitDesign = (cual, hex) => {
  const kd = _asegurarKitDesign();
  if (_kitPiezaEditando === 'portero') {
    if (cual === 'c1') kd.porColor1 = hex;
    else kd.porColor2 = hex;
  } else if (_kitPiezaEditando === 'visita') {
    if (cual === 'c1') kd.visitaColor1 = hex;
    else kd.visitaColor2 = hex;
  } else {
    if (cual === 'c1') kd.color1 = hex;
    else kd.color2 = hex;
  }
  _guardarYRefrescarKitDesign();
};

window._cambiarColorChalecoKit = (hexVal) => {
  const kd = _asegurarKitDesign();
  kd.chalecoColor = hexVal || 'auto';
  _guardarYRefrescarKitDesign();
};

window._invertirColoresKitDesign = () => {
  const kd = _asegurarKitDesign();
  if (_kitPiezaEditando === 'portero') {
    const tmp = kd.porColor1;
    kd.porColor1 = kd.porColor2;
    kd.porColor2 = tmp;
  } else if (_kitPiezaEditando === 'visita') {
    const tmp = kd.visitaColor1;
    kd.visitaColor1 = kd.visitaColor2;
    kd.visitaColor2 = tmp;
  } else {
    const tmp = kd.color1;
    kd.color1 = kd.color2;
    kd.color2 = tmp;
  }
  _guardarYRefrescarKitDesign();
};

export function renderKitGallery(eq) {
  const containerKits = document.getElementById('cfg-sec-kits');
  const esAdmin = esAdminOEntrenadorUnico(currentProfile);

  if (!esAdmin && containerKits) {
    containerKits.innerHTML = `
      <div style="font-size:12px;color:#aaa;padding:16px;text-align:center;background:#0d0d0d;border-radius:10px;border:1px dashed #444;margin:8px;">
        🔒 La configuración de uniformes y kits oficiales está reservada para el <strong>Director Deportivo o Entrenador</strong> de la cuenta.
      </div>
    `;
    return;
  }

  renderKitDesignerUI(eq);
  renderCustomKitsPreviews();

  const gallery = document.getElementById(`cfg-kit-gallery-${eq}`);
  if (!gallery) return;

  const usaDesigner = Boolean(perfil.kitDesign && perfil.kitDesign.activo);
  const kitActual = perfil.kitA || 'predeterminado';
  kitSeleccionadoA = kitActual;

  gallery.innerHTML = KITS.map(k => {
    const sel = !usaDesigner && k.id === kitActual;
    return `
      <div style="border:2px solid ${sel ? 'var(--oro)' : '#333'};border-radius:8px;padding:6px;background:#0d0d0d;cursor:pointer;text-align:center;" onclick="window._seleccionarKit('${eq}', '${k.id}')">
        <img src="${k.local}" style="height:40px;object-fit:contain;">
        <div style="font-size:10px;color:${sel ? 'var(--oro)' : '#aaa'};font-weight:${sel ? '800' : '400'};margin-top:2px;">${k.nombre}${sel ? ' ✓' : ''}</div>
      </div>
    `;
  }).join('');
}

window._seleccionarKit = (eq, kitId) => {
  kitSeleccionadoA = kitId;
  perfil.kitA = kitId;
  if (perfil.kitDesign) {
    perfil.kitDesign.activo = false;
  }
  renderKitGallery(eq);
  if (typeof actualizarTactica === 'function') actualizarTactica('A');
  autoSaveLocal();
  guardarFirebase().catch(() => { });
  mostrarToastRapido('Kit Seleccionado', '🎽 Kit clásico de galería aplicado.');
};

export async function guardarKits() {
  if (kitSeleccionadoA) perfil.kitA = kitSeleccionadoA;

  actualizarTactica('A');
  autoSaveLocal();
  await guardarFirebase();
  cerrarConfig();
  mostrarNotificacionApp('Kits Guardados', 'Kit de uniforme actualizado con éxito.');
}

export async function guardarLogo(cerrarAlGuardar = true) {
  const esAdmin = esAdminOEntrenadorUnico(currentProfile);
  if (!esAdmin) {
    return mostrarNotificacionApp('Acceso Restringido', '🔒 Se requieren permisos de Director Deportivo o Entrenador para modificar el logo del club.', false);
  }
  const fileInput = document.getElementById('up-cfg-logo');
  if (!fileInput || !fileInput.files.length) {
    perfil.logo = perfil.logo || DEFAULT_LOGO;
    sincronizarAvataresConLogoClub();
    aplicarPerfil();
    renderPerfilesPinsUI();
    return mostrarNotificacionApp('Logo Predeterminado', 'Se mantiene el logo oficial del club.');
  }

  const file = fileInput.files[0];
  const overlay = document.getElementById('upload-overlay');
  if (overlay) overlay.style.display = 'flex';

  try {
    const url = await subirImagenCloudinary(file, 'club_logo_' + Date.now());
    perfil.logo = url || DEFAULT_LOGO;
    sincronizarAvataresConLogoClub();

    const imgPrev = document.getElementById('img-prev-cfg-logo');
    const divPrev = document.getElementById('prev-cfg-logo');
    const icoLogo = document.getElementById('ico-cfg-logo');
    if (imgPrev) imgPrev.src = perfil.logo;
    if (divPrev) divPrev.style.display = 'block';
    if (icoLogo) icoLogo.style.display = 'none';

    aplicarPerfil();
    renderPerfilesPinsUI();
    autoSaveLocal();
    await guardarFirebase();
    if (cerrarAlGuardar) cerrarConfig();
    mostrarNotificacionApp('Logo Actualizado', '🏅 El logo del club y los perfiles predeterminados se actualizaron con éxito.');
  } catch (e) {
    perfil.logo = perfil.logo || DEFAULT_LOGO;
    sincronizarAvataresConLogoClub();
    aplicarPerfil();
    mostrarNotificacionApp('Error al Subir', 'Ocurrió un inconveniente con la imagen. Se mantendrá el logo actual.', false);
  } finally {
    if (overlay) overlay.style.display = 'none';
  }
}

export async function guardarFondo() {
  const fileInput = document.getElementById('up-cfg-bg');
  if (!fileInput || !fileInput.files.length) {
    return mostrarNotificacionApp('Fondo Actual', 'Se mantiene el fondo seleccionado actualmente.');
  }

  const file = fileInput.files[0];
  const overlay = document.getElementById('upload-overlay');
  if (overlay) overlay.style.display = 'flex';

  try {
    const url = await subirImagenCloudinary(file);
    if (url) perfil.bg = url;
    aplicarPerfil();
    autoSaveLocal();
    await guardarFirebase();
    cerrarConfig();
    mostrarNotificacionApp('Fondo Actualizado', 'El fondo de la aplicación fue actualizado.');
  } catch (e) {
    mostrarNotificacionApp('Error al Subir', 'No se pudo subir la imagen de fondo. Se conserva el fondo actual.', false);
  } finally {
    if (overlay) overlay.style.display = 'none';
  }
}

export async function cambiarPin() {
  const esAdmin = esAdminOEntrenadorUnico(currentProfile);
  if (!esAdmin) {
    return mostrarNotificacionApp('Acceso Restringido', '🔒 Se requiere permisos de Director Deportivo o Entrenador para modificar la contraseña.', false);
  }

  const nuevo = document.getElementById('cfg-pin-nuevo')?.value.trim();
  const conf = document.getElementById('cfg-pin-conf')?.value.trim();

  if (!nuevo || nuevo.length < 6) return mostrarNotificacionApp('Contraseña Inválida', 'La contraseña debe tener al menos 6 caracteres', false);
  if (nuevo !== conf) return mostrarNotificacionApp('No Coincide', 'Las contraseñas ingresadas no coinciden', false);

  const hashed = await hashPin(nuevo + perfil.email);
  setPinHash(hashed);
  if (auth && auth.currentUser && auth.currentUser.uid) {
    await updateBiometricSecretIfLinked(auth.currentUser.uid, auth.currentUser.email || perfil.email, nuevo);
  }
  autoSaveLocal();
  await guardarFirebase();

  if (document.getElementById('cfg-pin-nuevo')) document.getElementById('cfg-pin-nuevo').value = '';
  if (document.getElementById('cfg-pin-conf')) document.getElementById('cfg-pin-conf').value = '';
  cerrarConfig();
  mostrarNotificacionApp('Contraseña Actualizada', '🔐 Contraseña actualizada exitosamente');
}

export function resetearStats() {
  mostrarConfirmacionApp('Reiniciar Estadísticas', '¿Estás seguro de reiniciar todas las estadísticas de la categoría?', async () => {
    updateStats({});
    renderStats();
    autoSaveLocal();
    await guardarFirebase();
    mostrarNotificacionApp('Stats Reiniciadas', 'Estadísticas restablecidas a cero.');
  });
}

export function borrarHistorial() {
  mostrarConfirmacionApp('Borrar Historial', '¿Estás seguro de borrar el historial de partidos?', async () => {
    updateHistorial([]);
    renderHistorial();
    autoSaveLocal();
    await guardarFirebase();
    mostrarNotificacionApp('Historial Borrado', 'El historial de partidos fue vaciado.');
  });
}

export function cerrarSesion() {
  mostrarConfirmacionApp('Cerrar Sesión', '¿Deseas cerrar tu sesión actual?', async () => {
    try {
      if (auth) await signOut(auth);
    } catch (e) {
      console.error('Error al cerrar sesión:', e);
    }
    const pinInput = document.getElementById('pin-input');
    if (pinInput) pinInput.value = '';
    const statusEl = document.getElementById('login-status');
    if (statusEl) statusEl.textContent = '';
    document.documentElement.classList.remove('is-superadmin-mode');
    clearLocalStoragePreservingBiometric();
    sessionStorage.clear();
    window.location.href = window.location.origin + window.location.pathname;
  });
}

export function aplicarPerfil() {
  sincronizarAvataresConLogoClub();
  const clubName = perfil.club || '11FUT MANAGER';
  const logoUrl = perfil.logo || DEFAULT_LOGO;

  const btnSwitchProf = document.getElementById('btn-switch-profile');
  if (btnSwitchProf) {
    const activeProf = currentProfile || (perfil.profiles && perfil.profiles[0]) || null;
    const profAvatar = obtenerAvatarPerfil(activeProf, logoUrl);
    const esFotoPropia = Boolean(activeProf && activeProf.avatarPersonalizado && activeProf.avatarCustom);
    btnSwitchProf.style.display = 'inline-flex';
    btnSwitchProf.style.alignItems = 'center';
    btnSwitchProf.style.gap = '6px';
    btnSwitchProf.innerHTML = `<img src="${profAvatar}" alt="Perfil" style="width:20px;height:20px;border-radius:50%;object-fit:${esFotoPropia ? 'cover' : 'contain'};background:#0a0c10;border:1px solid rgba(212,175,55,0.6);" onerror="this.src='${DEFAULT_LOGO}'"> <span>PERFIL</span>`;
  }

  const headerTitle = document.getElementById('header-club');
  if (headerTitle) headerTitle.textContent = clubName;

  const headerLogo = document.getElementById('header-logo');
  if (headerLogo) {
    headerLogo.src = logoUrl;
    headerLogo.onerror = () => { headerLogo.src = DEFAULT_LOGO; };
  }

  const loginLogo = document.getElementById('login-logo');
  if (loginLogo) {
    loginLogo.src = DEFAULT_LOGO;
    loginLogo.onerror = () => { loginLogo.src = DEFAULT_LOGO; };
  }

  if (perfil.modoPredeterminado) {
    const modoA = document.getElementById('modo-A');
    if (modoA) modoA.value = perfil.modoPredeterminado;
  }
  renderSelectEsquemas('A');
  if (perfil.esquemaPredeterminado) {
    const esquemaA = document.getElementById('esquema-A');
    if (esquemaA) {
      esquemaA.value = perfil.esquemaPredeterminado;
    }
  }

  if (perfil.bg) {
    const bg = document.getElementById('app-bg');
    if (bg) bg.style.backgroundImage = `url('${perfil.bg}')`;
  }
}

export const SVG_EYE = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
export const SVG_EYE_OFF = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;

window._togglePasswordVisibility = (inputId, btnEl) => {
  const input = document.getElementById(inputId);
  if (!input) return;
  if (input.dataset && input.dataset.pinField === 'true') {
    const wasMasked = input.classList.contains('pin-masked-input');
    input.classList.toggle('pin-masked-input', !wasMasked);
    if (btnEl) {
      btnEl.innerHTML = wasMasked ? SVG_EYE_OFF : SVG_EYE;
      btnEl.title = wasMasked ? 'Ocultar PIN' : 'Mostrar PIN';
    }
    return;
  }
  const isPassword = input.type === 'password';
  input.type = isPassword ? 'text' : 'password';
  if (btnEl) {
    btnEl.innerHTML = isPassword ? SVG_EYE_OFF : SVG_EYE;
    btnEl.title = isPassword ? 'Ocultar contraseña' : 'Mostrar contraseña';
  }
};

// ── ASISTENTE DE CONFIGURACIÓN INICIAL (ONBOARDING WIZARD 4 PASOS) ──
let wizardStep = 1;
let wizardTempCats = [];
let wizardTempTorneos = {};
let wizardTempKit = 'predeterminado';

window._reabrirWizardManualmente = () => {
  const cfgModal = document.getElementById('config-modal');
  if (cfgModal) cfgModal.style.display = 'none';
  abrirOnboardingWizard(true);
};

export function abrirOnboardingWizard(force = false) {
  if (isSuperAdmin()) {
    const modalWiz = document.getElementById('modal-onboarding-wizard');
    if (modalWiz) modalWiz.style.display = 'none';
    return;
  }
  const modalReg = document.getElementById('modal-register');
  if (!force && modalReg && modalReg.style.display !== 'none' && modalReg.style.display !== '') {
    return;
  }
  if (modalReg) modalReg.style.display = 'none';

  const modal = document.getElementById('modal-onboarding-wizard');
  if (!modal) return;

  wizardStep = 1;
  const currentCats = (perfil.categorias || []).filter(Boolean);
  wizardTempCats = currentCats.length ? [...currentCats] : [];
  wizardTempTorneos = {};
  wizardTempCats.forEach(c => {
    wizardTempTorneos[c] = (categoriasData[c] && categoriasData[c].torneo) ? categoriasData[c].torneo : 'Liga Oficial';
  });
  wizardTempKit = perfil.kitA || 'predeterminado';

  const inputNombre = document.getElementById('wiz-club-nombre');
  if (inputNombre) inputNombre.value = perfil.club || '';

  const inputPinAdmin = document.getElementById('wiz-pin-admin');
  const adminProf = (perfil.profiles || []).find(x => x.id === 'admin');
  if (inputPinAdmin) {
    inputPinAdmin.value = (adminProf && adminProf.pin) ? adminProf.pin : (isSuperAdmin() ? '1901' : '1234');
  }

  const prevLogo = document.getElementById('prev-wiz-logo');
  const imgLogo = document.getElementById('img-prev-wiz-logo');
  const icoLogo = document.getElementById('ico-wiz-logo');
  if (perfil.logo && imgLogo && prevLogo && icoLogo) {
    imgLogo.src = perfil.logo;
    prevLogo.style.display = 'block';
    icoLogo.style.display = 'none';
  }

  modal.style.display = 'flex';
  actualizarVistaWizard();
}

export function actualizarVistaWizard() {
  [1, 2, 3, 4].forEach(step => {
    const content = document.getElementById(`wizard-step-${step}`);
    if (content) content.style.display = step === wizardStep ? 'block' : 'none';

    const dot = document.getElementById(`step-dot-${step}`);
    if (dot) dot.classList.toggle('active', step <= wizardStep);

    if (step < 4) {
      const line = document.getElementById(`step-line-${step}`);
      if (line) line.classList.toggle('active', step < wizardStep);
    }
  });

  const subtitle = document.getElementById('wizard-subtitle-text');
  const btnPrev = document.getElementById('btn-wiz-prev');
  const btnNext = document.getElementById('btn-wiz-next');

  if (btnPrev) btnPrev.style.display = wizardStep > 1 ? 'block' : 'none';

  if (wizardStep === 1) {
    if (subtitle) subtitle.textContent = 'Paso 1 de 4: Identidad de tu Club y PIN Admin';
    if (btnNext) btnNext.textContent = 'SIGUIENTE →';
  } else if (wizardStep === 2) {
    if (subtitle) subtitle.textContent = 'Paso 2 de 4: Categorías y Equipos';
    if (btnNext) btnNext.textContent = 'SIGUIENTE →';
    renderWizardCategoriasUI();
  } else if (wizardStep === 3) {
    if (subtitle) subtitle.textContent = 'Paso 3 de 4: Torneos y Ligas';
    if (btnNext) btnNext.textContent = 'SIGUIENTE →';
    renderWizardTorneosUI();
  } else if (wizardStep === 4) {
    if (subtitle) subtitle.textContent = 'Paso 4 de 4: Kits y Uniformes';
    if (btnNext) btnNext.textContent = 'FINALIZAR Y ENTRAR';
    renderWizardKitsUI();
  }
}

let wizardBillingCycle = 'mensual'; // 'mensual' | 'anual'

window._cambiarCicloWizard = (ciclo) => {
  wizardBillingCycle = ciclo;
  const selectNum = document.getElementById('wiz-num-profiles');
  const dts = parseInt(selectNum ? selectNum.value : '1', 10) || 1;
  actualizarDetallesPlanWizard(dts);
};

window._toggleTablaPlanesWiz = () => {
  const container = document.getElementById('wiz-tabla-planes-container');
  if (!container) return;
  if (container.style.display === 'none' || !container.style.display) {
    container.innerHTML = generarHTMLTablaPlanes();
    container.style.display = 'block';
  } else {
    container.style.display = 'none';
  }
};

export function generarHTMLTablaPlanes(ciclo = 'mensual') {
  const esAnual = (ciclo === 'anual');
  return `
    <div style="margin-bottom:12px;display:flex;justify-content:center;gap:8px;">
      <button type="button" onclick="window._cambiarCicloModalTabla('mensual')" style="background:${!esAnual ? 'var(--oro)' : 'rgba(255,255,255,0.06)'};color:${!esAnual ? '#000' : '#ccc'};border:1px solid ${!esAnual ? 'var(--oro)' : '#333'};padding:8px 16px;border-radius:8px;font-size:12px;font-weight:800;cursor:pointer;transition:all 0.2s;">
        📅 Facturación Mensual
      </button>
      <button type="button" onclick="window._cambiarCicloModalTabla('anual')" style="background:${esAnual ? 'var(--oro)' : 'rgba(255,255,255,0.06)'};color:${esAnual ? '#000' : '#ccc'};border:1px solid ${esAnual ? 'var(--oro)' : '#333'};padding:8px 16px;border-radius:8px;font-size:12px;font-weight:800;cursor:pointer;transition:all 0.2s;display:flex;align-items:center;gap:6px;">
        ⭐ Facturación Anual <span style="background:${esAnual ? '#000' : '#2ecc71'};color:${esAnual ? '#fff' : '#000'};font-size:10px;padding:2px 6px;border-radius:10px;font-weight:900;">2 MESES GRATIS</span>
      </button>
    </div>

    <!-- VISTA EN TABLA (DESKTOP) -->
    <div class="tabla-planes-desktop" style="overflow-x:auto;margin:8px 0;border-radius:10px;border:1px solid rgba(212,175,55,0.3);background:#0d0d0d;">
      <table style="width:100%;border-collapse:collapse;font-size:12px;text-align:center;color:#eee;">
        <thead>
          <tr style="background:rgba(212,175,55,0.18);color:var(--oro);border-bottom:1px solid rgba(212,175,55,0.3);">
            <th style="padding:10px 8px;font-weight:900;">DTs Activos</th>
            <th style="padding:10px 8px;font-weight:900;">Panel Admin</th>
            <th style="padding:10px 8px;font-weight:900;">Tarifa ${esAnual ? 'Anual' : 'Mensual'}</th>
            <th style="padding:10px 8px;font-weight:900;">Costo real DT/mes</th>
            <th style="padding:10px 8px;font-weight:900;">Acción</th>
          </tr>
        </thead>
        <tbody>
          ${TABLA_PLANES_SAAS.map(p => {
    const precioDisplay = esAnual ? `$${p.anual} USD / año` : `$${p.mensual} USD / mes`;
    return `
            <tr style="border-bottom:1px solid rgba(255,255,255,0.06);transition:background 0.2s;" onmouseover="this.style.background='rgba(212,175,55,0.08)'" onmouseout="this.style.background='transparent'">
              <td style="padding:9px 8px;font-weight:800;color:#fff;">
                ${p.dts} ${p.dts === 1 ? 'DT' : 'DTs'}
                <div style="font-size:10px;color:#888;">${p.nombre}</div>
              </td>
              <td style="padding:9px 8px;">
                ${p.admin ? '<span style="color:#2ecc71;font-weight:800;font-size:11px;background:rgba(46,204,113,0.12);padding:3px 8px;border-radius:12px;border:1px solid rgba(46,204,113,0.3);">✅ Incluido</span>' : '<span style="color:#e74c3c;font-weight:800;font-size:11px;">❌ No</span>'}
              </td>
              <td style="padding:9px 8px;font-weight:900;color:${esAnual ? 'var(--oro)' : '#fff'};font-size:13px;">
                ${precioDisplay}
                ${esAnual ? `<div style="font-size:10px;color:#2ecc71;font-weight:800;">Ahorras $${p.mensual * 2}</div>` : ''}
              </td>
              <td style="padding:9px 8px;font-weight:900;color:#2ecc71;">
                $${p.costoRealDtMes.toFixed(2)}
              </td>
              <td style="padding:9px 8px;">
                <button type="button" class="btn btn-green" onclick="window._seleccionarPlanDesdeTabla(${p.dts}, '${ciclo}')" style="font-size:11px;font-weight:900;padding:7px 16px;border-radius:6px;cursor:pointer;box-shadow:0 2px 8px rgba(46,204,113,0.3);">
                  SELECCIONAR
                </button>
              </td>
            </tr>
            `;
  }).join('')}
        </tbody>
      </table>
    </div>

    <!-- VISTA EN TARJETAS RESPONSIVE (MÓVIL) -->
    <div class="tabla-planes-mobile" style="flex-direction:column;gap:10px;margin:8px 0;">
      ${TABLA_PLANES_SAAS.map(p => {
    const precio = esAnual ? p.anual : p.mensual;
    return `
        <div style="background:#111;border:1px solid ${p.admin ? 'rgba(212,175,55,0.3)' : '#282828'};border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div style="font-family:'Barlow Condensed',sans-serif;font-size:17px;font-weight:900;color:#fff;">
              ${p.dts} ${p.dts === 1 ? 'DT Activo' : 'DTs Activos'} <span style="font-size:11px;color:var(--oro);font-weight:700;">(${p.nombre})</span>
            </div>
            ${p.admin ? '<span style="color:#2ecc71;font-weight:800;font-size:10px;background:rgba(46,204,113,0.12);padding:2px 8px;border-radius:10px;border:1px solid rgba(46,204,113,0.3);">✅ Admin Incluido</span>' : '<span style="color:#888;font-size:10px;">❌ Sin Panel Admin</span>'}
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;background:#080808;padding:8px 10px;border-radius:8px;">
            <div>
              <div style="font-size:15px;font-weight:900;color:${esAnual ? 'var(--oro)' : '#2ecc71'};">$${precio} USD ${esAnual ? '/ año' : '/ mes'}</div>
              ${esAnual ? `<div style="font-size:10px;color:#2ecc71;font-weight:800;">🎁 ¡2 MESES GRATIS! (Ahorras $${p.mensual * 2})</div>` : ''}
            </div>
            <div style="text-align:right;">
              <div style="font-size:10px;color:#888;">Costo por DT:</div>
              <div style="font-size:13px;font-weight:900;color:#fff;">$${p.costoRealDtMes.toFixed(2)} / mes</div>
            </div>
          </div>
          <button type="button" class="btn btn-green" onclick="window._seleccionarPlanDesdeTabla(${p.dts}, '${ciclo}')" style="font-size:12px;font-weight:900;padding:10px;border-radius:8px;cursor:pointer;width:100%;display:flex;align-items:center;justify-content:center;gap:6px;box-shadow:0 4px 12px rgba(46,204,113,0.3);">
            SELECCIONAR
          </button>
        </div>
        `;
  }).join('')}
    </div>
  `;
}

let modalTablaCiclo = 'mensual';
window._cambiarCicloModalTabla = (ciclo) => {
  modalTablaCiclo = ciclo;
  const container = document.getElementById('contenedor-modal-tabla-planes');
  if (container) {
    container.innerHTML = generarHTMLTablaPlanes(ciclo);
  }
};

window._seleccionarPlanDesdeTabla = (dts, ciclo = 'mensual') => {
  const plan = obtenerPlanPorDTs(dts);
  const precio = (ciclo === 'anual' ? plan.anual : plan.mensual).toFixed(2);
  abrirModalReportarPago(precio, plan.dts, ciclo);
};

window._mostrarModalTablaPlanes = (cicloInicial = 'mensual') => {
  modalTablaCiclo = cicloInicial || 'mensual';
  const modal = document.getElementById('modal');
  const modalContent = document.getElementById('modal-content');
  if (!modal || !modalContent) return;

  modalContent.className = 'modal-body modal-wide';
  modal.style.zIndex = '10005';
  modalContent.innerHTML = `
    <div class="modal-title" style="color:var(--oro);display:flex;align-items:center;justify-content:center;gap:8px;">
      📊 TABLA OFICIAL DE PLANES Y TARIFAS
    </div>
    <div style="font-size:12px;color:#aaa;text-align:center;margin-bottom:12px;">
      Selecciona tu escala de entrenadores y haz clic en <strong>SELECCIONAR</strong> para reportar tu membresía:
    </div>

    <div id="contenedor-modal-tabla-planes">
      ${generarHTMLTablaPlanes(modalTablaCiclo)}
    </div>

    <div style="background:rgba(212,175,55,0.08);border:1px solid rgba(212,175,55,0.2);padding:10px;border-radius:8px;font-size:11px;color:#ccc;margin-top:10px;line-height:1.4;">
      💡 <b>Ventajas clave de nuestros planes:</b><br>
      • <b>Facturación Anual:</b> Recibes <b>2 meses completamente GRATIS</b> (pagas 10 meses y disfrutas de 12 meses de servicio).<br>
      • <b>Panel Director Deportivo:</b> A partir de 2 DTs, el perfil de Director Deportivo (Admin) está <b>100% incluido sin costo adicional</b> para coordinar y supervisar todas las áreas del club.
    </div>

    <div style="display:flex;gap:10px;margin-top:16px;">
      <button class="btn btn-gray" onclick="document.getElementById('modal').style.display='none';document.getElementById('modal-content').className='modal-body';" style="flex:1;font-size:12px;padding:10px;">
        Cerrar
      </button>
    </div>
  `;
  modal.style.display = 'flex';
};

export function actualizarDetallesPlanWizard(dtsCount) {
  const selectNum = document.getElementById('wiz-num-profiles');
  const dts = parseInt(dtsCount || (selectNum ? selectNum.value : '1'), 10) || 1;
  const plan = obtenerPlanPorDTs(dts);

  const titleEl = document.getElementById('wiz-plan-title');
  const descEl = document.getElementById('wiz-plan-description');
  const priceEl = document.getElementById('wiz-plan-price');
  const costUnitEl = document.getElementById('wiz-plan-unit-cost');
  const btnPago = document.getElementById('btn-wiz-reportar-pago');

  const btnMensual = document.getElementById('wiz-ciclo-mensual');
  const btnAnual = document.getElementById('wiz-ciclo-anual');
  if (btnMensual && btnAnual) {
    if (wizardBillingCycle === 'mensual') {
      btnMensual.style.background = 'var(--oro)';
      btnMensual.style.color = '#000';
      btnAnual.style.background = 'transparent';
      btnAnual.style.color = '#bbb';
    } else {
      btnAnual.style.background = 'var(--oro)';
      btnAnual.style.color = '#000';
      btnMensual.style.background = 'transparent';
      btnMensual.style.color = '#bbb';
    }
  }

  const esAnual = (wizardBillingCycle === 'anual');
  const precio = esAnual ? plan.anual : plan.mensual;

  if (titleEl) {
    titleEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
        <span>${plan.nombre} (${plan.dts} ${plan.dts === 1 ? 'DT' : 'DTs'})</span>
        <span style="font-size:10px;padding:2px 8px;border-radius:10px;font-weight:900;background:${plan.admin ? 'rgba(46,204,113,0.2)' : 'rgba(255,255,255,0.1)'};color:${plan.admin ? '#2ecc71' : '#aaa'};border:1px solid ${plan.admin ? '#2ecc71' : '#555'};">
          ${plan.admin ? '✅ Panel Admin Incluido' : '❌ Sin Panel Admin'}
        </span>
      </div>
    `;
  }

  if (descEl) {
    descEl.innerHTML = `
      <div style="color:#ddd;margin-bottom:4px;">${plan.desc}</div>
      <div style="color:#888;font-size:11px;">
        👥 ${plan.dts} categoría(s) con acceso independiente para cada entrenador.
        ${plan.admin ? ' Incluye Panel Director Deportivo (Admin) para supervisar todas las áreas sin coste extra.' : ' Gestión deportiva directa.'}
      </div>
    `;
  }

  if (priceEl) {
    if (esAnual) {
      priceEl.innerHTML = `
        <div style="font-size:16px;font-weight:900;color:#2ecc71;">$${plan.anual} USD / año</div>
        <div style="font-size:11px;color:var(--oro);font-weight:800;margin-top:2px;">🎁 ¡2 MESES GRATIS! (Pagas $${plan.anual} en vez de $${plan.mensual * 12})</div>
      `;
    } else {
      priceEl.innerHTML = `
        <div style="font-size:16px;font-weight:900;color:#2ecc71;">$${plan.mensual} USD / mes</div>
      `;
    }
  }

  if (costUnitEl) {
    costUnitEl.innerHTML = `⚡ Costo real por DT: <b style="color:#fff;">$${plan.costoRealDtMes.toFixed(2)} USD / mes</b>`;
  }

  if (btnPago) {
    btnPago.innerHTML = `💳 REGISTRAR / REPORTAR PAGO ($${precio} USD ${esAnual ? 'ANUAL' : 'MENSUAL'})`;
  }
}

export function siguientePasoWizard() {
  if (wizardStep === 1) {
    const nombre = document.getElementById('wiz-club-nombre')?.value?.trim();
    if (nombre) perfil.club = nombre;
    wizardStep = 2;
    actualizarVistaWizard();
  } else if (wizardStep === 2) {
    const selectNum = document.getElementById('wiz-num-profiles');
    const dtsCount = parseInt(selectNum ? selectNum.value : '1', 10) || 1;
    const numCats = dtsCount;
    wizardTempCats = [];
    for (let i = 0; i < numCats; i++) {
      const val = document.getElementById(`wiz-cat-input-${i}`)?.value?.trim() || (dtsCount === 1 ? 'Principal' : `Categoría ${i + 1}`);
      wizardTempCats.push(val);
      if (!wizardTempTorneos[val]) wizardTempTorneos[val] = 'Liga Oficial';
    }
    wizardStep = 3;
    actualizarVistaWizard();
  } else if (wizardStep === 3) {
    wizardStep = 4;
    actualizarVistaWizard();
  } else if (wizardStep === 4) {
    finalizarOnboardingWizard();
  }
}

export function anteriorPasoWizard() {
  if (wizardStep > 1) {
    wizardStep--;
    actualizarVistaWizard();
  }
}

function renderWizardCategoriasUI() {
  const container = document.getElementById('wiz-lista-cats-inputs');
  const selectNum = document.getElementById('wiz-num-profiles');
  if (!container) return;

  const dtsCount = parseInt(selectNum ? selectNum.value : '1', 10) || 1;
  actualizarDetallesPlanWizard(dtsCount);

  if (selectNum && !selectNum._bound) {
    selectNum._bound = true;
    selectNum.addEventListener('change', () => {
      renderWizardCategoriasUI();
    });
  }

  const numCats = dtsCount;

  let html = '';
  for (let i = 0; i < numCats; i++) {
    const defaultVal = wizardTempCats[i] || (i === 0 ? 'Sub-14' : (i === 1 ? 'Sub-16' : (i === 2 ? 'Sub-18' : `Categoría ${i + 1}`)));
    const label = dtsCount === 1
      ? `🧢 Nombre de la Categoría Principal del Club:`
      : `🧢 Nombre de la Categoría #${i + 1} (Asignada a DT #${i + 1}):`;

    html += `
      <div style="background:rgba(0,0,0,0.4);padding:10px;border-radius:8px;border:1px solid rgba(255,255,255,0.08);">
        <label style="font-size:11px;color:var(--oro);font-weight:800;display:block;margin-bottom:4px;">${label}</label>
        <input type="text" id="wiz-cat-input-${i}" value="${defaultVal}" placeholder="ej. Sub-16, Femenino, Primera">
      </div>
    `;
  }
  container.innerHTML = html;
}

function renderWizardTorneosUI() {
  const container = document.getElementById('wiz-lista-torneos');
  if (!container) return;

  container.innerHTML = wizardTempCats.map(c => `
    <div style="background:rgba(0,0,0,0.4);padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,0.08);">
      <label style="font-size:11px;color:var(--oro);font-weight:800;display:block;margin-bottom:4px;">⚽ Torneo / Liga para ${c}:</label>
      <input type="text" value="${wizardTempTorneos[c] || 'Liga Oficial'}" onchange="window._guardarTorneoWiz('${c}', this.value)" placeholder="Nombre del torneo">
    </div>
  `).join('');
}

window._guardarTorneoWiz = (cat, val) => {
  wizardTempTorneos[cat] = val.trim() || 'Liga Oficial';
};

window._subirCustomKitWiz = async (fileInput, tipo) => {
  if (!fileInput || !fileInput.files.length) return;
  const file = fileInput.files[0];

  const prev = document.getElementById(`prev-wiz-kit-${tipo}`);
  if (prev) {
    prev.innerHTML = `<span style="font-size:12px;color:var(--oro);font-weight:bold;">⏳ Optimizando...</span>`;
  }
  mostrarToastRapido('Uniforme', 'Optimizando camiseta...', true);

  try {
    const optimizedUrl = await subirKitCloudinary(file, tipo, perfil.club);
    if (!perfil.customKits) perfil.customKits = {};
    perfil.customKits[tipo] = optimizedUrl;

    if (prev) {
      prev.innerHTML = `<img src="${optimizedUrl}" style="height:35px;object-fit:contain;">`;
    }
    autoSaveLocal();
    guardarFirebase().catch(() => { });
    mostrarToastRapido('Uniforme Subido', `Kit ${tipo.replace('_', ' ').toUpperCase()} cargado.`, true);
  } catch (err) {
    console.error('Error procesando kit en wizard:', err);
    if (prev) {
      prev.innerHTML = `<span style="font-size:11px;color:#e74c3c;">⚠️ Error</span>`;
    }
  }
};

function renderWizardKitsUI() {
  renderKitDesignerUI('A');

  const gallery = document.getElementById('wiz-kit-gallery');
  if (!gallery) return;

  const usaDesigner = wizardTempKit === '__designer__' || Boolean(perfil.kitDesign && perfil.kitDesign.activo);
  const kitList = (KITS && KITS.length) ? KITS : [{ id: 'predeterminado', nombre: 'Kit Predeterminado' }];

  gallery.innerHTML = kitList.map(k => {
    const isSelected = !usaDesigner && wizardTempKit === k.id;
    return `
      <div class="card" style="margin:0;border-color:${isSelected ? 'var(--oro)' : 'rgba(255,255,255,0.1)'};background:${isSelected ? 'rgba(212,175,55,0.12)' : 'rgba(0,0,0,0.4)'};padding:10px;cursor:pointer;text-align:center;" onclick="window._seleccionarKitWiz('${k.id}')">
        <div style="display:flex;gap:8px;align-items:center;justify-content:center;margin-bottom:6px;">
          <img src="${k.local}" style="max-height:52px;object-fit:contain;" title="Camiseta Local">
          ${k.visita ? `<img src="${k.visita}" style="max-height:52px;object-fit:contain;" title="Camiseta Visitante">` : ''}
        </div>
        <div style="font-weight:800;color:${isSelected ? 'var(--oro)' : '#ccc'};font-size:11.5px;">${k.nombre}${isSelected ? ' ✓' : ''}</div>
      </div>
    `;
  }).join('');
}

window._seleccionarKitWiz = (kitId) => {
  wizardTempKit = kitId;
  if (perfil.kitDesign) {
    perfil.kitDesign.activo = false;
  }
  renderWizardKitsUI();
};

export async function finalizarOnboardingWizard() {
  const modal = document.getElementById('modal-onboarding-wizard');

  try {
    const clubNombreInput = document.getElementById('wiz-club-nombre')?.value?.trim();
    if (clubNombreInput) {
      perfil.club = clubNombreInput;
      perfil.eqA = clubNombreInput;
    }

    const selectNum = document.getElementById('wiz-num-profiles');
    const dtsCount = parseInt(selectNum ? selectNum.value : '1', 10) || 1;
    const plan = obtenerPlanPorDTs(dtsCount);
    perfil.maxPerfiles = plan.admin ? (dtsCount + 1) : 1;

    const pinAdminInput = document.getElementById('wiz-pin-admin')?.value?.trim() || (isSuperAdmin() ? '1901' : '1234');

    const numCats = dtsCount;

    wizardTempCats = [];
    for (let i = 0; i < numCats; i++) {
      const val = document.getElementById(`wiz-cat-input-${i}`)?.value?.trim() || (dtsCount === 1 ? 'Principal' : `Categoría ${i + 1}`);
      wizardTempCats.push(val);
    }

    perfil.categorias = wizardTempCats;
    perfil.categoriaActiva = wizardTempCats[0] || '';
    if (wizardTempKit === '__designer__' || (perfil.kitDesign && perfil.kitDesign.activo)) {
      perfil.kitDesign.activo = true;
    } else if (wizardTempKit) {
      perfil.kitA = wizardTempKit;
      if (perfil.kitDesign) perfil.kitDesign.activo = false;
    }

    // Generar perfiles según el plan elegido
    if (!plan.admin) {
      perfil.profiles = [
        {
          id: "dt_principal",
          nombre: "Entrenador Principal",
          rol: "DT",
          categoria: wizardTempCats[0] || "Principal",
          equipos: [wizardTempCats[0] || "Principal"],
          pin: pinAdminInput,
          avatar: perfil.logo || DEFAULT_LOGO
        }
      ];
    } else {
      // Planes Club / Academia: 1 Director Deportivo (ADMIN) + N DTs
      perfil.profiles = [
        {
          id: "admin",
          nombre: "Director Deportivo",
          rol: "ADMIN",
          pin: pinAdminInput,
          equipos: ["Dirección General"],
          avatar: perfil.logo || DEFAULT_LOGO
        }
      ];

      wizardTempCats.forEach(cat => {
        perfil.profiles.push({
          id: `dt_${cat.replace(/\s+/g, '_').toLowerCase()}_${Date.now()}`,
          nombre: `DT ${cat}`,
          rol: 'DT',
          categoria: cat,
          equipos: [cat],
          pin: '1234',
          avatar: perfil.logo || DEFAULT_LOGO
        });
      });
    }

    // Purga de claves en categoriasData que no fueron seleccionadas
    Object.keys(categoriasData).forEach(catKey => {
      if (!wizardTempCats.includes(catKey)) {
        delete categoriasData[catKey];
      }
    });

    wizardTempCats.forEach(cat => {
      if (!categoriasData[cat]) {
        categoriasData[cat] = {
          plantel: JSON.parse(JSON.stringify(DEFAULT_PLANTEL)),
          stats: {},
          historial: [],
          juegosProgramados: [],
          torneo: wizardTempTorneos[cat] || 'Liga Oficial',
          torneosList: [wizardTempTorneos[cat] || 'Liga Oficial']
        };
      } else {
        categoriasData[cat].torneo = wizardTempTorneos[cat] || 'Liga Oficial';
      }
    });

    // Sanitizar kits personalizados si existían en memoria antes de la compresión
    if (perfil.customKits) {
      for (const t of Object.keys(perfil.customKits)) {
        const val = perfil.customKits[t];
        if (typeof val === 'string' && val.length > 50000) {
          perfil.customKits[t] = await resizarImagenPNG(val, 180);
        }
      }
    }

    asegurarPerfilFisioterapia();
    perfil.wizardCompletado = true;
    aplicarPerfil();
    autoSaveLocal();

    const user = (window.firebaseAuth && window.firebaseAuth.currentUser) ? window.firebaseAuth.currentUser : null;
    const isMaster = isSuperAdmin();
    const emailUser = (perfil.email || (user ? user.email : '') || '').trim();
    const uid = user ? user.uid : null;

    // CERRAR MODAL INMEDIATAMENTE: La UI nunca debe quedar colgada esperando la red
    if (modal) modal.style.display = 'none';

    mostrarNotificacionApp('¡Bienvenido a 11FUT!', `Configuración completada para ${perfil.club || 'tu Club'}.`);

    // Redirigir según el estado del usuario de inmediato
    if (user && !user.emailVerified && !isMaster) {
      if (typeof window._mostrarPantallaVerificacionEmail === 'function') {
        window._mostrarPantallaVerificacionEmail(user);
      }
    } else if ((perfil.estadoCuenta === 'CANCELADA' || perfil.estadoCuenta === 'CANCELADO') && !isMaster) {
      if (typeof window._mostrarPantallaCuentaCancelada === 'function') {
        window._mostrarPantallaCuentaCancelada();
      }
    } else {
      if ((!perfil.estadoCuenta || perfil.estadoCuenta === 'PENDIENTE') && !isMaster) {
        perfil.estadoCuenta = 'PRUEBA';
        perfil.fechaVencimiento = generarFechaVencimientoPrueba();
      }
      if (typeof window._mostrarProfileSelectorSetup === 'function') {
        window._mostrarProfileSelectorSetup();
      }
    }

    // Sincronizar en segundo plano (asíncrono sin bloquear la navegación)
    (async () => {
      try {
        await guardarFirebase();
      } catch (syncErr) {
        console.warn('Aviso sincronizando wizard a Firestore en segundo plano:', syncErr);
      }
    })();
  } catch (err) {
    console.error('Error al finalizar Wizard:', err);
    asegurarPerfilFisioterapia();
    perfil.wizardCompletado = true;
    if (modal) modal.style.display = 'none';
    const user = (window.firebaseAuth && window.firebaseAuth.currentUser) ? window.firebaseAuth.currentUser : null;
    const isMaster = isSuperAdmin();

    if (user && !user.emailVerified && !isMaster) {
      if (typeof window._mostrarPantallaVerificacionEmail === 'function') {
        window._mostrarPantallaVerificacionEmail(user);
      }
    } else if ((perfil.estadoCuenta === 'CANCELADA' || perfil.estadoCuenta === 'CANCELADO') && !isMaster) {
      if (typeof window._mostrarPantallaCuentaCancelada === 'function') {
        window._mostrarPantallaCuentaCancelada();
      }
    } else {
      if ((!perfil.estadoCuenta || perfil.estadoCuenta === 'PENDIENTE') && !isMaster) {
        perfil.estadoCuenta = 'PRUEBA';
        perfil.fechaVencimiento = generarFechaVencimientoPrueba();
      }
      if (typeof window._mostrarProfileSelectorSetup === 'function') {
        window._mostrarProfileSelectorSetup();
      }
    }
  }
}

window._toggleConfigSection = (secId) => {
  const target = document.getElementById(secId);
  if (!target) return;
  const isCurrentlyOpen = target.style.display === 'block';

  document.querySelectorAll('.cfg-accordion-content').forEach(el => {
    el.style.display = 'none';
  });

  document.querySelectorAll('.cfg-accordion-header').forEach(el => {
    el.classList.remove('active');
    const arrow = el.querySelector('.cfg-arrow');
    if (arrow) arrow.textContent = '►';
  });

  if (!isCurrentlyOpen) {
    target.style.display = 'block';
    const btn = document.getElementById(`header-${secId}`);
    if (btn) {
      btn.classList.add('active');
      const arrow = btn.querySelector('.cfg-arrow');
      if (arrow) arrow.textContent = '▼';
    }
    if (secId === 'cfg-sec-perfiles') {
      renderPerfilesPinsUI();
    } else if (secId === 'cfg-sec-categorias') {
      renderCategoriasConfigUI();
    } else if (secId === 'cfg-sec-tactica') {
      renderEsquemaPredeterminadoUI();
    } else if (secId === 'cfg-sec-seguridad') {
      renderBiometricConfigUI();
    } else if (secId === 'cfg-sec-kits') {
      renderKitGallery('A');
    }
  }
};

export async function guardarDatosPersonalesConfig() {
  const emailEl = document.getElementById('cfg-personal-email');
  const waEl = document.getElementById('cfg-personal-wa');
  const btn = document.getElementById('btn-save-personal-data');

  const emailInput = emailEl?.value?.trim() || '';
  const waInput = waEl?.value?.trim() || '';

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailInput || !emailRegex.test(emailInput)) {
    if (emailEl) {
      emailEl.classList.add('input-invalid');
      emailEl.classList.remove('input-valid');
      emailEl.focus();
    }
    return mostrarNotificacionApp('Correo Inválido', 'Por favor ingresa un correo electrónico válido (ejemplo: usuario@gmail.com).', false);
  } else if (emailEl) {
    emailEl.classList.add('input-valid');
    emailEl.classList.remove('input-invalid');
  }

  if (btn) {
    btn.disabled = true;
    btn.classList.add('btn-loading');
    btn.innerHTML = '⏳ Guardando datos...';
  }

  try {
    perfil.email = emailInput;
    perfil.whatsapp = waInput || perfil.whatsapp || '';

    const emailDisplay = document.getElementById('cfg-email-display');
    if (emailDisplay) emailDisplay.textContent = perfil.email;

    autoSaveLocal();
    await guardarFirebase();

    const pubDocId = perfil.email.toLowerCase().replace(/[^a-zA-Z0-9_-]/g, '_');
    setDoc(doc(db, 'publicos', pubDocId), {
      email: perfil.email,
      whatsapp: perfil.whatsapp,
      club: perfil.club || '11FUT MANAGER',
      updatedAt: new Date().toISOString()
    }, { merge: true }).catch(() => { });

    mostrarNotificacionApp('Datos Actualizados', '✅ Correo y teléfono de contacto guardados correctamente.');
  } catch (err) {
    console.error('Error guardando datos de contacto:', err);
    mostrarNotificacionApp('Error', 'No se pudieron guardar los datos: ' + err.message, false);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.classList.remove('btn-loading');
      btn.innerHTML = '💾 GUARDAR DATOS DE CONTACTO';
    }
  }
}

window._guardarDatosPersonalesConfig = guardarDatosPersonalesConfig;

// ════════════════════════════════════════════════════════════════
// MODAL REACTIVO DE REPORTE DE PAGO (LADO DEL CLUB)
// ════════════════════════════════════════════════════════════════
window._abrirPagoDesdeWizard = () => {
  const selectNum = document.getElementById('wiz-num-profiles');
  const dts = parseInt(selectNum ? selectNum.value : '1', 10) || 1;
  const plan = obtenerPlanPorDTs(dts);
  const esAnual = (wizardBillingCycle === 'anual');
  const price = (esAnual ? plan.anual : plan.mensual).toFixed(2);
  abrirModalReportarPago(price, plan.dts, wizardBillingCycle);
};

export async function abrirModalReportarPago(montoSugerido = '', planDtsSugerido = null, cicloSugerido = 'mensual') {
  const modal = document.getElementById('modal');
  const modalContent = document.getElementById('modal-content');
  if (!modal || !modalContent) return;

  modalContent.className = 'modal-body modal-medium';
  modal.style.zIndex = '10005';
  modalContent.innerHTML = `
    <div style="text-align:center;padding:24px;color:var(--oro);">
      ⏳ Consultando pasarelas y métodos de pago disponibles...
    </div>
  `;
  modal.style.display = 'flex';

  try {
    const pasarelas = await obtenerConfiguracionPasarelas();
    const pasarelasActivas = Object.entries(pasarelas).filter(([k, v]) => v && v.activo);

    if (pasarelasActivas.length === 0) {
      modalContent.innerHTML = `
        <div class="modal-title">💳 MÉTODOS DE PAGO</div>
        <div class="card" style="text-align:center;padding:24px;">
          <div style="font-size:32px;margin-bottom:8px;">⚠️</div>
          <div style="font-size:14px;color:#fff;font-weight:700;">No hay pasarelas activadas en este momento.</div>
          <div style="font-size:12px;color:#aaa;margin:10px 0 16px;">Comunícate directamente con la administración general por WhatsApp para acordar tu método de pago.</div>
          <button onclick="window.open('https://wa.me/584141401560?text=${encodeURIComponent('Hola, deseo renovar mi membresía en 11FUT MANAGER.')}', '_blank')" class="btn btn-green" style="width:100%;">
            💬 Contactar por WhatsApp
          </button>
          <button onclick="document.getElementById('modal').style.display='none';document.getElementById('modal-content').className='modal-body';" class="btn btn-gray" style="width:100%;margin-top:8px;">Cerrar</button>
        </div>
      `;
      return;
    }

    let metodoSeleccionado = pasarelasActivas[0][0];
    let screenshotBase64 = '';

    // Determinar plan inicial y ciclo interactivo
    let planDtsSeleccionado = planDtsSugerido || ((perfil.profiles && Array.isArray(perfil.profiles))
      ? Math.max(1, perfil.profiles.filter(p => p.rol === 'DT').length)
      : (perfil.maxPerfiles || 1));
    let cicloSeleccionado = (cicloSugerido === 'anual') ? 'anual' : 'mensual';

    function renderFormularioPago() {
      const configMetodo = pasarelas[metodoSeleccionado] || {};
      const planActual = obtenerPlanPorDTs(planDtsSeleccionado);
      const precioPlan = cicloSeleccionado === 'anual' ? planActual.anual.toFixed(2) : planActual.mensual.toFixed(2);
      const defMonto = montoSugerido || precioPlan;

      let textoCopiar = '';
      let datosHTML = '';

      if (metodoSeleccionado === 'pagoMovil') {
        textoCopiar = `Banco: ${configMetodo.banco}\nTeléfono: ${configMetodo.telefono}\nCédula: ${configMetodo.cedula}\nTitular: ${configMetodo.titular}`;
        datosHTML = `
        <div>🏦 Banco: <b>${configMetodo.banco}</b></div>
        <div>📱 Teléfono: <b>${configMetodo.telefono}</b></div>
        <div>🪪 Cédula / RIF: <b>${configMetodo.cedula}</b></div>
        <div>👤 Titular: <b>${configMetodo.titular}</b></div>
      `;
      } else if (metodoSeleccionado === 'binance') {
        textoCopiar = `Binance Pay ID: ${configMetodo.payId}\nCorreo: ${configMetodo.correo}\nRed: ${configMetodo.red}`;
        datosHTML = `
        <div>🟡 Binance Pay ID: <b>${configMetodo.payId}</b></div>
        <div>📧 Correo Binance: <b>${configMetodo.correo}</b></div>
        <div>🌐 Red: <b>${configMetodo.red || 'Binance Pay / BEP20'}</b></div>
      `;
      } else if (metodoSeleccionado === 'zelle') {
        textoCopiar = `Correo Zelle: ${configMetodo.correo}\nTitular: ${configMetodo.titular}`;
        datosHTML = `
        <div>📧 Correo Zelle: <b>${configMetodo.correo}</b></div>
        <div>👤 Titular: <b>${configMetodo.titular}</b></div>
      `;
      } else if (metodoSeleccionado === 'airtm') {
        textoCopiar = `Correo Airtm: ${configMetodo.correo}\nTitular: ${configMetodo.titular}`;
        datosHTML = `
        <div>📧 Correo Airtm: <b>${configMetodo.correo}</b></div>
        <div>👤 Titular: <b>${configMetodo.titular}</b></div>
      `;
      } else if (metodoSeleccionado === 'zinli') {
        textoCopiar = `Correo Zinli: ${configMetodo.correo}\nTitular: ${configMetodo.titular}`;
        datosHTML = `
        <div>📧 Correo Zinli: <b>${configMetodo.correo}</b></div>
        <div>👤 Titular: <b>${configMetodo.titular}</b></div>
      `;
      } else if (metodoSeleccionado === 'paypal') {
        textoCopiar = `Correo PayPal: ${configMetodo.correo}\nEnlace: ${configMetodo.link}`;
        datosHTML = `
        <div>📧 Correo PayPal: <b>${configMetodo.correo}</b></div>
        ${configMetodo.link ? `<div>🔗 Enlace directo: <b>${configMetodo.link}</b></div>` : ''}
        <div style="font-size:11px;color:#f39c12;margin-top:4px;">⚠️ El cliente cubre la comisión de PayPal (~5.4% + $0.30 USD) para recibir el monto neto.</div>
      `;
      }

      let camposDinamicosHTML = '';
      if (metodoSeleccionado === 'pagoMovil') {
        camposDinamicosHTML = `
        <label style="font-size:11px;color:#888;">Tu Banco Emisor:</label>
        <input type="text" id="rep-banco-emisor" placeholder="ej. Banesco, Mercantil, Venezuela">
        <label style="font-size:11px;color:#888;">Teléfono desde el que pagaste:</label>
        <input type="text" id="rep-telefono-emisor" placeholder="ej. 0414-1234567">
        <label style="font-size:11px;color:#888;">Monto pagado en Bolívares (Bs) o equivalente USD:</label>
        <input type="text" id="rep-monto" value="${defMonto} USD" placeholder="ej. 1.850 Bs o 15 USD">
      `;
      } else if (metodoSeleccionado === 'binance') {
        camposDinamicosHTML = `
        <label style="font-size:11px;color:#888;">Tu Nickname / Pay ID o Correo Binance:</label>
        <input type="text" id="rep-binance-id" placeholder="ej. MiUsuario / 12345678">
        <label style="font-size:11px;color:#888;">Monto enviado en USDT:</label>
        <input type="number" id="rep-monto" value="${defMonto}" placeholder="ej. 15.00" step="0.01">
      `;
      } else if (metodoSeleccionado === 'zelle') {
        camposDinamicosHTML = `
        <label style="font-size:11px;color:#888;">Nombre del Titular de la Cuenta Zelle Emisora:</label>
        <input type="text" id="rep-zelle-titular" placeholder="ej. Carlos Pérez">
        <label style="font-size:11px;color:#888;">Monto enviado en USD:</label>
        <input type="number" id="rep-monto" value="${defMonto}" placeholder="ej. 15.00" step="0.01">
      `;
      } else if (metodoSeleccionado === 'airtm' || metodoSeleccionado === 'zinli') {
        camposDinamicosHTML = `
        <label style="font-size:11px;color:#888;">Tu Correo de ${configMetodo.nombre || metodoSeleccionado}:</label>
        <input type="text" id="rep-email-emisor" placeholder="ej. mi-correo@gmail.com">
        <label style="font-size:11px;color:#888;">Monto enviado en USD:</label>
        <input type="number" id="rep-monto" value="${defMonto}" placeholder="ej. 15.00" step="0.01">
      `;
      } else if (metodoSeleccionado === 'paypal') {
        camposDinamicosHTML = `
        <label style="font-size:11px;color:#888;">Tu Correo PayPal:</label>
        <input type="text" id="rep-paypal-email" placeholder="ej. mi-paypal@gmail.com">
        <label style="font-size:11px;color:#888;">Monto Neto Enviado en USD:</label>
        <input type="number" id="rep-monto" value="${defMonto}" placeholder="ej. 15.00" step="0.01" oninput="window._calcularComisionPayPal(this.value)">
        <div id="rep-paypal-calc-info" style="font-size:11px;color:var(--oro);margin:4px 0 8px;"></div>
      `;
      }

      modalContent.innerHTML = `
      <div class="modal-title">💳 REPORTAR PAGO DE MEMBRESÍA</div>

      <!-- SELECTOR INTERACTIVO DE PLAN Y CICLO -->
      <div style="background:rgba(212,175,55,0.08);border:1.5px solid var(--oro);border-radius:10px;padding:12px;margin-bottom:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px;">
          <label style="font-size:12px;color:var(--oro);font-weight:900;text-transform:uppercase;letter-spacing:0.5px;">
            📋 1. SELECCIONA EL PLAN QUE DESEAS PAGAR:
          </label>
          <button type="button" onclick="window._mostrarModalTablaPlanes && window._mostrarModalTablaPlanes('${cicloSeleccionado}')" style="background:none;border:none;color:var(--oro);text-decoration:underline;cursor:pointer;font-size:11px;font-weight:700;">
            📊 Ver Tabla de Tarifas Completa
          </button>
        </div>

        <select id="rep-select-plan-dts" style="width:100%;padding:10px;background:#181818;border:1px solid #444;color:#fff;border-radius:8px;font-size:13px;font-weight:700;cursor:pointer;margin-bottom:10px;">
          ${TABLA_SAAS_PLANES.map(p => `
            <option value="${p.dts}" ${p.dts === planDtsSeleccionado ? 'selected' : ''}>
              ${p.dts} DT${p.dts > 1 ? 's' : ''} — ${p.nombre} (${cicloSeleccionado === 'anual' ? '$' + p.anual + ' USD/año' : '$' + p.mensual + ' USD/mes'})
            </option>
          `).join('')}
        </select>

        <!-- FRECUENCIA DE FACTURACIÓN -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button type="button" id="rep-btn-mensual" style="padding:8px 10px;border-radius:8px;font-size:11px;font-weight:800;cursor:pointer;border:1.5px solid ${cicloSeleccionado === 'mensual' ? 'var(--oro)' : '#333'};background:${cicloSeleccionado === 'mensual' ? 'rgba(212,175,55,0.22)' : '#1a1a1a'};color:${cicloSeleccionado === 'mensual' ? 'var(--oro)' : '#aaa'};transition:all 0.2s;">
            📅 Mensual<br><span style="font-size:14px;color:#fff;font-weight:900;">$${planActual.mensual} USD</span>
          </button>
          <button type="button" id="rep-btn-anual" style="padding:8px 10px;border-radius:8px;font-size:11px;font-weight:800;cursor:pointer;border:1.5px solid ${cicloSeleccionado === 'anual' ? '#2ecc71' : '#333'};background:${cicloSeleccionado === 'anual' ? 'rgba(46,204,113,0.22)' : '#1a1a1a'};color:${cicloSeleccionado === 'anual' ? '#2ecc71' : '#aaa'};transition:all 0.2s;">
            ⭐ Anual (2 meses gratis)<br><span style="font-size:14px;color:#2ecc71;font-weight:900;">$${planActual.anual} USD</span>
          </button>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;padding-top:8px;border-top:1px dashed rgba(255,255,255,0.1);font-size:11px;color:#aaa;flex-wrap:wrap;gap:6px;">
          <span>⚡ Costo por DT: <b style="color:#fff;">$${planActual.costoRealDtMes.toFixed(2)}/mes</b></span>
          <span>🛡️ Panel Admin: <b style="color:${planActual.panelAdmin ? '#2ecc71' : '#e74c3c'};">${planActual.panelAdmin ? '✅ Incluido' : '❌ No'}</b></span>
          <span style="color:var(--oro);font-weight:800;">Total a reportar: $${precioPlan} USD</span>
        </div>
      </div>

      <!-- SELECTOR DE PASARELA -->
      <div style="margin-bottom:14px;">
        <label style="font-size:12px;color:var(--oro);font-weight:800;display:block;margin-bottom:6px;">
          💳 2. Selecciona tu Método de Pago:
        </label>
        <select id="rep-select-metodo" style="width:100%;padding:10px;background:#181818;border:1px solid var(--oro);color:#fff;border-radius:8px;font-size:13px;font-weight:700;cursor:pointer;">
          ${pasarelasActivas.map(([key, val]) => `
            <option value="${key}" ${key === metodoSeleccionado ? 'selected' : ''}>${val.nombre || key}</option>
          `).join('')}
        </select>
      </div>

      <!-- CAJA DE DATOS DE RECEPCIÓN DEL ADMIN -->
      <div style="background:#111;border:1px solid #333;border-radius:10px;padding:12px;margin-bottom:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span style="font-size:11px;color:var(--oro);font-weight:800;text-transform:uppercase;">Datos para transferir:</span>
          <button id="btn-copiar-datos-pago" class="btn btn-gold" style="font-size:11px;padding:4px 10px;font-weight:800;">
            📋 Copiar Datos
          </button>
        </div>
        <div style="font-size:12px;color:#eee;line-height:1.6;">
          ${datosHTML}
        </div>
        ${configMetodo.instrucciones ? `<div style="font-size:11px;color:#888;margin-top:8px;border-top:1px dashed #333;padding-top:6px;">ℹ️ ${configMetodo.instrucciones}</div>` : ''}
      </div>

      <!-- CAMPOS DINÁMICOS SEGÚN EL MÉTODO -->
      <div style="margin-bottom:12px;">
        ${camposDinamicosHTML}

        <!-- CAMPO OBLIGATORIO: ÚLTIMOS 4 DÍGITOS DE LA REFERENCIA -->
        <label style="font-size:12px;color:var(--oro);font-weight:900;display:block;margin-top:10px;margin-bottom:4px;">
          🔢 ÚLTIMOS 4 DÍGITOS DE LA REFERENCIA O TRANSACCIÓN:
        </label>
        <input type="text" id="rep-ref-4" maxlength="4" placeholder="ej. 4892" style="font-family:monospace;font-size:22px;letter-spacing:6px;text-align:center;padding:10px;background:#181818;border:2px solid var(--oro);color:#fff;font-weight:900;">
      </div>

      <!-- SUBIR FOTO DEL COMPROBANTE -->
      <div style="margin-bottom:16px;">
        <label style="font-size:11px;color:#888;display:block;margin-bottom:4px;">📎 Comprobante o Captura (Opcional):</label>
        <input type="file" id="rep-comprobante-file" accept="image/*" style="display:none;">
        <div onclick="document.getElementById('rep-comprobante-file').click()" style="border:1px dashed #444;background:#141414;padding:10px;border-radius:8px;text-align:center;cursor:pointer;">
          <span id="rep-comprobante-label" style="font-size:12px;color:#aaa;">🖼️ Toca aquí para adjuntar screenshot del comprobante</span>
        </div>
      </div>

      <!-- BOTONES DE ACCIÓN -->
      <div style="display:flex;flex-direction:column;gap:8px;">
        <button id="btn-enviar-reporte-pago" class="btn btn-green" style="padding:12px;font-size:14px;font-weight:900;">
          🚀 ENVIAR REPORTE DE PAGO ($${precioPlan} USD)
        </button>
        <button onclick="document.getElementById('modal').style.display='none';document.getElementById('modal-content').className='modal-body';" class="btn btn-gray" style="padding:8px;">
          Cancelar
        </button>
      </div>
    `;

      // Eventos selector de plan interactivo
      document.getElementById('rep-select-plan-dts')?.addEventListener('change', (e) => {
        planDtsSeleccionado = parseInt(e.target.value, 10) || 1;
        const p = obtenerPlanPorDTs(planDtsSeleccionado);
        montoSugerido = (cicloSeleccionado === 'anual' ? p.anual : p.mensual).toFixed(2);
        renderFormularioPago();
      });

      document.getElementById('rep-btn-mensual')?.addEventListener('click', () => {
        cicloSeleccionado = 'mensual';
        const p = obtenerPlanPorDTs(planDtsSeleccionado);
        montoSugerido = p.mensual.toFixed(2);
        renderFormularioPago();
      });

      document.getElementById('rep-btn-anual')?.addEventListener('click', () => {
        cicloSeleccionado = 'anual';
        const p = obtenerPlanPorDTs(planDtsSeleccionado);
        montoSugerido = p.anual.toFixed(2);
        renderFormularioPago();
      });

      // Eventos pasarela
      document.getElementById('rep-select-metodo')?.addEventListener('change', (e) => {
        metodoSeleccionado = e.target.value;
        renderFormularioPago();
      });

      document.getElementById('btn-copiar-datos-pago')?.addEventListener('click', () => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(textoCopiar).then(() => {
            mostrarToastRapido('Copiado', 'Datos de pago copiados al portapapeles.', true);
          });
        }
      });

      document.getElementById('rep-comprobante-file')?.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (file) {
          const label = document.getElementById('rep-comprobante-label');
          if (label) label.innerHTML = `⏳ Comprimiendo comprobante...`;
          try {
            const resized = await resizarImagen(file, 800);
            const reader = new FileReader();
            reader.onload = (ev) => {
              screenshotBase64 = ev.target.result;
              if (label) label.innerHTML = `✅ <span style="color:#2ecc71;font-weight:bold;">${file.name}</span> adjunto exitosamente`;
            };
            reader.readAsDataURL(resized);
          } catch (err) {
            const reader = new FileReader();
            reader.onload = (ev) => {
              screenshotBase64 = ev.target.result;
              if (label) label.innerHTML = `✅ <span style="color:#2ecc71;font-weight:bold;">${file.name}</span> adjunto exitosamente`;
            };
            reader.readAsDataURL(file);
          }
        }
      });

      document.getElementById('btn-enviar-reporte-pago')?.addEventListener('click', async () => {
        const refVal = document.getElementById('rep-ref-4')?.value.trim();
        const montoVal = document.getElementById('rep-monto')?.value.trim();

        if (!refVal || refVal.length !== 4) {
          return mostrarNotificacionApp('Referencia Inválida', 'Por favor ingresa exactamente los últimos 4 dígitos de la referencia bancaria o ID de transacción.', false);
        }

        const btnSubmit = document.getElementById('btn-enviar-reporte-pago');
        if (btnSubmit) {
          btnSubmit.disabled = true;
          btnSubmit.textContent = '⏳ Enviando reporte...';
        }

        try {
          const userUid = (auth && auth.currentUser && auth.currentUser.uid) ? auth.currentUser.uid : (perfil.email || 'club');
          const pagoId = `pago_${Date.now()}`;
          const planFinal = obtenerPlanPorDTs(planDtsSeleccionado);
          const montoFinal = montoVal || precioPlan;

          const payloadPago = {
            id: pagoId,
            clubId: userUid,
            clubNombre: perfil.club || 'Club Registrado',
            clubEmail: perfil.email || '',
            clubWhatsapp: perfil.whatsapp || '',
            plan: planFinal.nombre,
            dts: planFinal.dts,
            ciclo: cicloSeleccionado.toUpperCase(),
            metodo: configMetodo.nombre || metodoSeleccionado,
            monto: montoFinal,
            moneda: configMetodo.moneda || 'USD',
            referencia: refVal,
            comprobanteUrl: screenshotBase64 || '',
            fechaReporte: new Date().toISOString(),
            estado: 'PENDIENTE',
            createdAt: new Date().toISOString()
          };

          await setDoc(doc(db, 'pagos_reportados', pagoId), payloadPago);

          // Actualizar estado del club en memoria y nube a EN_REVISION
          perfil.estadoCuenta = 'EN_REVISION';
          autoSaveLocal();
          await guardarFirebase();

          modal.style.display = 'none';

          mostrarConfirmacionApp(
            '¡Reporte Enviado!',
            `Tu pago para el ${planFinal.nombre} (${planFinal.dts} DT${planFinal.dts > 1 ? 's' : ''} - Ciclo ${cicloSeleccionado.toUpperCase()}) por un monto de $${montoFinal} USD con referencia final ...${refVal} ha sido reportado exitosamente. En breve el Administrador verificará tu transacción y activará tu membresía. ¿Deseas notificarlo por WhatsApp ahora?`,
            () => {
              const msg = encodeURIComponent(`Hola, acabo de reportar mi pago en 11FUT MANAGER (${payloadPago.metodo}, Monto: ${payloadPago.monto}, Plan: ${planFinal.nombre} ${cicloSeleccionado.toUpperCase()}, Ref: ...${refVal}). Mi club es ${perfil.club}.`);
              window.open(`https://wa.me/584141401560?text=${msg}`, '_blank');
            }
          );

        } catch (err) {
          console.error('Error reportando pago:', err);
          mostrarNotificacionApp('Error', 'No se pudo enviar el reporte de pago: ' + err.message, false);
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.textContent = `🚀 ENVIAR REPORTE DE PAGO ($${precioPlan} USD)`;
          }
        }
      });
    }

    window._calcularComisionPayPal = (montoNeto) => {
      const net = parseFloat(montoNeto) || 0;
      const calcInfo = document.getElementById('rep-paypal-calc-info');
      if (!calcInfo) return;
      if (net <= 0) {
        calcInfo.textContent = '';
        return;
      }
      const comPct = currentPaymentConfig.paypal?.comisionPorcentaje || 5.4;
      const comFija = currentPaymentConfig.paypal?.comisionFija || 0.30;
      const bruto = (net + comFija) / (1 - comPct / 100);
      calcInfo.innerHTML = `💡 Para recibir <b>$${net.toFixed(2)} netos</b>, debes transferir <b>$${bruto.toFixed(2)} USD</b> brutos por PayPal.`;
    };

    renderFormularioPago();
  } catch (err) {
    console.error('Error al abrir modal de pago:', err);
    modalContent.innerHTML = `
      <div class="modal-title">💳 MÉTODOS DE PAGO</div>
      <div class="card" style="text-align:center;padding:24px;">
        <div style="font-size:32px;margin-bottom:8px;">⚠️</div>
        <div style="font-size:14px;color:#fff;font-weight:700;">No se pudieron consultar las pasarelas</div>
        <div style="font-size:12px;color:#aaa;margin:10px 0 16px;">${err.message || 'Error de conexión'}</div>
        <button onclick="document.getElementById('modal').style.display='none';document.getElementById('modal-content').className='modal-body';" class="btn btn-gray" style="width:100%;">Cerrar</button>
      </div>
    `;
  }
}

window._abrirModalReportarPago = abrirModalReportarPago;

// ══════════════════════════════════════════════════════════════════════════
// CONFIGURACIÓN DE PLANTILLA PREDETERMINADA DE CONVOCATORIA (WHATSAPP)
// ══════════════════════════════════════════════════════════════════════════
function _escaparYFormatearNegritaWA(texto) {
  const safe = String(texto || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return safe.replace(/\*([^*\n]+)\*/g, '<strong>$1</strong>');
}

export function renderPlantillaConvocatoriaConfigUI(scopeForzado = '') {
  const scopeSelect = document.getElementById('cfg-conv-scope');
  const txtArea = document.getElementById('cfg-convocatoria-template');
  if (!scopeSelect || !txtArea) return;

  const prevScope = scopeForzado || scopeSelect.value || '__club__';
  const cats = Array.isArray(perfil.categorias) && perfil.categorias.length
    ? perfil.categorias
    : Object.keys(categoriasData || {});

  let optsHtml = `<option value="__club__" ${prevScope === '__club__' ? 'selected' : ''}>🌐 General para todo el Club (Predeterminado)</option>`;
  cats.forEach(c => {
    const val = `cat:${c}`;
    const tienePropia = Boolean(categoriasData[c] && categoriasData[c].plantillaConvocatoria && categoriasData[c].plantillaConvocatoria.trim());
    optsHtml += `<option value="${val}" ${prevScope === val ? 'selected' : ''}>⚽ Categoría ${c}${tienePropia ? ' (Personalizada ⭐)' : ''}</option>`;
  });
  scopeSelect.innerHTML = optsHtml;

  const activeScope = scopeSelect.value || '__club__';
  _cargarTextoPlantillaSegunScope(activeScope);
}

function _cargarTextoPlantillaSegunScope(scope) {
  const txtArea = document.getElementById('cfg-convocatoria-template');
  const hintEl = document.getElementById('cfg-conv-scope-hint');
  if (!txtArea) return;

  if (scope && scope.startsWith('cat:')) {
    const cat = scope.slice(4);
    const propia = categoriasData[cat]?.plantillaConvocatoria || '';
    if (propia.trim()) {
      txtArea.value = propia;
      if (hintEl) {
        hintEl.innerHTML = `⭐ Esta categoría usa un formato propio exclusivo. <button type="button" onclick="window._usarPlantillaClubEnCategoria('${cat.replace(/'/g, "\\'")}')" style="background:none;border:none;color:var(--oro);text-decoration:underline;cursor:pointer;font-size:10.5px;padding:0;margin-left:4px;">Volver a usar el general del club</button>`;
      }
    } else {
      txtArea.value = perfil.plantillaConvocatoria || DEFAULT_PLANTILLA_CONVOCATORIA;
      if (hintEl) {
        hintEl.textContent = `ℹ️ Actualmente hereda el mensaje general del club. Si lo editas y guardas aquí, solo cambiará para ${cat}.`;
      }
    }
  } else {
    txtArea.value = perfil.plantillaConvocatoria || DEFAULT_PLANTILLA_CONVOCATORIA;
    if (hintEl) {
      hintEl.textContent = '🌐 Se aplicará automáticamente a todas las categorías del club que no tengan un formato exclusivo.';
    }
  }

  actualizarPreviewConvocatoriaConfig();
}

export function actualizarPreviewConvocatoriaConfig() {
  const txtArea = document.getElementById('cfg-convocatoria-template');
  const prevBox = document.getElementById('cfg-convocatoria-preview');
  if (!txtArea || !prevBox) return;

  const scope = document.getElementById('cfg-conv-scope')?.value || '__club__';
  const catEjemplo = (scope && scope.startsWith('cat:')) ? scope.slice(4) : (perfil.categoriaActiva || 'Sub-14');

  const textoEjemplo = aplicarPlantillaConvocatoria(txtArea.value, {
    encabezado: '⚽ CONVOCATORIA OFICIAL',
    club: perfil.club || 'MI CLUB FC',
    categoria: catEjemplo,
    torneo: 'Liga Oficial',
    jornada: 'Jornada 4',
    rival: 'Caracas FC',
    fecha: '28 de Noviembre de 2026',
    hora_cita: '08:30 hs',
    hora_partido: '09:15 hs',
    sede: 'Cancha Principal',
    mapa: 'https://maps.google.com/?q=Estadio',
    uniforme: 'Titular Completo',
    total_convocados: 14,
    convocados: '1. #1 Luis Vega\n2. #4 Dylan Calderas\n3. #9 Emmanuel Martínez\n4. #12 Christopher Moreno',
    titulares: '1. #1 Luis Vega\n2. #4 Dylan Calderas\n3. #9 Emmanuel Martínez',
    suplentes: '1. #12 Christopher Moreno'
  });

  prevBox.innerHTML = _escaparYFormatearNegritaWA(textoEjemplo);
}

export function guardarPlantillaConvocatoriaConfig(silencioso = false) {
  const scope = document.getElementById('cfg-conv-scope')?.value || '__club__';
  const txtArea = document.getElementById('cfg-convocatoria-template');
  if (!txtArea) return;

  const nuevoTexto = txtArea.value.trim() || DEFAULT_PLANTILLA_CONVOCATORIA;

  if (scope && scope.startsWith('cat:')) {
    const cat = scope.slice(4);
    if (!categoriasData[cat]) {
      categoriasData[cat] = { plantel: JSON.parse(JSON.stringify(DEFAULT_PLANTEL)), stats: {}, historial: [], juegosProgramados: [] };
    }
    categoriasData[cat].plantillaConvocatoria = nuevoTexto;
  } else {
    perfil.plantillaConvocatoria = nuevoTexto;
  }

  autoSaveLocal();
  guardarFirebase();
  renderPlantillaConvocatoriaConfigUI(scope);

  if (!silencioso) {
    mostrarNotificacionApp('Mensaje Guardado', '📲 La estructura predeterminada de convocatoria para WhatsApp fue actualizada.');
  }
}

window._cambiarScopePlantillaConvocatoria = (val) => {
  _cargarTextoPlantillaSegunScope(val);
};

window._onInputPlantillaConvocatoria = () => {
  actualizarPreviewConvocatoriaConfig();
};

window._insertarTagConvocatoria = (tag) => {
  const txtArea = document.getElementById('cfg-convocatoria-template');
  if (!txtArea) return;

  const start = typeof txtArea.selectionStart === 'number' ? txtArea.selectionStart : txtArea.value.length;
  const end = typeof txtArea.selectionEnd === 'number' ? txtArea.selectionEnd : txtArea.value.length;
  const before = txtArea.value.slice(0, start);
  const after = txtArea.value.slice(end);

  txtArea.value = before + tag + after;
  const nextPos = start + tag.length;
  txtArea.focus();
  try {
    txtArea.setSelectionRange(nextPos, nextPos);
  } catch (e) { }

  actualizarPreviewConvocatoriaConfig();
};

window._guardarPlantillaConvocatoriaConfig = () => guardarPlantillaConvocatoriaConfig(false);

window._restaurarPlantillaConvocatoriaDefault = () => {
  const scope = document.getElementById('cfg-conv-scope')?.value || '__club__';
  const txtArea = document.getElementById('cfg-convocatoria-template');
  if (txtArea) txtArea.value = DEFAULT_PLANTILLA_CONVOCATORIA;

  if (scope && scope.startsWith('cat:')) {
    const cat = scope.slice(4);
    if (categoriasData[cat]) {
      delete categoriasData[cat].plantillaConvocatoria;
    }
  } else {
    perfil.plantillaConvocatoria = DEFAULT_PLANTILLA_CONVOCATORIA;
  }

  autoSaveLocal();
  guardarFirebase();
  renderPlantillaConvocatoriaConfigUI(scope);
  mostrarToastRapido('Mensaje Restaurado', '🔄 Se restauró la estructura original de convocatoria.');
};

window._usarPlantillaClubEnCategoria = (cat) => {
  if (categoriasData[cat]) {
    delete categoriasData[cat].plantillaConvocatoria;
  }
  autoSaveLocal();
  guardarFirebase();
  renderPlantillaConvocatoriaConfigUI(`cat:${cat}`);
  mostrarToastRapido('Heredando del Club', `🌐 ${cat} ahora usa la plantilla general del club.`);
};








// ══════════════════════════════════════════════════════════════════════════
// FOTO DE PERFIL INDIVIDUAL VS LOGO PREDETERMINADO DEL CLUB
// ══════════════════════════════════════════════════════════════════════════
window._subirFotoPerfilIndividual = async (profId, inputEl) => {
  const file = inputEl?.files?.[0];
  if (!file || !Array.isArray(perfil.profiles)) return;

  const prof = perfil.profiles.find(p => p.id === profId);
  if (!prof) return;

  const overlay = document.getElementById('upload-overlay');
  if (overlay) overlay.style.display = 'flex';

  try {
    const compressed = await resizarImagenPNG(file, 220);
    let finalUrl = compressed || '';
    try {
      const cloudUrl = await subirImagenCloudinary(file, 'perfil_dt_' + profId + '_' + Date.now());
      if (cloudUrl && cloudUrl.startsWith('http')) {
        finalUrl = cloudUrl;
      }
    } catch (errCloud) { }

    if (finalUrl) {
      prof.avatarPersonalizado = true;
      prof.avatarCustom = finalUrl;
      prof.avatar = finalUrl;

      if (currentProfile && currentProfile.id === prof.id) {
        currentProfile.avatarPersonalizado = true;
        currentProfile.avatarCustom = finalUrl;
        currentProfile.avatar = finalUrl;
      }

      aplicarPerfil();
      renderPerfilesPinsUI();
      autoSaveLocal();
      await guardarFirebase();
      mostrarToastRapido('Foto de Perfil Actualizada', `📷 Se guardó la foto personalizada para ${prof.nombre || 'el perfil'}.`);
    }
  } catch (err) {
    mostrarNotificacionApp('Error de Imagen', 'No se pudo cargar la foto seleccionada.', false);
  } finally {
    if (overlay) overlay.style.display = 'none';
    if (inputEl) inputEl.value = '';
  }
};

window._usarLogoClubEnPerfil = async (profId) => {
  if (!Array.isArray(perfil.profiles)) return;
  const prof = perfil.profiles.find(p => p.id === profId);
  if (!prof) return;

  prof.avatarPersonalizado = false;
  delete prof.avatarCustom;
  prof.avatar = perfil.logo || DEFAULT_LOGO;

  if (currentProfile && currentProfile.id === prof.id) {
    currentProfile.avatarPersonalizado = false;
    delete currentProfile.avatarCustom;
    currentProfile.avatar = prof.avatar;
  }

  aplicarPerfil();
  renderPerfilesPinsUI();
  autoSaveLocal();
  await guardarFirebase();
  mostrarToastRapido('Logo del Club Aplicado', `🏅 ${prof.nombre || 'El perfil'} ahora utiliza siempre el logo predeterminado del club.`);
};

window._cerrarSesionCompleta = cerrarSesion;

export function renderBiometricConfigUI() {
  const badge = document.getElementById('cfg-bio-status-badge');
  const desc = document.getElementById('cfg-bio-desc');
  const btnLink = document.getElementById('btn-cfg-link-bio');
  const btnUnlink = document.getElementById('btn-cfg-unlink-bio');
  const passWrap = document.getElementById('cfg-bio-pass-wrap');
  if (!badge || !btnLink || !btnUnlink) return;

  if (!isBiometricSupported()) {
    badge.textContent = 'No compatible';
    badge.style.background = 'rgba(231,76,60,0.16)';
    badge.style.color = '#e74c3c';
    if (desc) desc.textContent = 'Este navegador o dispositivo no dispone de sensor biométrico compatible (WebAuthn).';
    btnLink.style.display = 'none';
    btnUnlink.style.display = 'none';
    if (passWrap) passWrap.style.display = 'none';
    return;
  }

  const uid = (auth && auth.currentUser && auth.currentUser.uid) ? auth.currentUser.uid : null;
  const linked = getBiometricLinkedAccount(uid);

  if (linked) {
    badge.textContent = '✅ Vinculado';
    badge.style.background = 'rgba(46,204,113,0.18)';
    badge.style.color = '#2ecc71';
    const mailTxt = linked.email || perfil.email || 'tu cuenta';
    if (desc) desc.innerHTML = `Huella / Face ID activa en este dispositivo para iniciar sesión en <strong style="color:#fff;">${mailTxt}</strong>. <em>No se solicita en los PINs de perfiles.</em>`;
    btnLink.textContent = '🔄 RE-VINCULAR HUELLA / FACE ID';
    btnLink.style.display = 'inline-flex';
    btnLink.style.justifyContent = 'center';
    btnUnlink.style.display = 'inline-flex';
    btnUnlink.style.justifyContent = 'center';
    if (passWrap) passWrap.style.display = 'none';
  } else {
    badge.textContent = 'No vinculado';
    badge.style.background = 'rgba(255,255,255,0.08)';
    badge.style.color = '#aaa';
    if (desc) desc.textContent = 'Vincula tu huella o Face ID únicamente para iniciar sesión en la cuenta. No se pedirá en las claves de perfiles.';
    btnLink.textContent = '🫆 VINCULAR HUELLA / FACE ID';
    btnLink.style.display = 'inline-flex';
    btnLink.style.justifyContent = 'center';
    btnUnlink.style.display = 'none';
  }
}

window._vincularBiometriaDesdeConfig = async () => {
  if (!isBiometricSupported()) {
    return mostrarNotificacionApp('Biometría No Disponible', 'Este dispositivo o navegador no soporta autenticación biométrica (WebAuthn).', false);
  }
  const user = auth && auth.currentUser ? auth.currentUser : null;
  const uid = user ? user.uid : 'default_user';
  const emailCuenta = ((user && user.email) || perfil.email || '').trim();

  const transient = typeof window._getTransientBioCreds === 'function' ? window._getTransientBioCreds() : null;
  let secretToBind = (transient && transient.secret && (!transient.email || transient.email.toLowerCase() === emailCuenta.toLowerCase()))
    ? transient.secret
    : '';

  const passWrap = document.getElementById('cfg-bio-pass-wrap');
  const passInput = document.getElementById('cfg-bio-account-pass');

  if (!secretToBind) {
    const typedPass = passInput ? passInput.value.trim() : '';
    if (!typedPass) {
      if (passWrap) passWrap.style.display = 'block';
      if (passInput) passInput.focus();
      return mostrarToastRapido('Confirmar Contraseña', 'Ingresa la contraseña de tu cuenta para vincular la huella o Face ID.', true);
    }
    if (emailCuenta) {
      try {
        await signInWithEmailAndPassword(auth, emailCuenta, typedPass);
      } catch (_authErr) {
        return mostrarNotificacionApp('Contraseña Incorrecta', 'La contraseña ingresada no coincide con la de tu cuenta.', false);
      }
    }
    secretToBind = typedPass;
  }

  try {
    const ok = await registerBiometric(uid, { email: emailCuenta, secret: secretToBind });
    if (ok) {
      if (passInput) passInput.value = '';
      if (passWrap) passWrap.style.display = 'none';
      renderBiometricConfigUI();
      if (typeof window._actualizarIndicadorBiometriaLogin === 'function') {
        window._actualizarIndicadorBiometriaLogin();
      }
      mostrarNotificacionApp('Biometría Vinculada', '✅ Podrás iniciar sesión con tu huella o Face ID desde la pantalla de ingreso.', true);
    }
  } catch (err) {
    mostrarNotificacionApp('Aviso de Biometría', err.message || 'No se completó el registro biométrico.', false);
  }
};

window._desvincularBiometriaDesdeConfig = () => {
  const uid = (auth && auth.currentUser && auth.currentUser.uid) ? auth.currentUser.uid : null;
  unlinkBiometric(uid);
  renderBiometricConfigUI();
  if (typeof window._actualizarIndicadorBiometriaLogin === 'function') {
    window._actualizarIndicadorBiometriaLogin();
  }
  mostrarToastRapido('Biometría Desvinculada', 'Se eliminó el enlace biométrico de este dispositivo.', true);
};
