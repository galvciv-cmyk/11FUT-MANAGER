import { describe, it, expect, vi, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';

let authCallback = null;

vi.mock('../../services/firebase.js', () => ({
  auth: { currentUser: null },
  db: {},
  useEmulator: false,
  hashPin: vi.fn(async (s) => 'hashed_' + s),
  cargarFirebase: vi.fn(async () => true),
  guardarFirebase: vi.fn(async () => true),
  cargarFirebasePublico: vi.fn(async () => false),
  limpiarDocumentosObsoletosFirebase: vi.fn(async () => {}),
}));

vi.mock('../../services/cloudinary.js', () => ({
  cargarKits: vi.fn(async () => {}),
  subirImagenCloudinary: vi.fn(async () => 'https://example.com/img.png'),
}));

vi.mock('../superAdmin.js', () => ({
  renderSuperAdminDashboard: vi.fn(() => {
    const c = document.getElementById('super-admin-content');
    if (c) c.innerHTML = '<h1>11FUT MANAGER — BACKOFFICE SAAS</h1>';
  }),
  renderMarquesinasDinamicas: vi.fn(async () => {}),
}));

vi.mock('firebase/auth', () => ({
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  sendEmailVerification: vi.fn(),
  applyActionCode: vi.fn(),
  signOut: vi.fn(async () => {}),
  onAuthStateChanged: vi.fn((_auth, cb) => {
    authCallback = cb;
    return () => {};
  }),
}));

vi.mock('firebase/firestore', () => ({
  doc: vi.fn(),
  setDoc: vi.fn(async () => {}),
  getDoc: vi.fn(async () => ({ exists: () => false })),
  getDocs: vi.fn(async () => ({ forEach: () => {} })),
  collection: vi.fn(),
  deleteDoc: vi.fn(async () => {}),
  onSnapshot: vi.fn(() => () => {}),
}));

describe('Aislamiento exclusivo de SuperAdmin y flujo onAuthStateChanged (main.js)', () => {
  beforeEach(() => {
    const htmlPath = path.resolve(process.cwd(), 'index.html');
    const html = fs.readFileSync(htmlPath, 'utf8');
    document.documentElement.innerHTML = html;
    document.documentElement.className = '';
    localStorage.clear();
    sessionStorage.clear();
    window.location.hash = '';
  });

  it('ejecuta onAuthStateChanged sin ReferenceError y muestra exclusivamente #s8 para SuperAdmin', async () => {
    const { SUPER_ADMIN_EMAIL } = await import('../state.js');
    await import('../../main.js');

    expect(typeof authCallback).toBe('function');

    // 1. Sesión cerrada (null): no debe lanzar ReferenceError por isPublicViewActive y debe mostrar login-screen
    await expect(authCallback(null)).resolves.toBeUndefined();
    expect(document.documentElement.classList.contains('is-superadmin-mode')).toBe(false);
    expect(document.getElementById('login-screen').style.display).toBe('flex');
    expect(document.getElementById('s8').style.display).toBe('none');

    // 2. Inicio de sesión como SuperAdmin: activa modo exclusivo is-superadmin-mode y muestra solo #s8
    window.firebaseAuth = { currentUser: { email: SUPER_ADMIN_EMAIL, uid: 'super-uid', emailVerified: true } };
    await expect(
      authCallback({ email: SUPER_ADMIN_EMAIL, uid: 'super-uid', emailVerified: true })
    ).resolves.toBeUndefined();

    expect(document.documentElement.classList.contains('is-superadmin-mode')).toBe(true);
    expect(document.getElementById('main-app').style.display).toBe('none');
    expect(document.getElementById('login-screen').style.display).toBe('none');
    expect(document.getElementById('s8').style.display).toBe('block');
    expect(document.getElementById('super-admin-content').innerHTML).toContain('BACKOFFICE SAAS');
  });
});
