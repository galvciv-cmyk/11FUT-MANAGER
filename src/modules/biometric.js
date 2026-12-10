// src/modules/biometric.js
import { db } from '../services/firebase.js';
import { doc, setDoc } from 'firebase/firestore';

const BIO_VAULT_KEY = '11fut_bio_vault';
const BIO_DEVICE_PEPPER_KEY = '11fut_bio_device_key';
const BIO_IDB_NAME = '11fut_biometric_db';
const BIO_IDB_STORE = 'keystore';

function bytesToBase64(bytes) {
  let binary = '';
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) {
    binary += String.fromCharCode(arr[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64) {
  if (!b64 || typeof b64 !== 'string') return new Uint8Array(0);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

async function getOrCreateDevicePepper() {
  // Intentar leer/guardar pepper de dispositivo en IndexedDB; fallback a localStorage en entornos de test (jsdom)
  if (typeof indexedDB !== 'undefined') {
    try {
      const dbInstance = await new Promise((resolve, reject) => {
        const req = indexedDB.open(BIO_IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const database = req.result;
          if (!database.objectStoreNames.contains(BIO_IDB_STORE)) {
            database.createObjectStore(BIO_IDB_STORE);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });

      const existing = await new Promise((resolve) => {
        const tx = dbInstance.transaction(BIO_IDB_STORE, 'readonly');
        const req = tx.objectStore(BIO_IDB_STORE).get('pepper');
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });

      if (existing && typeof existing === 'string') {
        dbInstance.close();
        return existing;
      }

      const rnd = new Uint8Array(32);
      window.crypto.getRandomValues(rnd);
      const b64 = bytesToBase64(rnd);

      await new Promise((resolve) => {
        const tx = dbInstance.transaction(BIO_IDB_STORE, 'readwrite');
        tx.objectStore(BIO_IDB_STORE).put(b64, 'pepper');
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
      dbInstance.close();
      return b64;
    } catch (_e) {
      // Fallback silencioso a localStorage
    }
  }

  let localPepper = localStorage.getItem(BIO_DEVICE_PEPPER_KEY);
  if (!localPepper) {
    const rnd = new Uint8Array(32);
    window.crypto.getRandomValues(rnd);
    localPepper = bytesToBase64(rnd);
    localStorage.setItem(BIO_DEVICE_PEPPER_KEY, localPepper);
  }
  return localPepper;
}

async function deriveVaultKey(rawIdBytes, saltBytes) {
  const pepperB64 = await getOrCreateDevicePepper();
  const pepperBytes = base64ToBytes(pepperB64);
  const combined = new Uint8Array(rawIdBytes.length + pepperBytes.length);
  combined.set(rawIdBytes, 0);
  combined.set(pepperBytes, rawIdBytes.length);

  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    combined,
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: 65000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function encryptCredentials(rawIdBytes, payloadObj) {
  const salt = new Uint8Array(16);
  const iv = new Uint8Array(12);
  window.crypto.getRandomValues(salt);
  window.crypto.getRandomValues(iv);

  const key = await deriveVaultKey(rawIdBytes, salt);
  const encoded = new TextEncoder().encode(JSON.stringify(payloadObj));
  const cipherBuf = await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);

  return {
    encPayload: bytesToBase64(new Uint8Array(cipherBuf)),
    iv: bytesToBase64(iv),
    salt: bytesToBase64(salt)
  };
}

async function decryptCredentials(rawIdBytes, encPayloadB64, ivB64, saltB64) {
  const salt = base64ToBytes(saltB64);
  const iv = base64ToBytes(ivB64);
  const cipherBytes = base64ToBytes(encPayloadB64);

  const key = await deriveVaultKey(rawIdBytes, salt);
  const plainBuf = await window.crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipherBytes);
  const jsonStr = new TextDecoder().decode(plainBuf);
  return JSON.parse(jsonStr);
}

export function isBiometricSupported() {
  return Boolean(
    typeof window !== 'undefined' &&
    window.PublicKeyCredential &&
    typeof window.PublicKeyCredential === 'function' &&
    navigator.credentials &&
    typeof navigator.credentials.create === 'function' &&
    typeof navigator.credentials.get === 'function'
  );
}

export function getBiometricLinkedAccount(userUid = null) {
  try {
    const rawVault = localStorage.getItem(BIO_VAULT_KEY);
    if (rawVault) {
      const parsed = JSON.parse(rawVault);
      if (parsed && parsed.rawId) {
        if (!userUid || !parsed.uid || parsed.uid === userUid) {
          return parsed;
        }
      }
    }
    if (userUid) {
      const legacy = localStorage.getItem(`11fut_bio_${userUid}`);
      if (legacy) {
        const parsed = JSON.parse(legacy);
        if (parsed && parsed.rawId) return parsed;
      }
    } else {
      const legacyKey = Object.keys(localStorage).find(
        (k) => k.startsWith('11fut_bio_') && !k.startsWith('11fut_bio_skip_') && k !== BIO_VAULT_KEY && k !== BIO_DEVICE_PEPPER_KEY
      );
      if (legacyKey) {
        const parsed = JSON.parse(localStorage.getItem(legacyKey));
        if (parsed && parsed.rawId) return parsed;
      }
    }
  } catch (_e) { }
  return null;
}

export function hasBiometricRegistered(userUid = null) {
  return Boolean(getBiometricLinkedAccount(userUid));
}

export function unlinkBiometric(userUid = null) {
  try {
    const current = getBiometricLinkedAccount();
    if (!userUid || !current || !current.uid || current.uid === userUid) {
      localStorage.removeItem(BIO_VAULT_KEY);
    }
    Object.keys(localStorage).forEach((k) => {
      if (k.startsWith('11fut_bio_') && k !== BIO_DEVICE_PEPPER_KEY) {
        if (!userUid || k === `11fut_bio_${userUid}` || k === `11fut_bio_skip_${userUid}`) {
          localStorage.removeItem(k);
        }
      }
    });
  } catch (_e) { }
}

/**
 * Limpia el almacenamiento local de sesión preservando el enlace biométrico del dispositivo
 * y preferencias no sensibles (tema / consentimiento de cookies).
 */
export function clearLocalStoragePreservingBiometric() {
  const preserved = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (
        k &&
        (k === BIO_VAULT_KEY ||
          k === BIO_DEVICE_PEPPER_KEY ||
          k.startsWith('11fut_bio_') ||
          k === '11fut_cookie_consent' ||
          k === '11fut_theme' ||
          k === '11fut_ios_banner_dismissed')
      ) {
        preserved[k] = localStorage.getItem(k);
      }
    }
    localStorage.clear();
    Object.entries(preserved).forEach(([k, v]) => {
      if (v !== null) localStorage.setItem(k, v);
    });
  } catch (_e) {
    localStorage.clear();
  }
}

export async function updateBiometricSecretIfLinked(userUid, email, newSecret) {
  if (!userUid || !email || !newSecret) return false;
  const vault = getBiometricLinkedAccount(userUid);
  if (!vault || !vault.rawId) return false;
  try {
    const rawIdBytes = base64ToBytes(vault.rawId);
    const encrypted = await encryptCredentials(rawIdBytes, {
      uid: userUid,
      email: email.trim(),
      secret: newSecret
    });
    const updated = {
      ...vault,
      uid: userUid,
      email: email.trim(),
      ...encrypted,
      updatedAt: new Date().toISOString()
    };
    localStorage.setItem(BIO_VAULT_KEY, JSON.stringify(updated));
    localStorage.setItem(`11fut_bio_${userUid}`, JSON.stringify(updated));
    return true;
  } catch (_e) {
    return false;
  }
}

export async function registerBiometric(userUid, credentials = null) {
  if (!isBiometricSupported()) {
    throw new Error('Tu dispositivo o navegador no soporta autenticación biométrica (WebAuthn).');
  }

  const email = (credentials && credentials.email ? credentials.email : '').trim();
  const secret = credentials && credentials.secret ? credentials.secret : '';

  const challenge = new Uint8Array(32);
  window.crypto.getRandomValues(challenge);
  const userId = new TextEncoder().encode(userUid || email || 'user_11fut');
  const rpId = (window.location && window.location.hostname) ? window.location.hostname : 'localhost';

  const basePublicKeyOptions = {
    challenge,
    rp: { name: '11FUT MANAGER', id: rpId },
    user: {
      id: userId,
      name: email || userUid || 'usuario@11fut.com',
      displayName: email || 'Cuenta 11FUT MANAGER'
    },
    pubKeyCredParams: [
      { alg: -7, type: 'public-key' },
      { alg: -257, type: 'public-key' }
    ],
    timeout: 60000,
    authenticatorSelection: {
      authenticatorAttachment: 'platform',
      userVerification: 'preferred',
      residentKey: 'preferred'
    }
  };

  let credential = null;
  try {
    credential = await navigator.credentials.create({ publicKey: basePublicKeyOptions });
  } catch (err) {
    if (err && err.name === 'NotSupportedError') {
      // Fallback para equipos de escritorio con llave externa sin sensor integrado
      const fallbackOpts = {
        ...basePublicKeyOptions,
        authenticatorSelection: { userVerification: 'preferred' }
      };
      credential = await navigator.credentials.create({ publicKey: fallbackOpts });
    } else {
      throw err;
    }
  }

  if (!credential) return false;

  const rawIdBytes = new Uint8Array(credential.rawId);
  const rawIdB64 = bytesToBase64(rawIdBytes);

  let encryptedFields = {};
  if (email && secret) {
    encryptedFields = await encryptCredentials(rawIdBytes, {
      uid: userUid || '',
      email,
      secret
    });
  }

  const credentialData = {
    id: credential.id,
    rawId: rawIdB64,
    uid: userUid || '',
    email: email || '',
    ...encryptedFields,
    registeredAt: new Date().toISOString()
  };

  localStorage.setItem(BIO_VAULT_KEY, JSON.stringify(credentialData));
  if (userUid) {
    localStorage.setItem(`11fut_bio_${userUid}`, JSON.stringify(credentialData));
    localStorage.removeItem(`11fut_bio_skip_${userUid}`);
  }

  if (db && userUid) {
    try {
      const userRef = doc(db, 'usuarios', userUid);
      await setDoc(
        userRef,
        {
          biometric: {
            id: credential.id,
            registeredAt: credentialData.registeredAt
          }
        },
        { merge: true }
      );
    } catch (_err) {
      // No bloquear si Firestore rechaza metadato opcional
    }
  }

  return true;
}

export async function loginBiometric(userUid = null) {
  if (!isBiometricSupported()) {
    throw new Error('Tu dispositivo o navegador no soporta autenticación biométrica (WebAuthn).');
  }

  const vault = getBiometricLinkedAccount(userUid);
  if (!vault || !vault.rawId) {
    const err = new Error('Primero inicia sesión con tu correo y contraseña para vincular tu huella o Face ID en este dispositivo.');
    err.code = 'BIO_NOT_LINKED';
    throw err;
  }

  const challenge = new Uint8Array(32);
  window.crypto.getRandomValues(challenge);
  const rawIdBuf = base64ToBytes(vault.rawId);
  const rpId = (window.location && window.location.hostname) ? window.location.hostname : undefined;

  const getOptions = {
    challenge,
    timeout: 60000,
    userVerification: 'preferred'
  };
  if (rpId) getOptions.rpId = rpId;
  if (rawIdBuf.length > 0) {
    getOptions.allowCredentials = [{ id: rawIdBuf, type: 'public-key' }];
  }

  const assertion = await navigator.credentials.get({ publicKey: getOptions });
  if (!assertion) return false;

  const assertionRawBytes = assertion.rawId ? new Uint8Array(assertion.rawId) : rawIdBuf;

  if (vault.encPayload && vault.iv && vault.salt) {
    try {
      const creds = await decryptCredentials(assertionRawBytes, vault.encPayload, vault.iv, vault.salt);
      return {
        success: true,
        uid: creds.uid || vault.uid || '',
        email: creds.email || vault.email || '',
        secret: creds.secret || ''
      };
    } catch (_decErr) {
      // Intentar con rawIdBuf en caso de diferencia de representación
      const creds = await decryptCredentials(rawIdBuf, vault.encPayload, vault.iv, vault.salt);
      return {
        success: true,
        uid: creds.uid || vault.uid || '',
        email: creds.email || vault.email || '',
        secret: creds.secret || ''
      };
    }
  }

  return {
    success: true,
    uid: vault.uid || '',
    email: vault.email || '',
    secret: ''
  };
}
