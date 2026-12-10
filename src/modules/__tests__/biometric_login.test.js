import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('../../services/firebase.js', () => ({
  db: null,
  auth: { currentUser: null },
  guardarFirebase: vi.fn(async () => true),
  hashPin: vi.fn(async (s) => 'h_' + s),
  getPublicId: vi.fn(() => 'pub_1'),
}));

import {
  isBiometricSupported,
  registerBiometric,
  loginBiometric,
  hasBiometricRegistered,
  unlinkBiometric,
  clearLocalStoragePreservingBiometric,
  updateBiometricSecretIfLinked,
} from '../biometric.js';
import { renderProfileSelector } from '../profileSelector.js';
import { updatePerfil, DEFAULT_PERFIL } from '../state.js';

describe('Enlace Biométrico exclusivo para Inicio de Sesión y aislamiento de PIN de Perfiles', () => {
  const fakeRawId = new Uint8Array([11, 22, 33, 44, 55, 66, 77, 88, 99, 110, 121, 132]).buffer;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    document.body.innerHTML = '<div id="modal-bio-register" style="display:none;"></div>';
    window.PublicKeyCredential = function PublicKeyCredential() {};
    Object.defineProperty(navigator, 'credentials', {
      configurable: true,
      value: {
        create: vi.fn(async () => ({
          id: 'cred_11fut_test',
          rawId: fakeRawId,
          type: 'public-key',
          response: {},
        })),
        get: vi.fn(async () => ({
          id: 'cred_11fut_test',
          rawId: fakeRawId,
          type: 'public-key',
          response: {},
        })),
      },
    });
    updatePerfil({ ...DEFAULT_PERFIL });
  });

  it('vincula huella/Face ID cifrando credenciales con AES-GCM, sobrevive a Cerrar Sesión y autentica tras WebAuthn', async () => {
    expect(isBiometricSupported()).toBe(true);
    expect(hasBiometricRegistered('uid_club_1')).toBe(false);

    const ok = await registerBiometric('uid_club_1', {
      email: 'dt@miclub.com',
      secret: 'ClaveSecreta2026',
    });
    expect(ok).toBe(true);
    expect(hasBiometricRegistered('uid_club_1')).toBe(true);

    // Verificar que la contraseña NUNCA esté en texto plano en localStorage
    const rawVaultStr = localStorage.getItem('11fut_bio_vault');
    expect(rawVaultStr).toBeTruthy();
    expect(rawVaultStr).not.toContain('ClaveSecreta2026');

    // Simular datos de sesión activa y luego Cerrar Sesión
    localStorage.setItem('11fut_perfil', '{"club":"Mi Club"}');
    localStorage.setItem('11fut_active_profile_id', 'admin');
    clearLocalStoragePreservingBiometric();

    expect(localStorage.getItem('11fut_perfil')).toBeNull();
    expect(localStorage.getItem('11fut_active_profile_id')).toBeNull();
    expect(hasBiometricRegistered()).toBe(true);

    // Iniciar sesión con biometría desde pantalla de login (sin uid activo)
    const res = await loginBiometric(null);
    expect(navigator.credentials.get).toHaveBeenCalledTimes(1);
    expect(res).toEqual({
      success: true,
      uid: 'uid_club_1',
      email: 'dt@miclub.com',
      secret: 'ClaveSecreta2026',
    });

    // Actualizar contraseña de cuenta actualiza la bóveda cifrada
    const updated = await updateBiometricSecretIfLinked('uid_club_1', 'dt@miclub.com', 'NuevaClave999');
    expect(updated).toBe(true);
    const res2 = await loginBiometric('uid_club_1');
    expect(res2.secret).toBe('NuevaClave999');

    // Desvincular elimina el enlace del dispositivo
    unlinkBiometric('uid_club_1');
    expect(hasBiometricRegistered()).toBe(false);
  });

  it('aísla las casillas OTP de PIN de perfiles de type="password" y nunca dispara biometría al ingresar a un perfil', async () => {
    vi.useFakeTimers();
    updatePerfil({
      ...DEFAULT_PERFIL,
      club: 'Academia Elite',
      maxPerfiles: 2,
      profiles: [
        { id: 'admin', nombre: 'Director Deportivo', rol: 'ADMIN', pin: '2580' },
        { id: 'dt_1', nombre: 'DT Sub-15', rol: 'DT', pin: '1234', categoria: 'Sub-15' },
      ],
    });

    const onSelected = vi.fn();
    renderProfileSelector(onSelected);

    const otp0 = document.getElementById('otp-input-0');
    const otp1 = document.getElementById('otp-input-1');
    const otp2 = document.getElementById('otp-input-2');
    const otp3 = document.getElementById('otp-input-3');

    // Ninguna casilla del PIN de perfil usa type="password" ni autocomplete="one-time-code"
    [otp0, otp1, otp2, otp3].forEach((inp) => {
      expect(inp.type).toBe('tel');
      expect(inp.getAttribute('autocomplete')).toBe('off');
      expect(inp.getAttribute('data-lpignore')).toBe('true');
      expect(inp.classList.contains('pin-masked-input')).toBe(true);
    });

    // Alternar Mostrar/Ocultar PIN mantiene type="tel" y solo cambia la máscara visual CSS
    window._toggleMaskOtpPin();
    expect(otp0.type).toBe('tel');
    expect(otp0.classList.contains('pin-masked-input')).toBe(false);
    window._toggleMaskOtpPin();
    expect(otp0.type).toBe('tel');
    expect(otp0.classList.contains('pin-masked-input')).toBe(true);

    // Seleccionar perfil e ingresar su PIN de 4 dígitos
    window._onSelectProfileCard('admin');
    ['2', '5', '8', '0'].forEach((d, idx) => {
      const el = document.getElementById(`otp-input-${idx}`);
      el.value = d;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });

    vi.advanceTimersByTime(350);
    expect(onSelected).toHaveBeenCalledTimes(1);
    expect(navigator.credentials.create).not.toHaveBeenCalled();
    expect(navigator.credentials.get).not.toHaveBeenCalled();
    expect(document.getElementById('modal-bio-register').style.display).toBe('none');
    vi.useRealTimers();
  });
});
