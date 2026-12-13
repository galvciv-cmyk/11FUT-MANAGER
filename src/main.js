import "./styles/main.css";
import { isSuperAdmin, SUPER_ADMIN_EMAIL, perfil, setPinHash, setUserEmail, setCategoriaActiva, autoSaveLocal, historial, categoriasData, autoLoadLocal, plantel, isPublicViewActive, setPublicViewActive, DEFAULT_PLANTEL, updatePerfil, updateCategoriasData, asegurarPerfilFisioterapia, tienePlanFisioterapia } from "./modules/state.js";

import { auth, hashPin, cargarFirebase, guardarFirebase, cargarFirebasePublico, limpiarDocumentosObsoletosFirebase, db, useEmulator } from "./services/firebase.js";
import { setDoc, doc, onSnapshot } from "firebase/firestore";
import { cargarKits } from "./services/cloudinary.js";
import { actualizarTactica, exportarPNG, compartirTactica, setDrawingMode, setDrawingColor, setLineWidth, setLineDash, agregarMarcador, clearCanvas, toggleFullscreen, salirFullscreenTotal, guardarEsquemaCustom, limpiarCanchaYBanco, setVistaCancha, setModoPizarra, agregarFichaLibre, limpiarFichasLibres, abrirModalSustitucion, ejecutarSustitucion, undoCanvas, grabarPasoAnimacion, reproducirAnimacion, detenerAnimacion, FORMACIONES, getImg } from "./modules/tactics.js";
import { renderStats, guardarStatJugador, cerrarStatModal, renderRankings, renderDashboardColectivo, exportarEstadisticasExcel } from "./modules/stats.js";
import { renderHistorial, formatFecha, renderPartidoCardHTML } from "./modules/history.js";
import "./modules/matchSheetPdf.js";
import { initPlantelUI, aplicarPlantelUI, guardarSquad, descargarPlantilla, descargarPlantillaExcel, exportarPlantelExcel, importarPlantelArchivo, importarCSV, exportarPDF, eliminarListadoPlantel } from "./modules/squad.js";
import { buscarMaps, enviarWA, renderTorneosCitacionUI } from "./modules/citacion.js";
import { abrirConfig, cerrarConfig, guardarNombres, guardarKits, guardarLogo, guardarFondo, cambiarPin, resetearStats, borrarHistorial, cerrarSesion, aplicarPerfil, copiarEnlacePublico, agregarNuevaCategoriaConfig, abrirSoporteWhatsApp, abrirOnboardingWizard, siguientePasoWizard, anteriorPasoWizard, finalizarOnboardingWizard, renderEsquemaPredeterminadoUI, guardarEsquemaPredeterminadoConfig, renderPerfilesPinsUI, guardarPinsConfig, limpiarHistorialNotificaciones, mostrarNotificacionApp, mostrarToastRapido } from "./modules/config.js";


import { renderProfileSelector } from "./modules/profileSelector.js";
import { renderAdminDashboard } from "./modules/adminDashboard.js";
import { renderPhysioPortal } from "./modules/physioPortal.js";
import { renderGkCoachPortal } from "./modules/gkCoachPortal.js";
import { renderSuperAdminDashboard, renderMarquesinasDinamicas } from "./modules/superAdmin.js";
import { currentProfile, setCurrentProfile, getCurrentProfile, esAdminOEntrenadorUnico } from "./modules/state.js";
import { initEntrenamientosUI, renderBibliotecaEjercicios, renderPlannerUI, renderAsistenciaUI, renderLesionesUI } from "./modules/training.js";
import { subirImagenCloudinary } from "./services/cloudinary.js";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, onAuthStateChanged, sendEmailVerification, applyActionCode, signOut } from "firebase/auth";
import { registerBiometric, loginBiometric, isBiometricSupported, hasBiometricRegistered, getBiometricLinkedAccount, unlinkBiometric, clearLocalStoragePreservingBiometric } from "./modules/biometric.js";
import { generarFechaVencimientoPrueba } from "./modules/state.js";
import { checkRateLimit, resetRateLimit } from "./utils/rateLimiter.js";
import { abrirFichaJugador, cerrarFichaJugador } from "./modules/playerCard.js";

// ══════════════════════════════════════════
// LISTA NEGRA — DOMINIOS DE EMAIL DESECHABLES
// ══════════════════════════════════════════
const DISPOSABLE_EMAIL_DOMAINS = new Set([
  'mailinator.com', 'guerrillamail.com', 'guerrillamail.net', 'guerrillamail.org',
  '10minutemail.com', '10minutemail.net', 'tempmail.com', 'temp-mail.org',
  'throwam.com', 'yopmail.com', 'yopmail.fr', 'sharklasers.com', 'guerrillamailblock.com',
  'spam4.me', 'trashmail.com', 'trashmail.me', 'trashmail.at', 'trashmail.net',
  'maildrop.cc', 'dispostable.com', 'discard.email', 'fakeinbox.com',
  'mailnesia.com', 'mailnull.com', 'spamcero.com', 'spamspot.com',
  'tempinbox.com', 'mailscrap.com', 'tempr.email', 'emailondeck.com',
  'filzmail.com', 'binkmail.com', 'bobmail.info', 'devnullmail.com',
  'incognitomail.com', 'incognitomail.net', 'spamevader.com', 'mailexpire.com',
  'temporaryemail.net', 'throwaway.email', 'inboxalias.com', 'getairmail.com',
  'mailbucket.org', 'junk1.com', 'meltmail.com', 'mailzilla.org', 'mbx.cc',
  'wegwerfmail.de', 'kurzepost.de', 'maileimer.de', 'inoutmail.de',
  'getonemail.com', 'gowikibooks.com', 'gowikicampus.com', 'gowikifilms.com',
]);

function esDominioDesechable(email) {
  const domain = (email || '').split('@')[1]?.toLowerCase().trim();
  return domain ? DISPOSABLE_EMAIL_DOMAINS.has(domain) : false;
}

// ══════════════════════════════════════════
// PANTALLA: VERIFICACIÓN DE EMAIL
// ══════════════════════════════════════════
const _DEFAULT_LOGO = "https://res.cloudinary.com/djhpfdklk/image/upload/v1785381498/11fut_logo_iqnyxk.png";

function _ocultarTodasLasPantallas() {
  ['login-screen', 'main-app', 'setup-screen', 'public-profile-screen', 'email-verification-screen', 'pending-approval-screen', 'account-cancelled-screen', 'profile-selector-screen', 'modal-onboarding-wizard'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
  const overlay = document.getElementById('profile-selector-overlay');
  if (overlay) overlay.style.display = 'none';
}

let _verifPollTimer = null;
let _pendingPollTimer = null;

export function esEntornoLocal() {
  const host = (typeof window !== 'undefined' && window.location) ? window.location.hostname : '';
  return host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host.startsWith('192.168.') ||
    host.startsWith('10.') ||
    host.startsWith('172.') ||
    host.endsWith('.local') ||
    useEmulator;
}

export async function autoAprobarEnEmuladorLocal(user) {
  if (!user || !user.email) return;
  try {
    const isLocal = esEntornoLocal();
    if (!isLocal) return;

    const resp = await fetch('http://127.0.0.1:9099/emulator/v1/projects/fut-manager-oficial/oobCodes');
    if (resp.ok) {
      const data = await resp.json();
      const currentEmail = user.email.toLowerCase();
      const targetOob = (data.oobCodes || []).reverse().find(o => (o.email || '').toLowerCase() === currentEmail);
      if (targetOob && targetOob.oobCode) {
        await applyActionCode(auth, targetOob.oobCode);
        if (auth.currentUser) await auth.currentUser.reload();
      }
    }
  } catch (e) {
    // Modo silencioso: no interrumpir la experiencia local
  }
}

export function mostrarPantallaVerificacionEmail(user) {
  window.location.hash = '#verificar-email';
  _ocultarTodasLasPantallas();
  if (_pendingPollTimer) clearInterval(_pendingPollTimer);
  if (_verifPollTimer) clearInterval(_verifPollTimer);

  let screen = document.getElementById('email-verification-screen');
  if (!screen) {
    screen = document.createElement('div');
    screen.id = 'email-verification-screen';
    document.body.appendChild(screen);
  }
  screen.style.cssText = 'position:fixed;inset:0;background:#050505;z-index:9998;display:flex;align-items:center;justify-content:center;padding:20px;overflow-y:auto;';

  const emailMostrar = user?.email || auth?.currentUser?.email || '';

  screen.innerHTML = `
    <div style="text-align:center;max-width:480px;width:100%;animation:fadeIn 0.5s ease;padding:20px 0;">
      <img src="${_DEFAULT_LOGO}" style="height:60px;margin-bottom:24px;filter:drop-shadow(0 0 14px rgba(212,175,55,0.45));" onerror="this.style.display='none'">
      <div style="font-size:58px;margin-bottom:14px;">📧</div>
      <h1 style="font-family:'Barlow Condensed',sans-serif;font-size:24px;color:#fff;margin:0 0 10px;letter-spacing:1px;">VERIFICA TU CORREO ELECTRÓNICO</h1>
      <div style="font-size:13px;color:#aaa;margin-bottom:6px;">Te enviamos un enlace de confirmación a:</div>
      <div style="font-size:16px;font-weight:900;color:var(--oro);margin-bottom:16px;word-break:break-all;">${emailMostrar}</div>
      
      <!-- ALERTA DESTACADA DE SPAM -->
      <div style="background:rgba(230,126,34,0.15);border:1px solid rgba(230,126,34,0.4);border-radius:10px;padding:12px 14px;margin-bottom:18px;font-size:12px;color:#f39c12;line-height:1.6;text-align:left;">
        ⚠️ <strong>¿No ves el correo en tu bandeja de entrada?</strong><br>
        Revisa obligatoriamente tu carpeta de <strong>Spam / Correo No Deseado</strong>. En ocasiones los servicios de correo mueven el mensaje de activación allí.
      </div>

      <div style="background:rgba(212,175,55,0.07);border:1px solid rgba(212,175,55,0.22);border-radius:10px;padding:14px 16px;margin-bottom:22px;font-size:12px;color:#ccc;line-height:1.7;text-align:left;">
        📌 <strong>Pasos rápidos:</strong><br>
        1. Abre el correo y haz clic en el enlace <strong>"Verificar correo"</strong>.<br>
        2. Regresa a esta pantalla y pulsa el botón <strong>"Ya verifiqué"</strong> (o entrará automáticamente al detectarlo).
      </div>

      <div style="display:flex;flex-direction:column;gap:10px;">
        <button id="btn-check-verificacion" style="background:linear-gradient(135deg,var(--oro),#b8960c);border:none;color:#000;padding:14px;border-radius:10px;font-family:'Barlow Condensed',sans-serif;font-size:15px;font-weight:900;cursor:pointer;letter-spacing:0.5px;">✅ YA VERIFIQUÉ — CONTINUAR</button>
        <button id="btn-reenviar-verificacion" style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.14);color:#ccc;padding:11px;border-radius:8px;font-size:13px;cursor:pointer;">📧 Reenviar correo de verificación</button>
        <button id="btn-logout-verificacion" style="background:rgba(231,76,60,0.1);border:1px solid rgba(231,76,60,0.3);color:#e74c3c;padding:10px;border-radius:8px;font-size:12px;cursor:pointer;">🚪 Cerrar sesión</button>
      </div>
      <div id="verif-status-msg" style="font-size:12px;color:#aaa;margin-top:14px;min-height:18px;"></div>
    </div>
  `;

  const verificarEstadoLocal = async (manualClick = false) => {
    const msg = document.getElementById('verif-status-msg');
    const btnCheck = document.getElementById('btn-check-verificacion');
    if (manualClick && btnCheck) btnCheck.textContent = '⏳ Comprobando con Google...';

    try {
      if (auth && auth.currentUser) {
        await auth.currentUser.reload();
      }
      if (auth?.currentUser?.emailVerified) {
        if (_verifPollTimer) clearInterval(_verifPollTimer);
        if (msg) {
          msg.innerHTML = '<span style="color:#2ecc71;font-weight:bold;">✅ ¡Correo verificado exitosamente! Cargando tu club...</span>';
        }
        setTimeout(async () => {
          screen.style.display = 'none';
          localStorage.setItem('11fut_email_verified', 'true');
          await cargarFirebase();
          const isMaster = isSuperAdmin();

          // ACTIVAR PRUEBA GRATUITA: Cuentas verificadas obtienen 3 días de prueba sin requerir pago
          if ((perfil.estadoCuenta === 'PENDIENTE' || !perfil.estadoCuenta) && !isMaster) {
            perfil.estadoCuenta = 'PRUEBA';
            perfil.fechaVencimiento = generarFechaVencimientoPrueba();
            await guardarFirebase();
          }
          aplicarPerfil();

          if (!perfil.wizardCompletado && !isMaster) {
            abrirOnboardingWizard(true);
          } else {
            renderProfileSelector(handleProfileSelected);
          }
        }, 800);
      } else if (manualClick) {
        if (btnCheck) btnCheck.textContent = '✅ YA VERIFIQUÉ — CONTINUAR';
        if (msg) msg.textContent = '⚠️ Google indica que aún no has hecho clic en el enlace. Revisa tu bandeja de entrada o spam.';
      }
    } catch (e) {
      if (btnCheck) btnCheck.textContent = '✅ YA VERIFIQUÉ — CONTINUAR';
      if (manualClick && msg) msg.textContent = '❌ Error al verificar: ' + e.message;
    }
  };

  document.getElementById('btn-check-verificacion')?.addEventListener('click', async () => {
    await verificarEstadoLocal(true);
  });

  let cooldownReenviar = false;
  document.getElementById('btn-reenviar-verificacion')?.addEventListener('click', async () => {
    const msg = document.getElementById('verif-status-msg');
    const btnReenv = document.getElementById('btn-reenviar-verificacion');
    if (cooldownReenviar) return;

    try {
      if (auth && auth.currentUser) {
        await sendEmailVerification(auth.currentUser);
        if (msg) msg.innerHTML = '<span style="color:#2ecc71;">✅ Correo de verificación reenviado. Revisa tu bandeja y spam.</span>';
        cooldownReenviar = true;
        let segs = 30;
        if (btnReenv) btnReenv.textContent = `⏳ Espera ${segs}s para reenviar`;
        const timerCD = setInterval(() => {
          segs--;
          if (segs <= 0) {
            clearInterval(timerCD);
            cooldownReenviar = false;
            if (btnReenv) btnReenv.textContent = '📧 Reenviar correo de verificación';
          } else if (btnReenv) {
            btnReenv.textContent = `⏳ Espera ${segs}s para reenviar`;
          }
        }, 1000);
      }
    } catch (e) {
      if (msg) msg.textContent = '⚠️ Espera unos momentos antes de solicitar otro correo.';
    }
  });

  document.getElementById('btn-logout-verificacion')?.addEventListener('click', async () => {
    if (_verifPollTimer) clearInterval(_verifPollTimer);
    screen.style.display = 'none';
    try {
      if (auth) await signOut(auth);
    } catch (e) { }
    clearLocalStoragePreservingBiometric();
    sessionStorage.clear();
    window.location.hash = '';
    const loginSc = document.getElementById('login-screen');
    if (loginSc) loginSc.style.display = 'block';
  });

  // Auto-detección en segundo plano cada 4 segundos
  _verifPollTimer = setInterval(() => {
    verificarEstadoLocal(false);
  }, 4000);
}

window._mostrarPantallaVerificacionEmail = mostrarPantallaVerificacionEmail;

// ══════════════════════════════════════════
// PANTALLA: ESPERA APROBACIÓN SUPERADMIN
// ══════════════════════════════════════════
export function mostrarPantallaEsperaAprobacion() {
  window.location.hash = '#pendiente-aprobacion';
  _ocultarTodasLasPantallas();
  if (_verifPollTimer) clearInterval(_verifPollTimer);
  if (_pendingPollTimer) clearInterval(_pendingPollTimer);

  const prev = document.getElementById('email-verification-screen');
  if (prev) prev.style.display = 'none';

  let panel = document.getElementById('pending-approval-screen');
  if (!panel) {
    panel = document.createElement('div');
    panel.id = 'pending-approval-screen';
    document.body.appendChild(panel);
  }
  const esEnRevision = perfil.estadoCuenta === 'EN_REVISION';
  const tituloHeader = esEnRevision ? 'PAGO REPORTADO EN REVISIÓN' : 'CUENTA PENDIENTE DE ACTIVACIÓN';
  const descHeader = esEnRevision
    ? `Tu reporte de pago fue recibido exitosamente ✅<br>El Administrador está conciliando los últimos 4 dígitos y activará tu cuenta en breve.`
    : `Tu correo fue verificado exitosamente ✅<br>El equipo de <strong style="color:var(--oro)">11FUT MANAGER</strong> revisará tu solicitud.<br>Recibirás confirmación por <strong>WhatsApp</strong> cuando tu período de prueba sea activado.`;

  panel.style.cssText = 'position:fixed;inset:0;background:#050505;z-index:9998;display:flex;align-items:center;justify-content:center;padding:20px;overflow-y:auto;';
  panel.innerHTML = `
    <div style="text-align:center;max-width:480px;width:100%;animation:fadeIn 0.5s ease;padding:20px 0;">
      <img src="${_DEFAULT_LOGO}" style="height:60px;margin-bottom:24px;filter:drop-shadow(0 0 14px rgba(212,175,55,0.45));" onerror="this.style.display='none'">
      <div style="width:70px;height:70px;border-radius:50%;background:rgba(212,175,55,0.12);border:1px solid rgba(212,175,55,0.4);display:flex;align-items:center;justify-content:center;color:var(--oro);margin:0 auto 16px;box-shadow:0 0 20px rgba(212,175,55,0.2);">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
      </div>
      <h1 style="font-family:'Barlow Condensed',sans-serif;font-size:24px;color:#fff;margin:0 0 12px;letter-spacing:1px;">${tituloHeader}</h1>
      <div style="font-size:13px;color:#aaa;margin-bottom:18px;line-height:1.7;">
        ${descHeader}
      </div>
      <div style="background:#0d0d0d;border:1px solid rgba(212,175,55,0.22);border-radius:10px;padding:14px 16px;margin-bottom:22px;font-size:12px;color:#ccc;line-height:1.7;text-align:left;">
        ⚽ <strong style="color:var(--oro)">¿Por qué revisamos tu cuenta?</strong><br>
        Para garantizar que cada club que acceda a 11FUT MANAGER sea auténtico y pueda recibir el mejor soporte y experiencia personalizada.
      </div>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <button id="btn-actualizar-estado" style="background:linear-gradient(135deg,var(--oro),#b8960c);border:none;color:#000;padding:14px;border-radius:10px;font-family:'Barlow Condensed',sans-serif;font-size:15px;font-weight:900;cursor:pointer;">🔄 VERIFICAR ESTADO DE APROBACIÓN</button>
        ${!esEnRevision ? `<button id="btn-reportar-pago-espera" onclick="window._abrirModalReportarPago && window._abrirModalReportarPago()" style="background:linear-gradient(135deg,#00e676,#00b0ff);border:none;color:#000;padding:13px;border-radius:10px;font-family:'Barlow Condensed',sans-serif;font-size:14px;font-weight:900;cursor:pointer;">💳 REPORTAR PAGO / ACTIVACIÓN DIRECTA</button>` : ''}
        <button id="btn-wa-soporte-pendiente" style="background:rgba(37,211,102,0.1);border:1px solid rgba(37,211,102,0.3);color:#25d366;padding:11px;border-radius:8px;font-size:13px;cursor:pointer;">💬 Contactar Soporte por WhatsApp</button>
        <button id="btn-logout-pendiente" style="background:rgba(231,76,60,0.1);border:1px solid rgba(231,76,60,0.3);color:#e74c3c;padding:10px;border-radius:8px;font-size:12px;cursor:pointer;">🚪 Cerrar sesión</button>
      </div>
      <div id="pending-status-msg" style="font-size:12px;color:#aaa;margin-top:14px;min-height:18px;">
        ${esEnRevision ? '<span style="color:var(--oro);font-weight:bold;">⏳ Pago reportado recibido. El Administrador está conciliando tu transacción...</span>' : ''}
      </div>
    </div>
  `;

  const verificarAprobacionServidor = async (mostrarMensaje = false) => {
    const msg = document.getElementById('pending-status-msg');
    const btnAct = document.getElementById('btn-actualizar-estado');
    if (mostrarMensaje && btnAct) btnAct.textContent = '⏳ Consultando servidor...';

    try {
      await cargarFirebase();
      if (perfil.estadoCuenta === 'ACTIVO' || perfil.estadoCuenta === 'PRUEBA') {
        if (_pendingPollTimer) clearInterval(_pendingPollTimer);
        if (msg) msg.innerHTML = '<span style="color:#2ecc71;font-weight:bold;">🎉 ¡Cuenta Aprobada! Iniciando tu club...</span>';
        setTimeout(() => {
          panel.style.display = 'none';
          aplicarPerfil();
          if (perfil.wizardCompletado) {
            renderProfileSelector(handleProfileSelected);
          } else {
            abrirOnboardingWizard(true);
          }
        }, 600);
      } else if (perfil.estadoCuenta === 'EN_REVISION') {
        if (btnAct) btnAct.textContent = '🔄 VERIFICAR ESTADO DE APROBACIÓN';
        if (msg) msg.innerHTML = '<span style="color:var(--oro);font-weight:bold;">⏳ Pago reportado recibido. El Administrador está conciliando tu transacción...</span>';
      } else if (mostrarMensaje) {
        if (btnAct) btnAct.textContent = '🔄 VERIFICAR ESTADO DE APROBACIÓN';
        if (msg) msg.textContent = 'ℹ️ Tu cuenta aún está en revisión por el Administrador. Te notificaremos por WhatsApp.';
      }
    } catch (e) {
      if (btnAct) btnAct.textContent = '🔄 VERIFICAR ESTADO DE APROBACIÓN';
      if (mostrarMensaje && msg) msg.textContent = '❌ Error de conexión: ' + e.message;
    }
  };

  document.getElementById('btn-actualizar-estado')?.addEventListener('click', async () => {
    await verificarAprobacionServidor(true);
  });

  document.getElementById('btn-wa-soporte-pendiente')?.addEventListener('click', () => {
    const emailUser = perfil.email || auth?.currentUser?.email || '';
    const msgWA = encodeURIComponent(`Hola, me registré en 11FUT MANAGER y mi cuenta (${emailUser}) está pendiente de activación. ¿Cuándo será activada mi prueba?`);
    window.open(`https://wa.me/584241895407?text=${msgWA}`, '_blank');
  });

  document.getElementById('btn-logout-pendiente')?.addEventListener('click', async () => {
    if (_pendingPollTimer) clearInterval(_pendingPollTimer);
    panel.style.display = 'none';
    try {
      if (auth) await signOut(auth);
    } catch (e) { }
    clearLocalStoragePreservingBiometric();
    sessionStorage.clear();
    window.location.hash = '';
    const loginSc = document.getElementById('login-screen');
    if (loginSc) loginSc.style.display = 'block';
  });

  // Auto-detección periódica de aprobación en vivo cada 3 segundos
  _pendingPollTimer = setInterval(() => {
    verificarAprobacionServidor(false);
  }, 3000);
}

window._mostrarPantallaEsperaAprobacion = mostrarPantallaEsperaAprobacion;

export function mostrarPantallaCuentaCancelada() {
  _ocultarTodasLasPantallas();
  let overlay = document.getElementById('overlay-cuenta-cancelada');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'overlay-cuenta-cancelada';
    overlay.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;background:rgba(0,0,0,0.96);z-index:999999;display:flex;align-items:center;justify-content:center;padding:20px;';
    overlay.innerHTML = `
      <div style="background:#111;border:2px solid var(--rojo);border-radius:16px;padding:32px 24px;max-width:440px;width:100%;text-align:center;box-shadow:0 0 50px rgba(231,76,60,0.5);">
        <div style="font-size:52px;margin-bottom:12px;">⛔</div>
        <div style="font-family:'Barlow Condensed',sans-serif;font-size:24px;font-weight:900;color:var(--rojo);margin-bottom:12px;letter-spacing:1px;">
          ESTA CUENTA HA SIDO CANCELADA
        </div>
        <p style="font-size:13px;color:#ddd;line-height:1.6;margin-bottom:24px;">
          Tu cuenta ha sido cancelada por la administración de <strong>11FUT MANAGER</strong>.<br>
          Si piensas que se trata de un error, por favor comunícate con el soporte vía WhatsApp.
        </p>
        <div style="display:flex;flex-direction:column;gap:12px;">
          <button id="btn-cancelada-wa" style="background:#25d366;color:#000;border:none;padding:14px;border-radius:10px;font-family:'Barlow Condensed',sans-serif;font-size:16px;font-weight:900;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;">
            💬 Contactar Soporte vía WhatsApp
          </button>
          <button id="btn-cancelada-salir" style="background:rgba(231,76,60,0.15);border:1px solid rgba(231,76,60,0.4);color:#e74c3c;padding:12px;border-radius:10px;font-size:13px;font-weight:800;cursor:pointer;">
            🚪 Salir al Inicio de Sesión
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    document.getElementById('btn-cancelada-wa')?.addEventListener('click', () => {
      const emailUser = perfil.email || (auth?.currentUser?.email) || '';
      const msg = encodeURIComponent(`Hola, mi cuenta en 11FUT MANAGER (${emailUser}) indica que ha sido cancelada. Por favor solicito soporte.`);
      window.open(`https://wa.me/584141401560?text=${msg}`, '_blank');
    });

    document.getElementById('btn-cancelada-salir')?.addEventListener('click', async () => {
      try {
        if (auth) await signOut(auth);
      } catch (e) { }
      clearLocalStoragePreservingBiometric();
      sessionStorage.clear();
      window.location.hash = '';
      window.location.href = window.location.origin + window.location.pathname;
    });
  }

  overlay.style.display = 'flex';
  window.location.hash = '#cuenta-cancelada';
}

window._mostrarPantallaCuentaCancelada = mostrarPantallaCuentaCancelada;

// ══════════════════════════════════════════
// MAPEO DE RUTAS HASH URL (#tactica, #citacion, #profiles, etc.)
// ══════════════════════════════════════════
const TAB_ROUTES = {
  1: 'tactica',
  2: 'convocatoria',
  3: 'plantel',
  4: 'stats',
  5: 'historial',
  6: 'entrenamientos',
  7: 'admin',
  8: 'superadmin',
  9: 'fisioterapia',
  10: 'porteros'
};

const ROUTE_TABS = {
  '#tactica': 1,
  '#convocatoria': 2,
  '#citacion': 2,
  '#plantel': 3,
  '#stats': 4,
  '#historial': 5,
  '#entrenamientos': 6,
  '#admin': 7,
  '#superadmin': 8,
  '#fisioterapia': 9,
  '#porteros': 10,
  '#profiles': 'profiles',
  '#perfiles': 'profiles',
  '#verificar-email': 'verificar-email',
  '#pendiente-aprobacion': 'pendiente-aprobacion',
  '#cuenta-cancelada': 'cuenta-cancelada'
};

const TAB_LABELS = {
  1: 'TÁCTICA',
  2: 'CONVOCATORIA',
  3: 'PLANTEL',
  4: 'STATS',
  5: 'HISTORIAL',
  6: 'ENTRENAMIENTOS',
  7: 'PANEL ADMIN',
  8: 'SÚPER ADMIN',
  9: 'FISIOTERAPIA',
  10: 'PORTEROS'
};

// ══════════════════════════════════════════
// TAB SWITCHING Y NAVEGACIÓN POR URL
// ══════════════════════════════════════════
export function activarVistaExclusivaSuperAdmin(updateHash = true) {
  document.documentElement.classList.add('is-superadmin-mode');
  _ocultarTodasLasPantallas();

  const mainApp = document.getElementById('main-app');
  if (mainApp) mainApp.style.display = 'none';

  document.querySelectorAll('.seccion').forEach((s) => {
    const isS8 = s.id === 's8';
    s.classList.toggle('active', isS8);
    s.style.display = isS8 ? 'block' : 'none';
  });

  const masterProf = { id: 'admin', rol: 'ADMIN', nombre: 'Súper Admin Master' };
  setCurrentProfile(masterProf);

  if (updateHash) {
    window.location.hash = 'superadmin';
  }

  renderSuperAdminDashboard();
}

export function switchTab(n, updateHash = true) {
  // Protección de seguridad por rol: Bloquear acceso a Tab 7 y Tab 8 por Hash si no tiene permisos
  const isMaster = isSuperAdmin();
  const profActivo = currentProfile || (perfil.profiles || []).find(p => p.id === localStorage.getItem('11fut_active_profile_id')) || (perfil.profiles && perfil.profiles[0]);
  if (profActivo && !currentProfile) {
    setCurrentProfile(profActivo);
  }
  const esFisioRol = profActivo && (profActivo.rol === 'FISIO' || profActivo.id === 'fisio');
  const esGkCoachRol = profActivo && (profActivo.rol === 'GK_COACH' || profActivo.id === 'gk_coach');
  const esAdminRol = !esFisioRol && !esGkCoachRol && esAdminOEntrenadorUnico(profActivo);
  const maxContratadoSwitch = perfil.maxPerfiles || 1;
  const esPlanMulti = maxContratadoSwitch > 1;

  // Contar cuántos perfiles DT existen activamente (sin contar el Admin)
  const dtActivos = (perfil.profiles || []).filter(p => p.rol === 'DT').length;

  if (isMaster) {
    document.documentElement.classList.add('is-superadmin-mode');
    const mainApp = document.getElementById('main-app');
    if (mainApp) mainApp.style.display = 'none';
    const s8 = document.getElementById('s8');
    if (s8) s8.style.display = 'block';
    return;
  }
  document.documentElement.classList.remove('is-superadmin-mode');
  if (esFisioRol) {
    n = 9;
  } else if (esGkCoachRol) {
    n = 10;
  } else if (n === 8) {
    n = esAdminRol ? 7 : 1;
  } else if (n === 7 && !esAdminRol) {
    n = 1;
  } else if (n === 9 && !esAdminRol && !esFisioRol) {
    n = 1;
  } else if (n === 10 && !esAdminRol && !esGkCoachRol) {
    n = 1;
  } else if (esAdminRol && esPlanMulti && (n >= 1 && n <= 5)) {
    // El Director Deportivo / Coordinador usa PANEL ADMIN, ENTRENAMIENTOS, FISIO y PORTEROS
    n = 7;
  }

  document.querySelectorAll('.nav-horizontal-item').forEach((t) => {
    const tabNum = parseInt(t.dataset.tab || t.id.replace('tab-', ''), 10);
    t.classList.toggle('active', tabNum === n);
  });

  document.querySelectorAll('.seccion').forEach((s) => {
    const secNum = parseInt(s.id.replace('s', ''), 10);
    const isTarget = (secNum === n);
    s.classList.toggle('active', isTarget);
    s.style.display = isTarget ? 'block' : 'none';
  });

  const navBar = document.getElementById('header-nav-bar');
  if (navBar) navBar.classList.remove('open');

  if (updateHash && TAB_ROUTES[n]) {
    window.location.hash = TAB_ROUTES[n];
  }

  if (n === 1) actualizarTactica('A');
  if (n === 3) refrescarTodaLaVista();
  if (n === 4) renderStats();
  if (n === 5) renderHistorial();
  if (n === 6) initEntrenamientosUI();
  if (n === 7) renderAdminDashboard(document.getElementById('admin-dashboard-container'));
  if (n === 8) renderSuperAdminDashboard();
  if (n === 9) renderPhysioPortal(document.getElementById('physio-portal-container'));
  if (n === 10) renderGkCoachPortal(document.getElementById('gk-portal-container'));

  actualizarBannerComunicadoAdmin();
  verificarMembresiaYLock();
}

export function restaurarPestanaDesdeURL() {
  if (isSuperAdmin()) {
    switchTab(8, false);
    return;
  }
  const hash = window.location.hash || '#tactica';
  const target = ROUTE_TABS[hash];

  if (typeof target === 'number') {
    switchTab(target, false);
  } else if (target === 'profiles') {
    if (auth && auth.currentUser) {
      const mainApp = document.getElementById('main-app');
      if (mainApp) mainApp.style.display = 'none';
      const loginSc = document.getElementById('login-screen');
      if (loginSc) loginSc.style.display = 'none';
      renderProfileSelector(handleProfileSelected, true);
    }
  } else if (target === 'verificar-email') {
    if (auth && auth.currentUser && !auth.currentUser.emailVerified) {
      mostrarPantallaVerificacionEmail(auth.currentUser);
    }
  } else if (target === 'pendiente-aprobacion') {
    if (auth && auth.currentUser && (perfil.estadoCuenta === 'PENDIENTE' || perfil.estadoCuenta === 'EN_REVISION')) {
      mostrarPantallaEsperaAprobacion();
    }
  } else if (target === 'cuenta-cancelada') {
    mostrarPantallaCuentaCancelada();
  }
}

window.addEventListener('hashchange', restaurarPestanaDesdeURL);
// Exponer switchTab globalmente para uso desde otros módulos sin importación circular
window._switchTab = switchTab;

window._refrescarVisibilidadTabs = () => {
  actualizarVisibilidadPestanasRol();
};

export function actualizarBannerComunicadoAdmin() {
  const banner = document.getElementById('banner-comunicado-admin');
  if (!banner) return;

  const isMaster = isSuperAdmin();
  const isPublic = document.documentElement.classList.contains('is-public-mode') || isPublicViewActive;
  const profActivo = currentProfile || (perfil.profiles || []).find(p => p.id === localStorage.getItem('11fut_active_profile_id'));
  const esFisio = profActivo && (profActivo.rol === 'FISIO' || profActivo.id === 'fisio');
  const texto = (perfil.comunicadoAdmin && perfil.comunicadoAdmin.texto) ? String(perfil.comunicadoAdmin.texto).trim() : '';

  if (isMaster || isPublic || esFisio || !texto) {
    banner.style.display = 'none';
    return;
  }

  const txtEl = document.getElementById('banner-comunicado-admin-texto');
  const fechaEl = document.getElementById('banner-comunicado-admin-fecha');
  if (txtEl) txtEl.textContent = texto;
  if (fechaEl) fechaEl.textContent = perfil.comunicadoAdmin?.fecha ? `Publicado: ${perfil.comunicadoAdmin.fecha}` : '';
  banner.style.display = 'flex';
}
window._actualizarBannerComunicadoAdmin = actualizarBannerComunicadoAdmin;

window._refrescarVistasMedicasYAdmin = () => {
  try { renderLesionesUI(); } catch (_e) {}
  try { renderAsistenciaUI(); } catch (_e) {}
  const s9 = document.getElementById('s9');
  if (s9 && s9.style.display !== 'none') {
    try { renderPhysioPortal(document.getElementById('physio-portal-container')); } catch (_e) {}
  }
  const s10 = document.getElementById('s10');
  if (s10 && s10.style.display !== 'none') {
    try { renderGkCoachPortal(document.getElementById('gk-portal-container')); } catch (_e) {}
  }
  const s7 = document.getElementById('s7');
  if (s7 && s7.style.display !== 'none') {
    try { renderAdminDashboard(document.getElementById('admin-dashboard-container')); } catch (_e) {}
  }
};


// ══════════════════════════════════════════
// CATEGORY & TEAM SELECTOR MANAGER
// ══════════════════════════════════════════
export function renderSelectorCategoria(isPublic = false) {
  const selectTactica = document.getElementById('selector-categoria-tactica');
  const selectPlantel = document.getElementById('squad-categoria-selector');
  const selectStats = document.getElementById('stats-categoria-selector');
  const selectTraining = document.getElementById('training-categoria-selector');
  const selectPub = document.getElementById('pub-selector-categoria');

  // Unificar categorías registradas en perfil con las llaves de categoriasData
  let todas = [
    ...(Array.isArray(perfil.categorias) ? perfil.categorias : []),
    ...Object.keys(categoriasData || {})
  ].filter(Boolean);

  // Si está vacío, intentar recuperar desde localStorage
  if (todas.length === 0 && typeof localStorage !== 'undefined') {
    try {
      const rawC = localStorage.getItem('11fut_categorias_data');
      if (rawC) {
        const parsedC = JSON.parse(rawC);
        if (parsedC && typeof parsedC === 'object') todas.push(...Object.keys(parsedC));
      }
      const rawP = localStorage.getItem('11fut_perfil');
      if (rawP) {
        const parsedP = JSON.parse(rawP);
        if (parsedP && Array.isArray(parsedP.categorias)) todas.push(...parsedP.categorias);
      }
    } catch (e) { }
  }

  let categorias = [...new Set(todas.filter(Boolean))];

  // En la vista pública oficial del club (portal para padres, jugadores y scouts), SIEMPRE mostrar TODAS las categorías del club
  const esPerfilDT = !isPublic && currentProfile && currentProfile.rol === 'DT';
  if (esPerfilDT) {
    let equiposDT = currentProfile.equipos && Array.isArray(currentProfile.equipos) && currentProfile.equipos.length
      ? currentProfile.equipos.filter(Boolean)
      : (currentProfile.categoria ? [currentProfile.categoria] : []);

    equiposDT = equiposDT.slice(0, 3); // Máximo 3 equipos por perfil DT en su panel privado
    if (equiposDT.length) {
      categorias = equiposDT;
    }
  }

  if (categorias.length === 0) {
    categorias = ['Sub-14'];
  }
  perfil.categorias = categorias;

  const activa = (perfil.categoriaActiva && categorias.includes(perfil.categoriaActiva))
    ? perfil.categoriaActiva
    : categorias[0];
  perfil.categoriaActiva = activa;

  // Asegurar estructura inicial en categoriasData para cada categoría
  categorias.forEach(c => {
    if (!categoriasData[c]) {
      categoriasData[c] = {
        plantel: JSON.parse(JSON.stringify(DEFAULT_PLANTEL)),
        stats: {},
        historial: [],
        juegosProgramados: [],
        torneo: 'Torneo Oficial'
      };
    }
  });

  const html = categorias.map(c => `<option value="${c}" ${c === activa ? 'selected' : ''}>⚽ ${c}</option>`).join('');

  if (selectTactica) selectTactica.innerHTML = html;
  if (selectPlantel) selectPlantel.innerHTML = html;
  if (selectStats) selectStats.innerHTML = html;
  if (selectTraining) selectTraining.innerHTML = html;
  if (selectPub) {
    selectPub.innerHTML = html;
    selectPub.value = activa;
  }
}

window._renderSelectorCategoria = renderSelectorCategoria;

export function cambiarCategoria(catNombre) {
  setCategoriaActiva(catNombre);
  const esqA = document.getElementById('esquema-A');
  if (esqA) esqA.dataset.userSelected = 'false';
  renderSelectorCategoria();
  refrescarTodaLaVista();
  autoSaveLocal();
}

function refrescarTodaLaVista() {
  initPlantelUI();
  aplicarPlantelUI();
  actualizarTactica('A');
  renderTorneosCitacionUI();
  renderStats();
  renderHistorial();
  initEntrenamientosUI();
}

// ══════════════════════════════════════════
// PUBLIC PROFILE VIEW (SOLO LECTURA SIN BOTONES DE EDICIÓN)
// ══════════════════════════════════════════
async function cargarPerfilPublico(publicId, profId = null, catReq = null) {
  setPublicViewActive(true);
  document.documentElement.classList.add('is-public-mode');
  _ocultarTodasLasPantallas();
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('main-app').style.display = 'none';
  document.getElementById('public-profile-screen').style.display = 'block';

  const cargado = await cargarFirebasePublico(publicId);
  if (!cargado) {
    let tieneDatosLocales = false;
    try {
      const rawP = localStorage.getItem('11fut_perfil');
      const rawC = localStorage.getItem('11fut_categorias_data');
      if (rawP || rawC) {
        if (rawP) {
          const parsedP = JSON.parse(rawP);
          if (parsedP && (parsedP.club || (parsedP.categorias && parsedP.categorias.length))) {
            updatePerfil(parsedP);
            tieneDatosLocales = true;
          }
        }
        if (rawC) {
          const parsedC = JSON.parse(rawC);
          if (parsedC && Object.keys(parsedC).length) {
            updateCategoriasData(parsedC);
            tieneDatosLocales = true;
          }
        }
      }
    } catch (e) {
      console.warn('Aviso en fallback local de perfil público:', e);
    }

    if (!tieneDatosLocales && (!perfil.categorias || perfil.categorias.length === 0) && Object.keys(categoriasData).length === 0) {
      updatePerfil({ club: '11FUT MANAGER', logo: 'https://res.cloudinary.com/djhpfdklk/image/upload/v1785381498/11fut_logo_iqnyxk.png', categorias: ['Sub-14'], categoriaActiva: 'Sub-14' });
    }
  }

  // Asegurar que perfil.categorias incluya todas las categorías existentes
  const todasCats = [
    ...(Array.isArray(perfil.categorias) ? perfil.categorias : []),
    ...Object.keys(categoriasData || {})
  ].filter(Boolean);
  perfil.categorias = [...new Set(todasCats)];

  // Establecer el perfil seleccionado si viene en la URL
  if (profId && perfil.profiles && perfil.profiles.length) {
    const profEncontrado = perfil.profiles.find(p => p.id === profId);
    if (profEncontrado) {
      setCurrentProfile(profEncontrado);
    }
  }

  // 1. Resolver categoría solicitada (tolerante a mayúsculas/minúsculas y espacios/guiones)
  const decodedCat = catReq ? decodeURIComponent(catReq).trim() : null;
  let catMatch = null;
  if (decodedCat && Array.isArray(perfil.categorias) && perfil.categorias.length) {
    catMatch = perfil.categorias.find(c => c.toLowerCase() === decodedCat.toLowerCase())
      || perfil.categorias.find(c => c.toLowerCase().replace(/[\s\-_]+/g, '') === decodedCat.toLowerCase().replace(/[\s\-_]+/g, ''));
  }

  const catActiva = catMatch
    || ((perfil.categoriaActiva && perfil.categorias.includes(perfil.categoriaActiva))
      ? perfil.categoriaActiva
      : (perfil.categorias && perfil.categorias.length ? perfil.categorias[0] : 'Sub-14'));

  setCategoriaActiva(catActiva);

  // 2. Renderizar selector de categorías públicas
  renderSelectorCategoria(true);

  // 3. Establecer categoría activa oficial en el select y su evento onchange
  const selectPub = document.getElementById('pub-selector-categoria');
  if (selectPub) {
    selectPub.value = catActiva;
    selectPub.onchange = (e) => {
      const nuevaCat = e.target.value;
      setCategoriaActiva(nuevaCat);

      try {
        const urlObj = new URL(window.location.href);
        urlObj.searchParams.set('cat', nuevaCat);
        window.history.replaceState({}, '', urlObj.toString());
      } catch (err) { }

      renderDashboardColectivo('pub-dashboard-colectivo-container');
      renderRankingsPublico();
      renderSquadPublico();
      renderTacticaPublico();
      renderStatsPublico();
      renderHistorialPublico();
      renderMarquesinasDinamicas().catch(console.error);
    };
  }

  // 4. Encabezado del Club, Contacto y Logo
  const pubHeader = document.getElementById('pub-header-club');
  if (pubHeader) pubHeader.textContent = perfil.club || '11FUT MANAGER';

  const contactBadge = document.getElementById('pub-contacto-badge');
  if (contactBadge) {
    if (perfil.whatsapp) {
      contactBadge.textContent = '📞 ' + perfil.whatsapp;
      contactBadge.style.display = 'inline-block';
    } else {
      contactBadge.style.display = 'none';
    }
  }

  if (perfil.logo) {
    const pubLogo = document.getElementById('pub-header-logo');
    if (pubLogo) pubLogo.src = perfil.logo;
  }

  if (perfil.bg) {
    const bgEl = document.getElementById('app-bg');
    if (bgEl) {
      bgEl.style.backgroundImage = 'url(' + perfil.bg + ')';
      bgEl.style.backgroundSize = 'cover';
      bgEl.style.backgroundPosition = 'center';
      bgEl.style.opacity = '0.4';
    }
  }

  // 5. Renderizar todas las vistas del perfil público
  renderDashboardColectivo('pub-dashboard-colectivo-container');
  renderRankingsPublico();
  renderSquadPublico();
  renderTacticaPublico();
  renderStatsPublico();
  renderHistorialPublico();
  renderMarquesinasDinamicas().catch(console.error);
}

export function switchPubTab(tabId) {
  document.querySelectorAll('.pub-tab-btn').forEach(btn => {
    if (btn.dataset.tab === tabId) {
      btn.style.background = 'var(--oro)';
      btn.style.color = '#000';
      btn.style.border = 'none';
      btn.classList.add('active');
    } else {
      btn.style.background = '#181818';
      btn.style.color = '#ccc';
      btn.style.border = '1px solid #333';
      btn.classList.remove('active');
    }
  });

  document.querySelectorAll('.pub-tab-content').forEach(sec => {
    sec.style.display = sec.id === tabId ? 'block' : 'none';
  });
}

window._switchPubTab = switchPubTab;

export function compartirPerfilWhatsApp() {
  const url = window.location.href;
  const clubNombre = perfil.club || '11FUT MANAGER';
  const texto = `🏆 *${clubNombre.toUpperCase()}* - Perfil Oficial Institucional\n\nConsulta el plantel, estadísticas de jugadores y resultados oficiales de nuestro equipo aquí:\n🔗 ${url}`;
  const waUrl = `https://wa.me/?text=${encodeURIComponent(texto)}`;
  window.open(waUrl, '_blank');
}

window._compartirPerfilWhatsApp = compartirPerfilWhatsApp;

export function contactarClubWhatsApp() {
  const waNum = (perfil.whatsapp || '').replace(/[^0-9]/g, '');
  const club = perfil.club || '11FUT MANAGER';
  const cat = perfil.categoriaActiva || 'Oficial';
  const msg = `Hola, me comunico a través del Portal Oficial de *${club}* para solicitar información de la categoría ${cat}.`;
  const waUrl = waNum
    ? `https://wa.me/${waNum}?text=${encodeURIComponent(msg)}`
    : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  window.open(waUrl, '_blank');
}

window._contactarClubWhatsApp = contactarClubWhatsApp;

function renderTacticaPublico() {
  const cont = document.getElementById('pub-cancha-tactica-container');
  if (!cont) return;

  const activePlantel = (categoriasData && perfil.categoriaActiva && categoriasData[perfil.categoriaActiva])
    ? categoriasData[perfil.categoriaActiva].plantel
    : (plantel || {});

  const esquema = activePlantel.esquema_A || perfil.esquemaPredeterminado || '1-4-4-2';
  const badgeEsquema = document.getElementById('pub-tactica-esquema-badge');

  let nombreEsquema = esquema;
  let posicionesCoords = [];

  if (esquema && esquema.startsWith('custom_')) {
    const customId = esquema.replace('custom_', '');
    const esqObj = (perfil.esquemasCustom || []).find(c => c.id === customId);
    if (esqObj) {
      nombreEsquema = '⭐ ' + esqObj.nombre;
      posicionesCoords = esqObj.posiciones || [];
    }
  }

  if (!posicionesCoords || posicionesCoords.length === 0) {
    const modo = perfil.modoPredeterminado || '11';
    posicionesCoords = (FORMACIONES && FORMACIONES[modo] && FORMACIONES[modo][esquema])
      ? FORMACIONES[modo][esquema]
      : (FORMACIONES && FORMACIONES['11'] && FORMACIONES['11']['1-4-4-2'] ? FORMACIONES['11']['1-4-4-2'] : []);
  }

  if (badgeEsquema) badgeEsquema.textContent = nombreEsquema;
  const titulares = Array.isArray(activePlantel.tit_A) ? activePlantel.tit_A : [];
  const suplentes = Array.isArray(activePlantel.sup_A) ? activePlantel.sup_A : [];
  const dorsales = activePlantel.dorsales || {};
  const capitan = (Array.isArray(activePlantel.capitanes) && activePlantel.capitanes[0]) || '';

  let tokensHTML = '';
  posicionesCoords.forEach((p, idx) => {
    const nombre = titulares[idx] || 'LIBRE';
    const esLibre = nombre === 'LIBRE' || !nombre;
    const dorsal = (!esLibre && dorsales[nombre]) ? dorsales[nombre] : (idx + 1);
    const esCap = !esLibre && (capitan === nombre);
    const kitTipo = p.cat === 'por' ? 'por' : 'titular';
    const kitSrc = getImg('A', kitTipo);

    tokensHTML += `
      <div style="position:absolute;left:${p.x}%;top:${p.y}%;transform:translate(-50%, -50%);display:flex;flex-direction:column;align-items:center;cursor:${esLibre ? 'default' : 'pointer'};z-index:5;"
        ${!esLibre ? `onclick="window._abrirFichaJugador('${nombre}')" title="Ver ficha y estadísticas de ${nombre}"` : ''}>
        <div style="position:relative;width:40px;height:40px;display:flex;align-items:center;justify-content:center;">
          <img src="${kitSrc}" alt="Camiseta" style="height:38px;object-fit:contain;filter:drop-shadow(0 4px 6px rgba(0,0,0,0.8));">
          ${esCap ? `<span style="position:absolute;top:-2px;right:-2px;background:var(--oro);color:#000;font-size:9px;font-weight:900;border-radius:50%;width:15px;height:15px;display:flex;align-items:center;justify-content:center;border:1px solid #000;">C</span>` : ''}
        </div>
        <div style="background:rgba(0,0,0,0.85);border:1px solid ${esLibre ? '#444' : 'var(--oro)'};border-radius:4px;padding:1px 6px;margin-top:2px;display:flex;align-items:center;gap:4px;max-width:90px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 2px 6px rgba(0,0,0,0.6);">
          <span style="font-size:9px;color:var(--oro);font-weight:900;">#${dorsal}</span>
          <span style="font-size:10px;font-weight:800;color:${esLibre ? '#777' : '#fff'};overflow:hidden;text-overflow:ellipsis;">${nombre}</span>
        </div>
      </div>
    `;
  });

  let suplentesHTML = '';
  if (suplentes && suplentes.length > 0) {
    suplentesHTML = `
      <div style="margin-top:16px;background:#0d0d0d;border:1px solid #222;border-radius:10px;padding:12px;">
        <div style="font-family:'Barlow Condensed',sans-serif;font-size:13px;font-weight:800;color:var(--oro);margin-bottom:8px;letter-spacing:0.5px;">
          💺 BANQUILLO DE SUPLENTES:
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${suplentes.filter(Boolean).map((s) => {
      const d = dorsales[s] || '--';
      return `
              <div onclick="window._abrirFichaJugador('${s}')" title="Ver ficha de ${s}"
                style="background:#141414;border:1px solid #333;border-radius:6px;padding:6px 10px;display:flex;align-items:center;gap:6px;cursor:pointer;transition:border-color 0.2s;">
                <span style="font-size:10px;background:rgba(212,175,55,0.15);color:var(--oro);padding:1px 5px;border-radius:4px;font-weight:900;">#${d}</span>
                <span style="font-size:12px;color:#eee;font-weight:700;">${s}</span>
                <span style="font-size:10px;color:var(--oro);">📊</span>
              </div>
            `;
    }).join('')}
        </div>
      </div>
    `;
  }

  cont.innerHTML = `
    <div style="position:relative;width:100%;max-width:500px;height:480px;margin:0 auto;background:radial-gradient(ellipse at 50% 50%, #064e3b 0%, #032d23 70%, #021a14 100%);border:2px solid rgba(16,185,129,0.4);border-radius:16px;overflow:hidden;box-shadow:0 12px 35px rgba(0,0,0,0.8);user-select:none;">
      <div style="position:absolute;inset:0;background-image:repeating-linear-gradient(0deg, rgba(255,255,255,0.02) 0px, rgba(255,255,255,0.02) 36px, transparent 36px, transparent 72px);pointer-events:none;"></div>
      <div style="position:absolute;inset:10px;border:1.5px solid rgba(255,255,255,0.3);border-radius:6px;pointer-events:none;"></div>
      <div style="position:absolute;top:50%;left:10px;right:10px;height:1.5px;background:rgba(255,255,255,0.3);pointer-events:none;"></div>
      <div style="position:absolute;top:50%;left:50%;transform:translate(-50%, -50%);width:80px;height:80px;border:1.5px solid rgba(255,255,255,0.3);border-radius:50%;pointer-events:none;"></div>
      <div style="position:absolute;top:50%;left:50%;transform:translate(-50%, -50%);width:4px;height:4px;background:rgba(255,255,255,0.5);border-radius:50%;pointer-events:none;"></div>
      <div style="position:absolute;top:10px;left:50%;transform:translateX(-50%);width:50%;height:64px;border:1.5px solid rgba(255,255,255,0.3);border-top:none;pointer-events:none;"></div>
      <div style="position:absolute;bottom:10px;left:50%;transform:translateX(-50%);width:50%;height:64px;border:1.5px solid rgba(255,255,255,0.3);border-bottom:none;pointer-events:none;"></div>
      ${tokensHTML}
    </div>
    ${suplentesHTML}
  `;
}

function renderSquadPublico() {
  const cont = document.getElementById('pub-squad-container');
  if (!cont) return;

  const activePlantel = (categoriasData && perfil.categoriaActiva && categoriasData[perfil.categoriaActiva])
    ? categoriasData[perfil.categoriaActiva].plantel
    : (plantel || {});

  const roles = [
    { key: 'por', title: '🧤 PORTEROS / GUARDAMETAS', color: 'var(--oro)' },
    { key: 'def', title: '🛡️ DEFENSAS', color: '#4a90e2' },
    { key: 'med', title: '🎯 MEDIOCAMPISTAS', color: '#50e3c2' },
    { key: 'del', title: '⚡ DELANTEROS', color: '#e65100' }
  ];

  let html = `<div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(200px, 1fr));gap:12px;">`;

  roles.forEach(r => {
    const lista = (activePlantel && activePlantel[r.key]) ? activePlantel[r.key] : [];
    html += `
      <div style="background:#0d0d0d;border:1px solid #222;border-radius:10px;padding:12px;">
        <div style="font-family:'Barlow Condensed',sans-serif;font-size:14px;font-weight:900;color:${r.color};margin-bottom:8px;border-bottom:1px solid #222;padding-bottom:4px;">
          ${r.title} (${lista.length})
        </div>
        <div style="display:flex;flex-direction:column;gap:4px;">
          ${lista.length
        ? lista.map(n => `<div style="font-size:13px;color:#eee;background:#141414;padding:6px 10px;border-radius:6px;font-weight:600;display:flex;justify-content:space-between;align-items:center;cursor:pointer;transition:background 0.2s;" onclick="window._abrirFichaJugador('${n}')" title="Ver ficha y estadísticas de ${n}"><span>⚽ ${n}</span><span style="font-size:10.5px;color:var(--oro);font-weight:800;">Ficha 📊</span></div>`).join('')
        : '<div style="font-size:11px;color:#666;">Sin jugadores registrados</div>'}
        </div>
      </div>
    `;
  });

  html += `</div>`;
  cont.innerHTML = html;
}

function renderRankingsPublico() {
  const pubRankContainer = document.getElementById('pub-rankings-container');
  const mainRankContainer = document.getElementById('rankings-container');
  renderRankings();
  if (pubRankContainer && mainRankContainer) {
    pubRankContainer.innerHTML = mainRankContainer.innerHTML;
  }
}

function renderStatsPublico() {
  renderStats('pub-stats-container');
}

function renderHistorialPublico() {
  const pubHistContainer = document.getElementById('pub-historial-list');
  if (!pubHistContainer) return;

  if (!historial || !historial.length) {
    pubHistContainer.innerHTML = `<div style="text-align:center;color:#666;font-size:13px;padding:20px;">No hay partidos registrados aún en esta categoría.</div>`;
    return;
  }

  pubHistContainer.innerHTML = historial.map((h) => renderPartidoCardHTML(h, { esPublico: true })).join('');
}

// ══════════════════════════════════════════
// LOGIN & PERSISTENT AUTHENTICATION
// ══════════════════════════════════════════
async function login() {
  const emailInputEl = document.getElementById('email-input');
  const pinInputEl = document.getElementById('pin-input');
  const emailInput = emailInputEl?.value.trim();
  const pinInput = pinInputEl?.value.trim();
  const statusEl = document.getElementById('login-status');
  const errEl = document.getElementById('login-input-error');

  const limpiarErroresLogin = () => {
    emailInputEl?.classList.remove('input-error');
    pinInputEl?.classList.remove('input-error');
    if (errEl) {
      errEl.style.display = 'none';
      errEl.textContent = '';
    }
  };

  const mostrarErrorLogin = (msg, inputToFocus) => {
    if (errEl) {
      errEl.innerHTML = `⚠️ ${msg}`;
      errEl.style.display = 'flex';
    }
    if (inputToFocus) {
      inputToFocus.classList.add('input-error');
      inputToFocus.focus();
    }
    if (statusEl) statusEl.textContent = '';
  };

  limpiarErroresLogin();

  if (!emailInput) {
    mostrarErrorLogin('Ingresa tu correo electrónico', emailInputEl);
    return;
  }
  if (!pinInput) {
    mostrarErrorLogin('Ingresa tu contraseña o PIN', pinInputEl);
    return;
  }

  // 1. Rate Limiting de Peticiones: Máximo 5 intentos por minuto
  const rateLimitKey = 'login:' + emailInput.toLowerCase();
  const rl = checkRateLimit(rateLimitKey, 5, 60000);
  if (!rl.allowed) {
    mostrarErrorLogin(`Demasiados intentos fallidos. Por seguridad, espera ${rl.retryAfterSec} segundos.`, pinInputEl);
    return;
  }

  if (statusEl) statusEl.textContent = 'Autenticando...';

  try {
    const userCredential = await signInWithEmailAndPassword(auth, emailInput, pinInput);
    const user = userCredential.user;
    setUserEmail(user.email);
    const hashed = await hashPin(pinInput + user.email);
    setPinHash(hashed);
    _transientBioCreds = { uid: user.uid, email: user.email, secret: pinInput };

    // Éxito: Resetear contador de intentos fallidos
    resetRateLimit(rateLimitKey);

    const isMaster = (user.email || '').toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();

    // 1. Validar si el correo está verificado (en local se auto-aprueba)
    const isLocal = esEntornoLocal();
    if (!user.emailVerified && !isMaster) {
      if (isLocal) {
        await autoAprobarEnEmuladorLocal(user);
        localStorage.setItem('11fut_email_verified', 'true');
      } else {
        document.getElementById('login-screen').style.display = 'none';
        mostrarPantallaVerificacionEmail(user);
        return;
      }
    } else {
      localStorage.setItem('11fut_email_verified', 'true');
    }

    if (statusEl) statusEl.textContent = 'Cargando datos...';
    await cargarFirebase();

    const emailVerifScreen = document.getElementById('email-verification-screen');
    if (emailVerifScreen) emailVerifScreen.style.display = 'none';
    const pendingScreen = document.getElementById('pending-approval-screen');
    if (pendingScreen) pendingScreen.style.display = 'none';

    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('main-app').style.display = 'none';
    aplicarPerfil();

    // SÚPER ADMIN: Aislamiento 100% exclusivo — únicamente se muestra el Panel Súper Admin (#s8)
    if (isMaster) {
      activarVistaExclusivaSuperAdmin(true);
      verificarPromptBiometria(user.uid);
      return;
    }

    // 0. Si la cuenta fue cancelada o suspendida por la administración
    if (perfil.estadoCuenta === 'CANCELADA' || perfil.estadoCuenta === 'CANCELADO' || perfil.cancelada) {
      mostrarPantallaCuentaCancelada();
      return;
    }

    // 1. Si aún no ha completado el Wizard de configuración de su Club
    if (!perfil.wizardCompletado) {
      const profScreen = document.getElementById('profile-selector-overlay') || document.getElementById('profile-selector-screen');
      if (profScreen) profScreen.style.display = 'none';
      abrirOnboardingWizard(true);
      return;
    }

    // 2. Si ya configuró su Club pero su cuenta está pendiente o en revisión de aprobación por SuperAdmin (en prod)
    if (!useEmulator && (perfil.estadoCuenta === 'PENDIENTE' || perfil.estadoCuenta === 'EN_REVISION')) {
      mostrarPantallaEsperaAprobacion();
      return;
    }

    renderProfileSelector(handleProfileSelected);
    verificarPromptBiometria(user.uid);
  } catch (e) {
    console.error('Error de inicio de sesión:', e);
    const isEmulatorActive = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
      (localStorage.getItem('11fut_use_emulator') === 'true' || window.location.search.includes('use_emulator=true'));

    if (isEmulatorActive && (e.code === 'auth/user-not-found' || e.code === 'auth/invalid-credential')) {
      try {
        if (statusEl) statusEl.textContent = '⚡ Registrando cuenta en Emulador Local...';
        const newCred = await createUserWithEmailAndPassword(auth, emailInput, pinInput);
        const user = newCred.user;
        setUserEmail(user.email);
        const hashed = await hashPin(pinInput + user.email);
        setPinHash(hashed);

        if (statusEl) statusEl.textContent = '☁️ Cargando datos...';
        await cargarFirebase();

        document.getElementById('login-screen').style.display = 'none';
        document.getElementById('main-app').style.display = 'none';
        aplicarPerfil();
        renderProfileSelector(handleProfileSelected);
        return;
      } catch (regErr) {
        console.error('Error en registro automático de emulador:', regErr);
      }
    }

    let userMsg = 'Correo o contraseña incorrectos';
    if (e.code === 'auth/wrong-password' || e.code === 'auth/invalid-credential') {
      userMsg = 'Credenciales incorrectas. Verifica tu correo y contraseña.';
    } else if (e.code === 'auth/user-not-found') {
      userMsg = 'No existe una cuenta registrada con este correo.';
    } else if (e.code === 'auth/too-many-requests') {
      userMsg = 'Acceso bloqueado temporalmente por seguridad. Espera unos momentos.';
    }
    mostrarErrorLogin(userMsg, pinInputEl);
  }
}


export function abrirModalRegistro() {
  const wiz = document.getElementById('modal-onboarding-wizard');
  if (wiz) wiz.style.display = 'none';

  const regEmail = document.getElementById('reg-email');
  const regWa = document.getElementById('reg-wa');
  const regPin = document.getElementById('reg-pin');
  const regPinConf = document.getElementById('reg-pin-confirm');
  if (regEmail) regEmail.value = '';
  if (regWa) regWa.value = '';
  if (regPin) regPin.value = '';
  if (regPinConf) regPinConf.value = '';

  const m = document.getElementById('modal-register');
  if (m) m.style.display = 'flex';
}

export function cerrarModalRegistro() {
  const m = document.getElementById('modal-register');
  if (m) m.style.display = 'none';
}

export function abrirModalForgotPin() {
  const m = document.getElementById('modal-forgot-pin');
  if (m) m.style.display = 'flex';
}

export function cerrarModalForgotPin() {
  const m = document.getElementById('modal-forgot-pin');
  if (m) m.style.display = 'none';
}

export function verificarMembresiaYLock() {
  const tabSuper = document.getElementById('tab-8');
  const bannerRenovacion = document.getElementById('banner-renovacion');
  const bannerTexto = document.getElementById('banner-renovacion-texto');
  const overlayLock = document.getElementById('overlay-lock-vencido');

  if (isSuperAdmin()) {
    if (tabSuper) tabSuper.style.display = 'block';
    if (bannerRenovacion) bannerRenovacion.style.display = 'none';
    if (overlayLock) overlayLock.style.display = 'none';
    return;
  } else {
    if (tabSuper) tabSuper.style.display = 'none';
  }

  const fechaExp = perfil.fechaVencimiento ? new Date(perfil.fechaVencimiento) : new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  const diffMs = fechaExp - new Date();
  const diasRestantes = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  const estado = perfil.estadoCuenta || 'PRUEBA';

  if (estado === 'CANCELADA' || estado === 'CANCELADO' || perfil.cancelada) {
    if (overlayLock) overlayLock.style.display = 'none';
    if (bannerRenovacion) bannerRenovacion.style.display = 'none';
    mostrarPantallaCuentaCancelada();
    return;
  }

  if (estado === 'VENCIDO' || diasRestantes <= 0) {
    if (overlayLock) overlayLock.style.display = 'flex';
    if (bannerRenovacion) bannerRenovacion.style.display = 'none';
  } else if (diasRestantes <= 7) {
    if (overlayLock) overlayLock.style.display = 'none';
    if (bannerRenovacion) {
      bannerRenovacion.style.display = 'flex';
      if (bannerTexto) {
        const pluralStr = diasRestantes === 1 ? '1 día de membresía restante' : `${diasRestantes} días de membresía restantes`;
        const tipoStr = estado === 'PRUEBA' ? 'Periodo de Prueba' : 'Suscripción Mensual';
        bannerTexto.textContent = `⏳ Tienes ${pluralStr} (${tipoStr}). Renueva a tiempo para evitar interrupciones.`;
      }
    }
  } else {
    if (overlayLock) overlayLock.style.display = 'none';
    if (bannerRenovacion) bannerRenovacion.style.display = 'none';
  }
}

window._verificarMembresiaYLock = verificarMembresiaYLock;

async function ejecutarRegistroUsuario() {
  const emailInput = document.getElementById('reg-email')?.value?.trim();
  const waInput = document.getElementById('reg-wa')?.value?.trim() || "";
  const pinInput = document.getElementById('reg-pin')?.value?.trim();
  const pinConfirm = document.getElementById('reg-pin-confirm')?.value?.trim();

  if (!emailInput || !pinInput || pinInput.length < 6) {
    mostrarNotificacionApp('Datos incompletos', 'Ingresa un correo válido y una contraseña de al menos 6 caracteres.', false);
    return;
  }

  if (pinInput !== pinConfirm) {
    mostrarNotificacionApp('Contraseñas distintas', 'Las contraseñas ingresadas no coinciden.', false);
    return;
  }

  if (esDominioDesechable(emailInput)) {
    mostrarNotificacionApp('Correo no permitido', 'Por favor ingresa un correo institucional o comercial válido (Gmail, Outlook, Yahoo, etc.).', false);
    return;
  }

  // Rate Limiting anti-spam en registro (máximo 4 intentos por minuto)
  const regRate = checkRateLimit('register_attempt', 4, 60000);
  if (!regRate.allowed) {
    mostrarNotificacionApp('Por favor espera', `Demasiados intentos de registro. Intenta de nuevo en ${regRate.retryAfterSec} segundos.`, false);
    return;
  }

  try {
    const userCredential = await createUserWithEmailAndPassword(auth, emailInput, pinInput);
    const user = userCredential.user;
    setUserEmail(user.email);
    const hashed = await hashPin(pinInput + user.email);
    setPinHash(hashed);

    const isMaster = emailInput.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();

    perfil.email = emailInput;
    perfil.whatsapp = waInput;
    // Cuentas nuevas inician con su Período Oficial de Prueba Gratuita (3 días)
    perfil.estadoCuenta = isMaster ? "ACTIVO" : "PRUEBA";
    perfil.fechaVencimiento = isMaster
      ? new Date("2099-01-01").toISOString()
      : generarFechaVencimientoPrueba();
    perfil.maxPerfiles = isMaster ? 8 : 1;
    perfil.categorias = [];
    perfil.categoriaActiva = "";
    perfil.profiles = [
      {
        id: isMaster ? "admin" : "dt_principal",
        nombre: isMaster ? "Director Deportivo" : "Entrenador Principal",
        rol: isMaster ? "ADMIN" : "DT",
        pin: isMaster ? "1901" : "1234",
        avatar: perfil.logo || "https://res.cloudinary.com/djhpfdklk/image/upload/v1785381498/11fut_logo_iqnyxk.png"
      }
    ];

    await guardarFirebase();

    // Sincronizar documento público para que el SuperAdmin lo vea inmediatamente en su panel
    try {
      const pubDocId = emailInput.toLowerCase().replace(/[^a-zA-Z0-9_-]/g, '_');
      const pubPayload = {
        club: perfil.club || 'Nuevo Club',
        email: emailInput,
        uid: user.uid,
        whatsapp: waInput,
        estadoCuenta: perfil.estadoCuenta,
        fechaVencimiento: perfil.fechaVencimiento || '',
        maxPerfiles: perfil.maxPerfiles,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      await Promise.all([
        setDoc(doc(db, 'publicos', pubDocId), pubPayload, { merge: true }),
        setDoc(doc(db, 'publicos', `usr_${user.uid}`), pubPayload, { merge: true })
      ]);
    } catch (pubErr) {
      console.warn('Aviso al registrar club público:', pubErr);
    }

    // Enviar correo de verificación si no es SuperAdmin
    if (!isMaster) {
      try {
        await sendEmailVerification(user);
      } catch (errVerif) {
        console.warn('Error al enviar correo de verificación:', errVerif);
      }
    }

    cerrarModalRegistro();
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('main-app').style.display = 'none';
    const profScreen = document.getElementById('profile-selector-overlay') || document.getElementById('profile-selector-screen');
    if (profScreen) profScreen.style.display = 'none';

    // BLINDAJE: Toda cuenta no Master debe verificar su email antes de acceder (en local se auto-aprueba)
    const isLocal = esEntornoLocal();
    if (isLocal) {
      await autoAprobarEnEmuladorLocal(user);
      localStorage.setItem('11fut_email_verified', 'true');
    } else if (!isMaster) {
      localStorage.removeItem('11fut_email_verified');
      _ocultarTodasLasPantallas();
      mostrarPantallaVerificacionEmail(user);
      return;
    }

    aplicarPerfil();
    abrirOnboardingWizard(true);

  } catch (e) {
    if (e.code === 'auth/email-already-in-use' || e.message?.includes('email-already-in-use')) {
      mostrarNotificacionApp('Correo Ya Registrado', 'Este correo ya tiene cuenta. Inicia sesión o utiliza otro correo para registrar tu club.', false);
    } else {
      mostrarNotificacionApp('Error de Registro', e.message || 'No se pudo crear la cuenta.', false);
    }
  }
}


async function ejecutarRecuperarPin() {
  const emailInput = document.getElementById('forgot-email')?.value?.trim();
  if (!emailInput) {
    mostrarNotificacionApp('Correo Requerido', 'Ingresa tu correo electrónico registrado.', false);
    return;
  }
  try {
    await sendPasswordResetEmail(auth, emailInput);
    cerrarModalForgotPin();
    mostrarNotificacionApp('Correo Enviado', 'Se ha enviado un enlace para restablecer tu contraseña.', true);
  } catch (e) {
    mostrarNotificacionApp('Error', e.message || 'No se pudo enviar el correo de recuperación.', false);
  }
}

export function aplicarTema(themeName) {
  const isLight = themeName === 'light';
  document.body.classList.toggle('theme-light', isLight);
  localStorage.setItem('11fut_theme', themeName);

  const btn = document.getElementById('btn-toggle-theme');
  if (btn) btn.textContent = isLight ? '🌙' : '☀️';
}

export function toggleTheme() {
  const current = localStorage.getItem('11fut_theme') || 'dark';
  const newTheme = current === 'dark' ? 'light' : 'dark';
  aplicarTema(newTheme);
}

let _transientBioCreds = null;
if (typeof window !== 'undefined') {
  window._getTransientBioCreds = () => _transientBioCreds;
}

export function actualizarIndicadorBiometriaLogin() {
  const btnBio = document.getElementById('btn-bio-login');
  const hintBio = document.getElementById('login-bio-hint');
  if (!btnBio) return;

  if (!isBiometricSupported()) {
    btnBio.classList.remove('bio-linked');
    if (hintBio) hintBio.style.display = 'none';
    return;
  }

  const linked = getBiometricLinkedAccount();
  if (linked) {
    btnBio.classList.add('bio-linked');
    btnBio.title = `Iniciar sesión con Huella / Face ID${linked.email ? ' (' + linked.email + ')' : ''}`;
    if (hintBio) {
      hintBio.textContent = `🫆 Huella / Face ID vinculada${linked.email ? ' (' + linked.email + ')' : ''}`;
      hintBio.style.display = 'block';
    }
  } else {
    btnBio.classList.remove('bio-linked');
    btnBio.title = 'Iniciar sesión con Huella o Face ID';
    if (hintBio) hintBio.style.display = 'none';
  }
}
if (typeof window !== 'undefined') {
  window._actualizarIndicadorBiometriaLogin = actualizarIndicadorBiometriaLogin;
}

export async function ejecutarLoginBiometrico() {
  const statusEl = document.getElementById('login-status');
  const errEl = document.getElementById('login-input-error');
  if (errEl) {
    errEl.style.display = 'none';
    errEl.textContent = '';
  }

  if (!isBiometricSupported()) {
    if (statusEl) statusEl.textContent = 'Este dispositivo o navegador no soporta biometría (WebAuthn)';
    return;
  }

  // Si aún no hay huella vinculada en el dispositivo, permitir vincular al instante si escribió correo y contraseña, o guiar al usuario
  if (!hasBiometricRegistered()) {
    const emailTyped = document.getElementById('email-input')?.value?.trim() || '';
    const pinTyped = document.getElementById('pin-input')?.value?.trim() || '';
    if (emailTyped && pinTyped) {
      try {
        if (statusEl) statusEl.textContent = 'Autenticando y vinculando biometría...';
        const cred = await signInWithEmailAndPassword(auth, emailTyped, pinTyped);
        const u = cred.user;
        setUserEmail(u.email);
        const h = await hashPin(pinTyped + u.email);
        setPinHash(h);
        _transientBioCreds = { uid: u.uid, email: u.email, secret: pinTyped };
        await registerBiometric(u.uid, { email: u.email, secret: pinTyped });
        actualizarIndicadorBiometriaLogin();
        mostrarToastRapido('Biometría Vinculada', '✅ Huella / Face ID configurada para futuros inicios de sesión.', true);
      } catch (linkErr) {
        if (statusEl) statusEl.textContent = '';
        if (errEl) {
          errEl.innerHTML = `⚠️ ${linkErr.code === 'auth/invalid-credential' || linkErr.code === 'auth/wrong-password' ? 'Credenciales incorrectas para vincular biometría.' : (linkErr.message || 'No se pudo vincular la biometría.')}`;
          errEl.style.display = 'flex';
        }
        return;
      }
    } else {
      if (statusEl) statusEl.textContent = '';
      if (errEl) {
        errEl.innerHTML = '⚠️ Primero inicia sesión con tu correo y contraseña para vincular tu huella o Face ID en este dispositivo.';
        errEl.style.display = 'flex';
      }
      return;
    }
  } else {
    if (statusEl) statusEl.textContent = 'Verificando huella / Face ID...';
    try {
      const uidActual = auth && auth.currentUser ? auth.currentUser.uid : null;
      const bioRes = await loginBiometric(uidActual);
      if (!bioRes || (typeof bioRes === 'object' && !bioRes.success)) {
        if (statusEl) statusEl.textContent = 'No se pudo verificar la biometría';
        return;
      }

      const bioEmail = typeof bioRes === 'object' ? (bioRes.email || '') : '';
      const bioSecret = typeof bioRes === 'object' ? (bioRes.secret || '') : '';

      if (!auth.currentUser || (bioEmail && (auth.currentUser.email || '').toLowerCase() !== bioEmail.toLowerCase())) {
        if (bioEmail && bioSecret) {
          if (statusEl) statusEl.textContent = 'Iniciando sesión segura...';
          const cred = await signInWithEmailAndPassword(auth, bioEmail, bioSecret);
          setUserEmail(cred.user.email);
          const h = await hashPin(bioSecret + cred.user.email);
          setPinHash(h);
          _transientBioCreds = { uid: cred.user.uid, email: cred.user.email, secret: bioSecret };
        } else if (!auth.currentUser) {
          unlinkBiometric();
          actualizarIndicadorBiometriaLogin();
          if (statusEl) statusEl.textContent = '';
          if (errEl) {
            errEl.innerHTML = '⚠️ Ingresa una vez con tu correo y contraseña para actualizar tu enlace biométrico de inicio de sesión.';
            errEl.style.display = 'flex';
          }
          return;
        }
      }
    } catch (e) {
      console.error('Error biometric login:', e);
      if (statusEl) statusEl.textContent = '';
      if (e && e.name === 'NotAllowedError') {
        if (statusEl) statusEl.textContent = 'Verificación biométrica cancelada.';
      } else if (errEl) {
        errEl.innerHTML = `⚠️ ${e.message || 'Error en inicio de sesión biométrico'}`;
        errEl.style.display = 'flex';
      }
      return;
    }
  }

  try {
    const activeUser = auth.currentUser;
    const isMaster = activeUser && activeUser.email && activeUser.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();

    if (activeUser && !activeUser.emailVerified && !isMaster && !esEntornoLocal()) {
      document.getElementById('login-screen').style.display = 'none';
      mostrarPantallaVerificacionEmail(activeUser);
      return;
    }

    if (statusEl) statusEl.textContent = 'Cargando datos...';
    await cargarFirebase();
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('main-app').style.display = 'none';
    aplicarPerfil();

    if (isMaster || isSuperAdmin()) {
      activarVistaExclusivaSuperAdmin(true);
      return;
    }

    if (perfil.estadoCuenta === 'CANCELADA' || perfil.estadoCuenta === 'CANCELADO' || perfil.cancelada) {
      mostrarPantallaCuentaCancelada();
      return;
    }

    if (!perfil.wizardCompletado) {
      const profScreen = document.getElementById('profile-selector-overlay') || document.getElementById('profile-selector-screen');
      if (profScreen) profScreen.style.display = 'none';
      abrirOnboardingWizard(true);
      return;
    }

    if (!useEmulator && (perfil.estadoCuenta === 'PENDIENTE' || perfil.estadoCuenta === 'EN_REVISION')) {
      mostrarPantallaEsperaAprobacion();
      return;
    }

    renderProfileSelector(handleProfileSelected);
  } catch (postErr) {
    console.error('Error cargando sesión tras biometría:', postErr);
    if (statusEl) statusEl.textContent = postErr.message || 'Error al cargar la sesión';
  }
}

export function verificarPromptBiometria(uid) {
  if (!uid || !isBiometricSupported()) return;
  if (hasBiometricRegistered(uid)) return;
  if (localStorage.getItem(`11fut_bio_skip_${uid}`) === 'true') return;
  const modalBio = document.getElementById('modal-bio-register');
  if (modalBio) modalBio.style.display = 'flex';
}

export async function ejecutarRegistroBiometria() {
  const modalBio = document.getElementById('modal-bio-register');
  const user = auth && auth.currentUser ? auth.currentUser : null;
  const uid = user ? user.uid : (_transientBioCreds?.uid || 'default_user');
  const creds = _transientBioCreds && _transientBioCreds.secret
    ? _transientBioCreds
    : (user && user.email ? { email: user.email, secret: '' } : null);
  try {
    const ok = await registerBiometric(uid, creds);
    if (ok) {
      actualizarIndicadorBiometriaLogin();
      mostrarNotificacionApp('Biometría Vinculada', '✅ Podrás iniciar sesión usando tu huella o Face ID desde la pantalla de ingreso.', true);
      if (modalBio) modalBio.style.display = 'none';
    } else {
      mostrarNotificacionApp('Biometría', 'No se pudo completar el registro biométrico.', false);
    }
  } catch (e) {
    mostrarNotificacionApp('Error Biometría', e.message || 'Error al registrar biometría.', false);
  }
}

export function cerrarModalBiometria() {
  const uid = (auth && auth.currentUser && auth.currentUser.uid) || _transientBioCreds?.uid || null;
  if (uid) {
    localStorage.setItem(`11fut_bio_skip_${uid}`, 'true');
  }
  const modalBio = document.getElementById('modal-bio-register');
  if (modalBio) modalBio.style.display = 'none';
}

export function actualizarVisibilidadPestanasRol() {
  const isMaster = isSuperAdmin();
  const profActivo = currentProfile || (perfil.profiles || []).find(p => p.id === localStorage.getItem('11fut_active_profile_id')) || (perfil.profiles && perfil.profiles[0]);
  if (profActivo && !currentProfile) {
    setCurrentProfile(profActivo);
  }
  // esAdminRol: basado en rol ADMIN o cuenta con 1 solo DT
  const esAdminRol = esAdminOEntrenadorUnico(profActivo);
  const maxContratado = isMaster ? 8 : (perfil.maxPerfiles || 1);

  const tab1 = document.getElementById('tab-1'); // Táctica
  const tab2 = document.getElementById('tab-2'); // Citación
  const tab3 = document.getElementById('tab-3'); // Plantel
  const tab4 = document.getElementById('tab-4'); // Stats
  const tab5 = document.getElementById('tab-5'); // Historial
  const tab6 = document.getElementById('tab-6'); // Entrenamientos
  const tab7 = document.getElementById('tab-7'); // Panel Admin
  const tab8 = document.getElementById('tab-8'); // Súper Admin
  const tab9 = document.getElementById('tab-9'); // Fisioterapia / Enfermería
  const tab10 = document.getElementById('tab-10'); // Preparador de Porteros
  const btnModoPartido = document.getElementById('btn-modo-partido');
  const esFisioRol = profActivo && (profActivo.rol === 'FISIO' || profActivo.id === 'fisio');
  const esGkCoachRol = profActivo && (profActivo.rol === 'GK_COACH' || profActivo.id === 'gk_coach');

  // SÚPER ADMIN (CUENTA MASTER PLATAFORMA SAAS):
  // Desacoplado al 100% de la gestión deportiva (no ve pizarra táctica, plantel, convocatorias, etc.)
  if (isMaster) {
    if (tab1) tab1.style.display = 'none';
    if (tab2) tab2.style.display = 'none';
    if (tab3) tab3.style.display = 'none';
    if (tab4) tab4.style.display = 'none';
    if (tab5) tab5.style.display = 'none';
    if (tab6) tab6.style.display = 'none';
    if (tab7) tab7.style.display = 'none';
    if (tab8) tab8.style.display = 'block';
    if (tab9) tab9.style.display = 'none';
    if (tab10) tab10.style.display = 'none';
    if (btnModoPartido) btnModoPartido.style.display = 'none';

    const selCat = document.getElementById('header-category-selector');
    if (selCat) selCat.style.display = 'none';
    const btnSwitchProf = document.getElementById('btn-switch-profile');
    if (btnSwitchProf) btnSwitchProf.style.display = 'none';
    const btnCfg = document.getElementById('btn-config');
    if (btnCfg) btnCfg.style.display = 'none';
    const bannerRenov = document.getElementById('banner-renovacion');
    if (bannerRenov) bannerRenov.style.display = 'none';
    return;
  }

  const navContainer = document.querySelector('.header-nav-container');
  const selCatHeader = document.getElementById('header-category-selector');

  // PERFIL CLÍNICO: FISIOTERAPIA Y ENFERMERÍA (PORTAL AISLADO)
  if (esFisioRol) {
    if (navContainer) navContainer.style.display = 'none';
    if (selCatHeader) selCatHeader.style.display = 'none';
    if (tab1) tab1.style.display = 'none';
    if (tab2) tab2.style.display = 'none';
    if (tab3) tab3.style.display = 'none';
    if (tab4) tab4.style.display = 'none';
    if (tab5) tab5.style.display = 'none';
    if (tab6) tab6.style.display = 'none';
    if (tab7) tab7.style.display = 'none';
    if (tab8) tab8.style.display = 'none';
    if (tab9) tab9.style.display = 'block';
    if (tab10) tab10.style.display = 'none';
    if (btnModoPartido) btnModoPartido.style.display = 'none';
    const btnCfg = document.getElementById('btn-config');
    if (btnCfg) btnCfg.style.display = 'none';
    return;
  }

  // PERFIL ESPECIALIZADO: PREPARADOR DE PORTEROS (PORTAL AISLADO)
  if (esGkCoachRol) {
    if (navContainer) navContainer.style.display = 'none';
    if (selCatHeader) selCatHeader.style.display = 'none';
    if (tab1) tab1.style.display = 'none';
    if (tab2) tab2.style.display = 'none';
    if (tab3) tab3.style.display = 'none';
    if (tab4) tab4.style.display = 'none';
    if (tab5) tab5.style.display = 'none';
    if (tab6) tab6.style.display = 'none';
    if (tab7) tab7.style.display = 'none';
    if (tab8) tab8.style.display = 'none';
    if (tab9) tab9.style.display = 'none';
    if (tab10) tab10.style.display = 'block';
    if (btnModoPartido) btnModoPartido.style.display = 'none';
    const btnCfg = document.getElementById('btn-config');
    if (btnCfg) btnCfg.style.display = 'none';
    return;
  }

  if (navContainer) navContainer.style.display = '';
  if (selCatHeader) selCatHeader.style.display = '';
  const btnCfgNormal = document.getElementById('btn-config');
  if (btnCfgNormal) btnCfgNormal.style.display = 'inline-flex';

  // CUENTAS DE 1 SOLO PERFIL (Plan DT Individual):
  // El entrenador independiente trabaja directo en sus herramientas de cancha (Tabs 1 a 6 + Modo Partido)
  // El Tab 7 (Panel Director Deportivo) queda reservado para planes de Club / Academia
  if (maxContratado === 1) {
    if (tab1) tab1.style.display = 'block';
    if (tab2) tab2.style.display = 'block';
    if (tab3) tab3.style.display = 'block';
    if (tab4) tab4.style.display = 'block';
    if (tab5) tab5.style.display = 'block';
    if (tab6) tab6.style.display = 'block';
    if (tab7) tab7.style.display = 'none';
    if (tab8) tab8.style.display = 'none';
    if (tab9) tab9.style.display = 'none';
    if (tab10) tab10.style.display = 'none';
    if (btnModoPartido) btnModoPartido.style.display = 'flex';
    return;
  }

  // CUENTAS DE MÚLTIPLES PERFILES:
  if (esAdminRol) {
    // El Director Deportivo / Coordinador (ADMIN) ve sus pestañas ejecutivas y de coordinación:
    if (tab1) tab1.style.display = 'none';
    if (tab2) tab2.style.display = 'none';
    if (tab3) tab3.style.display = 'none';
    if (tab4) tab4.style.display = 'none';
    if (tab5) tab5.style.display = 'none';
    if (tab6) tab6.style.display = 'block'; // Entrenamientos (programar sesiones al club)
    if (tab7) tab7.style.display = 'block'; // Panel Admin
    if (tab8) tab8.style.display = 'none';
    if (tab9) tab9.style.display = tienePlanFisioterapia(maxContratado) ? 'block' : 'none';
    if (tab10) tab10.style.display = tienePlanFisioterapia(maxContratado) ? 'block' : 'none';

    if (btnModoPartido) btnModoPartido.style.display = 'none';
  } else {
    // Para Perfiles DT (Entrenadores):
    // Muestra todas las pestañas de trabajo técnico diario con Modo Partido
    if (tab1) tab1.style.display = 'block';
    if (tab2) tab2.style.display = 'block';
    if (tab3) tab3.style.display = 'block';
    if (tab4) tab4.style.display = 'block';
    if (tab5) tab5.style.display = 'block';
    if (tab6) tab6.style.display = 'block';
    if (tab7) tab7.style.display = 'none';
    if (tab8) tab8.style.display = 'none';
    if (tab9) tab9.style.display = 'none';
    if (tab10) tab10.style.display = 'none';

    const s7 = document.getElementById('s7');
    const s8 = document.getElementById('s8');
    if (s7) s7.style.display = 'none';
    if (s8) s8.style.display = 'none';

    if (btnModoPartido) btnModoPartido.style.display = 'flex';
  }
}

// handleProfileSelected: disponible en scope de módulo para login, registro y onAuthStateChanged
function handleProfileSelected(prof) {
  if (prof) {
    setCurrentProfile(prof);
    aplicarPerfil();
    if (prof.id) {
      localStorage.setItem('11fut_active_profile_id', prof.id);
    }
  }
  const loginSc = document.getElementById('login-screen');
  if (loginSc) loginSc.style.display = 'none';
  const mainApp = document.getElementById('main-app');
  if (mainApp) mainApp.style.display = 'block';
  const profScreen = document.getElementById('profile-selector-overlay') || document.getElementById('profile-selector-screen');
  if (profScreen) profScreen.style.display = 'none';

  verificarMembresiaYLock();
  actualizarVisibilidadPestanasRol();

  if (prof && prof.categoria) {
    setCategoriaActiva(prof.categoria);
  }
  renderSelectorCategoria();
  refrescarTodaLaVista();

  const isMaster = isSuperAdmin();
  if (isMaster) {
    switchTab(8, true);
  } else if (prof && (prof.rol === 'FISIO' || prof.id === 'fisio')) {
    switchTab(9, true);
  } else if (prof && (prof.rol === 'GK_COACH' || prof.id === 'gk_coach')) {
    switchTab(10, true);
  } else {
    // Restaurar la pestaña exacta donde estaba el usuario según el URL Hash (#tactica, #stats, etc.)
    const currentHash = window.location.hash || '';
    const tabFromHash = ROUTE_TABS[currentHash];

    if (typeof tabFromHash === 'number') {
      switchTab(tabFromHash, true);
    } else {
      const maxContratado = perfil.maxPerfiles || 1;
      const esAdminRol = esAdminOEntrenadorUnico(prof);
      const dtActivos = (perfil.profiles || []).filter(p => p.rol === 'DT').length;
      if (prof && prof.rol === 'ADMIN' && dtActivos > 0) {
        switchTab(7, true);
      } else {
        switchTab(1, true);
      }
    }
  }

  // Biometría desacoplada de perfiles: nunca solicitar biometría al elegir o cambiar de perfil
}




async function initApp() {
  // Detect Public Profile Mode INMEDIATAMENTE (Cero flash de Login)
  const urlParams = new URLSearchParams(window.location.search);
  const isPublicMode = urlParams.has('public') ||
    urlParams.has('publico') ||
    (window.location.hash || '').includes('public') ||
    document.documentElement.classList.contains('is-public-mode');

  if (isPublicMode) {
    document.documentElement.classList.add('is-public-mode');
    setPublicViewActive(true);
    _ocultarTodasLasPantallas();
    const loginSc = document.getElementById('login-screen');
    if (loginSc) loginSc.style.display = 'none';
    const mainApp = document.getElementById('main-app');
    if (mainApp) mainApp.style.display = 'none';
    const pubSc = document.getElementById('public-profile-screen');
    if (pubSc) pubSc.style.display = 'block';

    const publicVal = urlParams.get('public') || urlParams.get('publico') || 'true';
    const profParam = urlParams.get('profile');
    const catParam = urlParams.get('cat');
    cargarPerfilPublico(publicVal, profParam, catParam);
    return;
  } else {
    document.documentElement.classList.remove('is-public-mode');
    setPublicViewActive(false);
  }

  autoLoadLocal();
  aplicarPerfil();
  aplicarTema(localStorage.getItem('11fut_theme') || 'dark');
  actualizarIndicadorBiometriaLogin();
  cargarKits().catch(console.error);
  renderMarquesinasDinamicas().catch(console.error);











  if (urlParams.get('logout') === 'true') {
    clearLocalStoragePreservingBiometric();
    sessionStorage.clear();
  }

  // Restauración instantánea para que F5 no parpadee al login screen
  const localProfId = localStorage.getItem('11fut_active_profile_id') || localStorage.getItem('11fut_current_profile_id');
  const tieneConfigPrevia = (perfil.categorias && perfil.categorias.length > 0) || (perfil.club && perfil.club !== '11FUT MANAGER' && perfil.club !== 'Nuevo Club');
  if (tieneConfigPrevia) {
    perfil.wizardCompletado = true;
  }
  const localEmail = localStorage.getItem('11fut_user_email');
  const isMasterLocal = isSuperAdmin();

  if (isMasterLocal) {
    activarVistaExclusivaSuperAdmin(false);
  } else if (localEmail && localEmail.trim().toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) {
    // Esperar confirmación criptográfica de Firebase Auth sin mostrar interfaz de club ni botones flotantes
    document.documentElement.classList.add('is-superadmin-mode');
    _ocultarTodasLasPantallas();
  } else if (window.location.hash === '#verificar-email' && localEmail) {
    _ocultarTodasLasPantallas();
    mostrarPantallaVerificacionEmail({ email: localEmail });
  } else if (window.location.hash === '#cuenta-cancelada') {
    _ocultarTodasLasPantallas();
    mostrarPantallaCuentaCancelada();
  } else if (window.location.hash === '#pendiente-aprobacion') {
    _ocultarTodasLasPantallas();
    mostrarPantallaEsperaAprobacion();
  } else if (localProfId) {
    const loginSc = document.getElementById('login-screen');
    if (loginSc) loginSc.style.display = 'none';
    const mainApp = document.getElementById('main-app');
    if (mainApp) mainApp.style.display = 'block';
    aplicarPerfil();

    const currentHash = window.location.hash || '';
    if (currentHash === '#profiles' || currentHash === '#perfiles') {
      renderProfileSelector(handleProfileSelected, true);
    } else {
      const foundProfile = (perfil.profiles || []).find(p => p.id === localProfId) || (perfil.profiles && perfil.profiles[0]) || { id: localProfId, nombre: perfil.club || 'Entrenador', rol: 'ADMIN' };
      if (foundProfile) {
        handleProfileSelected(foundProfile);
      }
    }
  } else {
    // Si no hay sesión local verificada activa, SIEMPRE mostrar login-screen (NUNCA dejar pantalla vacía)
    const loginSc = document.getElementById('login-screen');
    if (loginSc) loginSc.style.display = 'flex';
    const mainApp = document.getElementById('main-app');
    if (mainApp) mainApp.style.display = 'none';
  }

  const ocultarBootSplash = () => {
    const splash = document.getElementById('app-boot-splash');
    if (!splash || splash.classList.contains('is-hidden')) return;
    splash.classList.add('is-hidden');
    setTimeout(() => { splash.style.display = 'none'; }, 360);
  };
  setTimeout(ocultarBootSplash, 4500);

  // Persistencia de Sesión con Firebase Auth (No se cierra al recargar F5)
  onAuthStateChanged(auth, async (user) => {
    const isPublic = new URLSearchParams(window.location.search).has('public') ||
      new URLSearchParams(window.location.search).has('publico') ||
      (window.location.hash || '').includes('public') ||
      document.documentElement.classList.contains('is-public-mode') ||
      isPublicViewActive;
    if (isPublic) {
      document.documentElement.classList.add('is-public-mode');
      const loginSc = document.getElementById('login-screen');
      if (loginSc) loginSc.style.display = 'none';
      const mainApp = document.getElementById('main-app');
      if (mainApp) mainApp.style.display = 'none';
      const pubSc = document.getElementById('public-profile-screen');
      if (pubSc) pubSc.style.display = 'block';
      ocultarBootSplash();
      return;
    }
    const modalReg = document.getElementById('modal-register');
    if (modalReg && (modalReg.style.display === 'flex' || modalReg.style.display === 'block')) {
      ocultarBootSplash();
      return;
    }

    if (user && user.email) {
      const isMaster = user.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();

      setUserEmail(user.email);
      await cargarFirebase();
      await limpiarDocumentosObsoletosFirebase();

      if (isMaster) {
        activarVistaExclusivaSuperAdmin(true);
        ocultarBootSplash();
        return;
      }
      document.documentElement.classList.remove('is-superadmin-mode');

      // 1. PRIMER FILTRO DE SEGURIDAD: El correo DEBE estar verificado (en local se auto-aprueba)
      const isLocal = esEntornoLocal();
      if (!user.emailVerified && !isMaster) {
        if (isLocal) {
          await autoAprobarEnEmuladorLocal(user);
          localStorage.setItem('11fut_email_verified', 'true');
        } else {
          localStorage.removeItem('11fut_email_verified');
          _ocultarTodasLasPantallas();
          mostrarPantallaVerificacionEmail(user);
          ocultarBootSplash();
          return;
        }
      } else {
        localStorage.setItem('11fut_email_verified', 'true');
      }

      // Si la cuenta estaba erróneamente en PENDIENTE sin pagos reportados, habilitar su periodo de prueba oficial (3 días)
      if (perfil.estadoCuenta === 'PENDIENTE' && !perfil.pagoReportado && !perfil.reportePago) {
        perfil.estadoCuenta = 'PRUEBA';
        if (!perfil.fechaVencimiento) {
          perfil.fechaVencimiento = generarFechaVencimientoPrueba();
        }
        await guardarFirebase();
      }

      // 2. Si no ha completado el Wizard de su club
      const tieneConfiguracionPrevia = (perfil.categorias && perfil.categorias.length > 0) || (perfil.club && perfil.club !== '11FUT MANAGER' && perfil.club !== 'Nuevo Club');
      if (tieneConfiguracionPrevia) {
        perfil.wizardCompletado = true;
      }

      if (!perfil.wizardCompletado && !isMaster) {
        _ocultarTodasLasPantallas();
        aplicarPerfil();
        abrirOnboardingWizard(true);
        ocultarBootSplash();
        return;
      }

      // 3. Si la cuenta fue cancelada por la administración
      if ((perfil.estadoCuenta === 'CANCELADA' || perfil.estadoCuenta === 'CANCELADO' || perfil.cancelada) && !isMaster) {
        _ocultarTodasLasPantallas();
        mostrarPantallaCuentaCancelada();
        ocultarBootSplash();
        return;
      }

      // 4. Si está en estado EN_REVISION o PENDIENTE con pago reportado
      if ((perfil.estadoCuenta === 'EN_REVISION' || (perfil.estadoCuenta === 'PENDIENTE' && perfil.pagoReportado)) && !isMaster) {
        _ocultarTodasLasPantallas();
        mostrarPantallaEsperaAprobacion();
        ocultarBootSplash();
        return;
      }

      const emailVerifScreen = document.getElementById('email-verification-screen');
      if (emailVerifScreen) emailVerifScreen.style.display = 'none';
      const pendingScreen = document.getElementById('pending-approval-screen');
      if (pendingScreen) pendingScreen.style.display = 'none';

      const loginSc = document.getElementById('login-screen');
      if (loginSc) loginSc.style.display = 'none';
      const mainApp = document.getElementById('main-app');
      if (mainApp) mainApp.style.display = 'block';
      aplicarPerfil();

      verificarMembresiaYLock();

      const currentHash = window.location.hash || '';
      if (currentHash === '#profiles' || currentHash === '#perfiles') {
        renderProfileSelector(handleProfileSelected, true);
        ocultarBootSplash();
        return;
      }

      const activeProfId = localStorage.getItem('11fut_active_profile_id');
      const foundProfile = (perfil.profiles || []).find(p => p.id === activeProfId) || (perfil.profiles && perfil.profiles[0]);

      if (foundProfile) {
        const profScreen = document.getElementById('profile-selector-overlay') || document.getElementById('profile-selector-screen');
        if (profScreen) profScreen.style.display = 'none';
        handleProfileSelected(foundProfile);
      } else {
        renderProfileSelector(handleProfileSelected);
      }
      ocultarBootSplash();

      // ── ESCUCHA EN TIEMPO REAL: Si el Súper Admin borra o cancela la cuenta, cerrar sesión inmediatamente (<100ms) ──
      if (!isMaster && user && user.uid) {
        if (window._unsubAccountLive) {
          try { window._unsubAccountLive(); } catch (e) { }
        }

        const pubKey = `usr_${user.uid}`;
        const emailKey = user.email ? user.email.toLowerCase().replace(/[^a-zA-Z0-9_-]/g, '_') : null;

        const handleLiveSnap = (snap) => {
          if (!snap.exists()) {
            // El documento fue borrado de Firebase
            perfil.estadoCuenta = 'CANCELADA';
            perfil.cancelada = true;
            mostrarPantallaCuentaCancelada();
            return;
          }
          const d = snap.data() || {};
          const p = d.perfil || {};
          const est = d.estadoCuenta || p.estadoCuenta;
          const fVenc = d.fechaVencimiento || p.fechaVencimiento;
          const maxP = d.maxPerfiles || p.maxPerfiles;
          const clubNom = d.club || p.club;

          if (est === 'CANCELADA' || est === 'CANCELADO' || d.cancelada || p.cancelada) {
            perfil.estadoCuenta = 'CANCELADA';
            perfil.cancelada = true;
            mostrarPantallaCuentaCancelada();
            return;
          }

          let huboCambios = false;

          if (est && est !== perfil.estadoCuenta) {
            perfil.estadoCuenta = est;
            huboCambios = true;
          }
          if (fVenc && fVenc !== perfil.fechaVencimiento) {
            perfil.fechaVencimiento = fVenc;
            huboCambios = true;
          }
          if (maxP && maxP !== perfil.maxPerfiles) {
            perfil.maxPerfiles = maxP;
            asegurarPerfilFisioterapia();
            huboCambios = true;
          }
          if (p.comunicadoAdmin !== undefined) {
            perfil.comunicadoAdmin = p.comunicadoAdmin;
            actualizarBannerComunicadoAdmin();
          }
          if (clubNom && (!perfil.club || perfil.club === '11FUT MANAGER' || perfil.club === 'Club Registrado')) {
            perfil.club = clubNom;
            huboCambios = true;
          }

          if (huboCambios) {
            autoSaveLocal();
            verificarMembresiaYLock();
            aplicarPerfil();
            actualizarVisibilidadPestanasRol();
            const cfgModal = document.getElementById('config-modal');
            if (cfgModal && cfgModal.style.display === 'flex') {
              abrirConfig();
            }

            // Si estaba en pantalla de espera de aprobación y el estado ya es ACTIVO o PRUEBA
            const pendingScreen = document.getElementById('pending-approval-screen');
            if (pendingScreen && pendingScreen.style.display !== 'none' && (perfil.estadoCuenta === 'ACTIVO' || perfil.estadoCuenta === 'PRUEBA')) {
              pendingScreen.style.display = 'none';
              const mainApp = document.getElementById('main-app');
              if (mainApp) mainApp.style.display = 'block';
              if (perfil.wizardCompletado) {
                renderProfileSelector(handleProfileSelected);
              } else {
                abrirOnboardingWizard(true);
              }
            }
          }
        };

        const u1 = onSnapshot(doc(db, 'publicos', pubKey), handleLiveSnap, () => { });
        const u2 = emailKey ? onSnapshot(doc(db, 'publicos', emailKey), handleLiveSnap, () => { }) : () => { };
        const u3 = onSnapshot(doc(db, 'usuarios', user.uid), handleLiveSnap, () => { });

        window._unsubAccountLive = () => {
          try { u1(); u2(); u3(); } catch (e) { }
        };
      }
    } else {
      // Usuario desautenticado o sesión inexistente: limpiar estado y mostrar pantalla de login garantizada
      // Si estamos en perfil público, JAMÁS mostrar login screen
      const isPublic = new URLSearchParams(window.location.search).has('public') ||
        new URLSearchParams(window.location.search).has('publico') ||
        (window.location.hash || '').includes('public') ||
        document.documentElement.classList.contains('is-public-mode') ||
        isPublicViewActive;
      if (isPublic) {
        ocultarBootSplash();
        return;
      }
      document.documentElement.classList.remove('is-superadmin-mode');
      const s8El = document.getElementById('s8');
      if (s8El) s8El.style.display = 'none';
      localStorage.removeItem('11fut_active_profile_id');
      const wiz = document.getElementById('modal-onboarding-wizard');
      if (wiz) wiz.style.display = 'none';
      const emailVerifScreen = document.getElementById('email-verification-screen');
      if (emailVerifScreen) emailVerifScreen.style.display = 'none';
      const pendingScreen = document.getElementById('pending-approval-screen');
      if (pendingScreen) pendingScreen.style.display = 'none';
      const cancelScreen = document.getElementById('account-cancelled-screen');
      if (cancelScreen) cancelScreen.style.display = 'none';
      const mainApp = document.getElementById('main-app');
      if (mainApp) mainApp.style.display = 'none';
      const loginSc = document.getElementById('login-screen');
      if (loginSc) loginSc.style.display = 'flex';
      ocultarBootSplash();
    }
  });


  // Bind Notification Bell
  document.getElementById('btn-notificaciones-bell')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const dropdown = document.getElementById('dropdown-notificaciones');
    if (dropdown) {
      const isVisible = dropdown.style.display === 'block';
      dropdown.style.display = isVisible ? 'none' : 'block';
    }
  });

  document.addEventListener('click', (e) => {
    const dropdown = document.getElementById('dropdown-notificaciones');
    const bellBtn = document.getElementById('btn-notificaciones-bell');
    if (dropdown && bellBtn && !dropdown.contains(e.target) && !bellBtn.contains(e.target)) {
      dropdown.style.display = 'none';
    }
  });

  document.getElementById('btn-limpiar-notifs')?.addEventListener('click', () => {
    limpiarHistorialNotificaciones();
  });


  // Bind Theme & Login

  document.getElementById('btn-toggle-theme')?.addEventListener('click', toggleTheme);
  document.getElementById('btn-login')?.addEventListener('click', login);
  document.getElementById('btn-bio-login')?.addEventListener('click', ejecutarLoginBiometrico);
  document.getElementById('btn-show-setup')?.addEventListener('click', abrirModalRegistro);
  document.getElementById('btn-cerrar-modal-reg')?.addEventListener('click', cerrarModalRegistro);
  document.getElementById('btn-confirm-register')?.addEventListener('click', ejecutarRegistroUsuario);

  document.getElementById('btn-reset-pin')?.addEventListener('click', abrirModalForgotPin);
  document.getElementById('btn-cerrar-modal-forgot')?.addEventListener('click', cerrarModalForgotPin);
  document.getElementById('btn-confirm-forgot')?.addEventListener('click', ejecutarRecuperarPin);

  document.getElementById('btn-register-bio-confirm')?.addEventListener('click', ejecutarRegistroBiometria);
  document.getElementById('btn-register-bio-skip')?.addEventListener('click', cerrarModalBiometria);
  document.getElementById('btn-cerrar-modal-bio')?.addEventListener('click', cerrarModalBiometria);


  // Bind Lock Overlay & Renewal Banner
  document.getElementById('btn-lock-wa')?.addEventListener('click', () => {
    const msg = encodeURIComponent(`Hola, quisiera solicitar la renovación de mi membresía en 11FUT MANAGER para mi club ${perfil.club || ''}.`);
    window.open(`https://wa.me/584241895407?text=${msg}`, '_blank');
  });

  document.getElementById('btn-renovar-wa-banner')?.addEventListener('click', () => {
    const msg = encodeURIComponent(`Hola, quisiera solicitar la renovación de mi membresía en 11FUT MANAGER para mi club ${perfil.club || ''}.`);
    window.open(`https://wa.me/584241895407?text=${msg}`, '_blank');
  });

  document.getElementById('btn-lock-fullscreen-pitch')?.addEventListener('click', () => {
    const lockEl = document.getElementById('overlay-lock-vencido');
    if (lockEl) lockEl.style.display = 'none';
    switchTab(1);
    setModoPizarra(true);
    toggleFullscreen();
  });

  document.getElementById('btn-lock-logout')?.addEventListener('click', cerrarSesion);

  // Bind Onboarding Wizard
  window._mostrarProfileSelectorSetup = () => {
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('main-app').style.display = 'none';
    renderProfileSelector((prof) => {
      handleProfileSelected(prof);
    });
  };

  document.getElementById('btn-wiz-next')?.addEventListener('click', siguientePasoWizard);
  document.getElementById('btn-wiz-prev')?.addEventListener('click', anteriorPasoWizard);
  document.getElementById('btn-wiz-soporte-wa')?.addEventListener('click', abrirSoporteWhatsApp);



  // Bind Logo Upload in Wizard
  document.getElementById('uz-wiz-logo')?.addEventListener('click', () => document.getElementById('up-wiz-logo')?.click());
  document.getElementById('up-wiz-logo')?.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (file) {
      const url = await subirImagenCloudinary(file);
      if (url) {
        perfil.logo = url;
        const prev = document.getElementById('prev-wiz-logo');
        const img = document.getElementById('img-prev-wiz-logo');
        const ico = document.getElementById('ico-wiz-logo');
        if (img && prev && ico) {
          img.src = url;
          prev.style.display = 'block';
          ico.style.display = 'none';
        }
      }
    }
  });

  // Bind Category Selectors (Táctica, Plantel, Stats, Entrenamientos)
  document.getElementById('selector-categoria-tactica')?.addEventListener('change', (e) => cambiarCategoria(e.target.value));
  document.getElementById('squad-categoria-selector')?.addEventListener('change', (e) => cambiarCategoria(e.target.value));
  document.getElementById('stats-categoria-selector')?.addEventListener('change', (e) => cambiarCategoria(e.target.value));
  document.getElementById('training-categoria-selector')?.addEventListener('change', (e) => cambiarCategoria(e.target.value));

  // Bind Header Menu Button & Horizontal Nav Bar
  const headerMenuBtn = document.getElementById('btn-header-menu');
  const headerNavBar = document.getElementById('header-nav-bar');

  if (headerMenuBtn && headerNavBar) {
    headerMenuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      headerNavBar.classList.toggle('open');
    });

    document.addEventListener('click', (e) => {
      if (!headerNavBar.contains(e.target) && !headerMenuBtn.contains(e.target)) {
        headerNavBar.classList.remove('open');
      }
    });
  }

  // Bind Navigation Items 1 to 9 Direct
  [1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(n => {
    const tabEl = document.getElementById(`tab-${n}`);
    tabEl?.addEventListener('click', () => switchTab(n));
  });


  // Bind Tactics & Save Custom Scheme
  const eq = 'A';
  document.getElementById('vista-cancha-fs-A')?.addEventListener('change', (e) => setVistaCancha('A', e.target.value));
  document.getElementById('modo-pizarra-fs-A')?.addEventListener('change', (e) => setModoPizarra('A', e.target.value));
  document.getElementById('btn-add-mi-jugador-fs-A')?.addEventListener('click', () => agregarFichaLibre('A', 'local'));
  document.getElementById('btn-add-por-local-fs-A')?.addEventListener('click', () => agregarFichaLibre('A', 'por_local'));
  document.getElementById('btn-add-rival-fs-A')?.addEventListener('click', () => agregarFichaLibre('A', 'rival'));
  document.getElementById('btn-add-por-rival-fs-A')?.addEventListener('click', () => agregarFichaLibre('A', 'por_rival'));
  document.getElementById('btn-limpiar-libres-fs-A')?.addEventListener('click', () => limpiarFichasLibres('A'));
  document.getElementById('btn-sustitucion-fs-A')?.addEventListener('click', () => abrirModalSustitucion('A'));
  document.getElementById('btn-sustitucion-A')?.addEventListener('click', () => abrirModalSustitucion('A'));
  document.getElementById('btn-confirmar-sustitucion')?.addEventListener('click', () => ejecutarSustitucion('A'));
  document.getElementById('btn-cerrar-modal-sub')?.addEventListener('click', () => {
    const m = document.getElementById('modal-sustitucion');
    if (m) m.style.display = 'none';
  });

  document.getElementById('modo-A')?.addEventListener('change', () => {
    delete plantel.pos_custom_A;
    autoSaveLocal();
    actualizarTactica('A');
  });
  document.getElementById('esquema-A')?.addEventListener('change', (e) => {
    delete plantel.pos_custom_A;
    const nuevoVal = e.target.value;
    e.target.dataset.userSelected = 'true';
    plantel.esquema_A = nuevoVal;
    if (categoriasData && perfil.categoriaActiva && categoriasData[perfil.categoriaActiva]?.plantel) {
      categoriasData[perfil.categoriaActiva].plantel.esquema_A = nuevoVal;
    }
    autoSaveLocal();
    actualizarTactica('A');
  });
  document.getElementById('btn-save-esquema-A')?.addEventListener('click', () => guardarEsquemaCustom('A'));
  document.getElementById(`btn-share-tactica-${eq}`)?.addEventListener('click', (e) => compartirTactica(eq, e.target));
  document.getElementById(`btn-export-png-${eq}`)?.addEventListener('click', (e) => exportarPNG(eq, e.target));
  document.getElementById(`btn-limpiar-cancha-${eq}`)?.addEventListener('click', () => limpiarCanchaYBanco(eq));

  // Extended Drawing tools & Fullscreen bindings (usando onclick en HTML para evitar doble disparo)
  document.getElementById(`btn-undo-fs-${eq}`)?.addEventListener('click', () => undoCanvas(eq));
  document.getElementById(`btn-clear-fs-${eq}`)?.addEventListener('click', () => clearCanvas(eq));

  document.getElementById(`btn-w2-${eq}`)?.addEventListener('click', () => setLineWidth(eq, 2));
  document.getElementById(`btn-w4-${eq}`)?.addEventListener('click', () => setLineWidth(eq, 4));
  document.getElementById(`btn-w7-${eq}`)?.addEventListener('click', () => setLineWidth(eq, 7));
  document.getElementById(`btn-dash-${eq}`)?.addEventListener('click', (e) => {
    const isDashed = !e.target.classList.contains('active');
    setLineDash(eq, isDashed);
  });

  document.getElementById(`btn-add-balon-${eq}`)?.addEventListener('click', () => agregarFichaLibre(eq, 'balon'));
  document.getElementById(`btn-add-cono-${eq}`)?.addEventListener('click', () => agregarFichaLibre(eq, 'cono'));

  document.getElementById(`btn-add-balon-fs-${eq}`)?.addEventListener('click', () => agregarFichaLibre(eq, 'balon'));
  document.getElementById(`btn-add-cono-fs-${eq}`)?.addEventListener('click', () => agregarFichaLibre(eq, 'cono'));
  document.getElementById(`btn-add-mina-fs-${eq}`)?.addEventListener('click', () => agregarFichaLibre(eq, 'mina'));
  document.getElementById(`btn-add-valla-fs-${eq}`)?.addEventListener('click', () => agregarFichaLibre(eq, 'valla'));
  document.getElementById(`btn-add-porteria-grande-fs-${eq}`)?.addEventListener('click', () => agregarFichaLibre(eq, 'porteria_grande'));
  document.getElementById(`btn-add-mini-porteria-fs-${eq}`)?.addEventListener('click', () => agregarFichaLibre(eq, 'mini_porteria'));

  document.getElementById(`btn-fs-${eq}`)?.addEventListener('click', () => toggleFullscreen(eq));
  document.getElementById(`btn-exit-fs-${eq}`)?.addEventListener('click', () => salirFullscreenTotal(eq));

  document.getElementById(`btn-toggle-drawer-fs-${eq}`)?.addEventListener('click', (e) => {
    e.stopPropagation();
    const drawer = document.getElementById(`fs-drawer-${eq}`);
    if (drawer) drawer.classList.toggle('open');
  });

  document.getElementById(`btn-toggle-drawer-bench-fs-${eq}`)?.addEventListener('click', (e) => {
    e.stopPropagation();
    const drawerBench = document.getElementById(`fs-drawer-bench-${eq}`);
    if (drawerBench) drawerBench.classList.toggle('open');
  });

  document.getElementById(`btn-rec-step-fs-${eq}`)?.addEventListener('click', () => grabarPasoAnimacion(eq));
  document.getElementById(`btn-play-anim-fs-${eq}`)?.addEventListener('click', () => reproducirAnimacion(eq));
  document.getElementById(`btn-stop-anim-fs-${eq}`)?.addEventListener('click', () => detenerAnimacion(eq));

  document.querySelectorAll(`#colors-fs-${eq} .color-dot`).forEach(dot => {
    dot.addEventListener('click', (e) => {
      document.querySelectorAll(`#colors-fs-${eq} .color-dot`).forEach(d => d.classList.remove('active'));
      e.target.classList.add('active');
      setDrawingColor(eq, e.target.dataset.color);
    });
  });

  document.querySelectorAll(`#colors-${eq} .color-dot`).forEach(el => {
    el.addEventListener('click', () => setDrawingColor(eq, el.dataset.color));
  });

  // Bind Citaciones
  document.getElementById('btn-maps-A')?.addEventListener('click', () => buscarMaps('A'));
  document.getElementById('btn-wa-A')?.addEventListener('click', () => enviarWA('A'));

  // Bind Squad
  document.getElementById('btn-guardar-squad')?.addEventListener('click', guardarSquad);
  document.getElementById('btn-export-pdf')?.addEventListener('click', exportarPDF);
  document.getElementById('btn-descargar-plantilla-excel')?.addEventListener('click', descargarPlantillaExcel);
  document.getElementById('btn-exportar-plantel-excel')?.addEventListener('click', exportarPlantelExcel);
  document.getElementById('btn-descargar-csv')?.addEventListener('click', descargarPlantillaExcel);
  document.getElementById('btn-eliminar-plantel')?.addEventListener('click', eliminarListadoPlantel);

  // Bind Stats
  document.getElementById('stat-search')?.addEventListener('input', renderStats);
  document.getElementById('btn-export-stats-excel')?.addEventListener('click', exportarEstadisticasExcel);
  document.getElementById('btn-export-stats-csv')?.addEventListener('click', exportarEstadisticasExcel);
  document.getElementById('btn-guardar-sm')?.addEventListener('click', guardarStatJugador);
  document.getElementById('btn-cerrar-sm')?.addEventListener('click', cerrarStatModal);

  // Bind Config Modal Trigger
  document.getElementById('btn-config')?.addEventListener('click', abrirConfig);
  document.getElementById('btn-cerrar-config')?.addEventListener('click', cerrarConfig);
  document.getElementById('btn-copy-public-link')?.addEventListener('click', copiarEnlacePublico);
  document.getElementById('btn-soporte-wa-kit')?.addEventListener('click', abrirSoporteWhatsApp);
  document.getElementById('btn-cfg-add-cat')?.addEventListener('click', agregarNuevaCategoriaConfig);
  document.getElementById('btn-switch-profile')?.addEventListener('click', () => {
    renderProfileSelector((prof) => {
      handleProfileSelected(prof);
    }, true);
  });

  document.getElementById('cfg-modo-predeterminado')?.addEventListener('change', (e) => {
    perfil.modoPredeterminado = e.target.value;
    renderEsquemaPredeterminadoUI();
    guardarEsquemaPredeterminadoConfig();
  });
  document.getElementById('cfg-esquema-predeterminado')?.addEventListener('change', () => {
    guardarEsquemaPredeterminadoConfig();
  });
  document.getElementById('uz-cfg-logo')?.addEventListener('click', () => document.getElementById('up-cfg-logo')?.click());
  document.getElementById('up-cfg-logo')?.addEventListener('change', () => guardarLogo(false));
  document.getElementById('btn-cfg-subir-logo')?.addEventListener('click', guardarLogo);

  document.getElementById('btn-cfg-cambiar-pin')?.addEventListener('click', cambiarPin);
  document.getElementById('btn-reset-stats')?.addEventListener('click', resetearStats);
  document.getElementById('btn-borrar-historial')?.addEventListener('click', borrarHistorial);
  document.getElementById('btn-cerrar-sesion')?.addEventListener('click', cerrarSesion);

  // Cierre intuitivo de modales con clic externo y tecla Escape
  ['modal', 'stat-modal', 'config-modal'].forEach(mId => {
    const el = document.getElementById(mId);
    if (el) {
      el.addEventListener('click', (e) => {
        if (e.target === el) el.style.display = 'none';
      });
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      ['modal', 'stat-modal', 'config-modal'].forEach(mId => {
        const el = document.getElementById(mId);
        if (el) el.style.display = 'none';
      });
    }
  });

  function initCookieConsent() {
    const banner = document.getElementById('cookie-consent-banner');
    const btnAccept = document.getElementById('btn-accept-cookies');
    const btnReject = document.getElementById('btn-reject-cookies');
    if (!banner) return;

    const consent = localStorage.getItem('11fut_cookie_consent');
    if (!consent) {
      banner.style.display = 'block';
    }

    btnAccept?.addEventListener('click', () => {
      localStorage.setItem('11fut_cookie_consent', 'accepted');
      banner.style.display = 'none';
      if (typeof window.gtag === 'function') {
        window.gtag('consent', 'update', {
          'analytics_storage': 'granted'
        });
      }
    });

    btnReject?.addEventListener('click', () => {
      localStorage.setItem('11fut_cookie_consent', 'essential_only');
      banner.style.display = 'none';
      if (typeof window.gtag === 'function') {
        window.gtag('consent', 'update', {
          'analytics_storage': 'denied'
        });
      }
    });
  }

  initCookieConsent();
  restaurarPestanaDesdeURL();
  initIOSInstallBanner();
}


function initIOSInstallBanner() {
  try {
    const ua = window.navigator.userAgent.toLowerCase();
    const isIOS = /iphone|ipad|ipod/.test(ua);
    const isStandalone = window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
    const isDismissed = localStorage.getItem('11fut_ios_banner_dismissed') === 'true';

    if (isIOS && !isStandalone && !isDismissed) {
      const banner = document.getElementById('ios-pwa-install-banner');
      if (banner) {
        setTimeout(() => {
          banner.style.display = 'flex';
        }, 1500);

        document.getElementById('btn-close-ios-banner')?.addEventListener('click', () => {
          banner.style.display = 'none';
          localStorage.setItem('11fut_ios_banner_dismissed', 'true');
        });
      }
    }
  } catch (err) {
    console.debug('iOS install banner check', err);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

export function registrarEventoGA(eventName, eventParams = {}) {
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    window.gtag('event', eventName, eventParams);
  }
}
window.registrarEventoGA = registrarEventoGA;

