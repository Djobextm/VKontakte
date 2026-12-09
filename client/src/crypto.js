// ---------- E2E-шифрование: ECDH P-256 + AES-256-GCM ----------
import { api } from './api';

const PBKDF2_ITERS = 250000;
const enc = new TextEncoder();
const dec = new TextDecoder();

let myKeys = null;
const convKeyCache = new Map();

// ---------- IndexedDB ----------
function idbOpen() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('svyaz', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('keys');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function idbGet(key) {
  const db = await idbOpen();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('keys', 'readonly');
    const r = tx.objectStore('keys').get(key);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    tx.oncomplete = () => db.close();
  });
}
async function idbSet(key, val) {
  const db = await idbOpen();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('keys', 'readwrite');
    tx.objectStore('keys').put(val, key);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}

// ---------- base64 ----------
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

// ---------- KEK из пароля ----------
async function deriveKek(password, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERS, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

const ECDH_PUB = { name: 'ECDH', namedCurve: 'P-256' };

async function importPub(pubKeyJson) {
  return crypto.subtle.importKey('jwk', JSON.parse(pubKeyJson), ECDH_PUB, false, []);
}

async function deriveAes(privKey, pubKeyJson) {
  const pub = await importPub(pubKeyJson);
  return crypto.subtle.deriveKey({ name: 'ECDH', public: pub }, privKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

// ---------- генерация / восстановление ключей ----------
async function uploadKeys(pubJwk, encPriv, token) {
  const res = await fetch('/api/crypto/keys', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ publicKey: JSON.stringify(pubJwk), encPriv }),
  });
  if (!res.ok) throw new Error('Не удалось сохранить ключи');
}

export async function ensureKeys(password, token, userId) {
  if (!password || !token || !userId) return;
  const server = await fetch('/api/crypto/me', { headers: { Authorization: `Bearer ${token}` } }).then((r) => (r.ok ? r.json() : null));
  if (server && server.publicKey && server.encPriv) {
    const kek = await deriveKek(password, unb64(server.encPriv.salt));
    const privJson = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(server.encPriv.wrappedIv) }, kek, unb64(server.encPriv.wrapped));
    const privJwk = JSON.parse(dec.decode(privJson));
    const privKey = await crypto.subtle.importKey('jwk', privJwk, ECDH_PUB, true, ['deriveKey', 'deriveBits']);
    const pubJwk = JSON.parse(server.publicKey);
    myKeys = { userId, privKey, pubJwk, pubKeyJson: server.publicKey };
    await idbSet(`priv:${userId}`, { pubJwk, privJwk });
  } else {
    const pair = await crypto.subtle.generateKey(ECDH_PUB, true, ['deriveKey', 'deriveBits']);
    const pubJwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
    const privJwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const kek = await deriveKek(password, salt);
    const wrapped = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, kek, enc.encode(JSON.stringify(privJwk)));
    const encPriv = { salt: b64(salt), wrapped: b64(wrapped), wrappedIv: b64(iv) };
    await uploadKeys(pubJwk, encPriv, token);
    myKeys = { userId, privKey: pair.privateKey, pubJwk, pubKeyJson: JSON.stringify(pubJwk) };
    await idbSet(`priv:${userId}`, { pubJwk, privJwk });
  }
}

export async function restoreKeys(userId) {
  if (!userId || myKeys) return;
  try {
    const rec = await idbGet(`priv:${userId}`);
    if (!rec || !rec.privJwk) return;
    const server = await api('/crypto/me');
    if (!server.publicKey) return;
    const pubJwk = JSON.parse(server.publicKey);
    if (rec.pubJwk && (rec.pubJwk.x !== pubJwk.x || rec.pubJwk.y !== pubJwk.y)) return;
    const privKey = await crypto.subtle.importKey('jwk', rec.privJwk, ECDH_PUB, true, ['deriveKey', 'deriveBits']);
    myKeys = { userId, privKey, pubJwk, pubKeyJson: server.publicKey };
    convKeyCache.clear();
  } catch (e) {
    myKeys = null;
  }
}

export const hasKeys = () => !!myKeys;

// ---------- ключи бесед ----------
async function wrapRawFor(raw, memberPubJson) {
  const kek = await deriveAes(myKeys.privKey, memberPubJson);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const wrapped = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, kek, raw);
  return { wrapped: b64(wrapped), wrappedIv: b64(iv) };
}

export async function getConvKey(conv, meId) {
  if (!myKeys || !conv) return null;
  if (convKeyCache.has(conv.id)) return convKeyCache.get(conv.id);
  try {
    if (conv.type === 'private') {
      const other = (conv.members || []).find((m) => m.id !== meId);
      const pub = other && (conv.memberPubKeys || {})[other.id];
      if (!pub) return null;
      const key = await deriveAes(myKeys.privKey, pub);
      convKeyCache.set(conv.id, key);
      return key;
    }
    const rows = conv.encKeys || [];
    const mine = rows.find((r) => r.userId === meId);
    if (mine) {
      const byPub = (conv.memberPubKeys || {})[mine.byId];
      if (!byPub) return null;
      const kek = await deriveAes(myKeys.privKey, byPub);
      const raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(mine.wrappedIv) }, kek, unb64(mine.wrapped));
      const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
      convKeyCache.set(conv.id, key);
      return key;
    }
    const members = conv.members || [];
    const pubs = conv.memberPubKeys || {};
    if (members.length && members.every((m) => pubs[m.id])) {
      const raw = crypto.getRandomValues(new Uint8Array(32));
      const keys = [];
      for (const m of members) keys.push({ userId: m.id, ...(await wrapRawFor(raw, pubs[m.id])) });
      await api(`/conversations/${conv.id}/keys`, { method: 'POST', body: { keys } });
      const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
      convKeyCache.set(conv.id, key);
      return key;
    }
    return null;
  } catch (e) {
    return null;
  }
}

// ---------- текст сообщений ----------
export async function encryptText(key, text) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(text));
  return { iv: b64(iv), text: b64(ct) };
}

export async function decryptText(key, textB64, ivB64) {
  try {
    if (!key || !textB64 || !ivB64) return null;
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(ivB64) }, key, unb64(textB64));
    return dec.decode(pt);
  } catch (e) {
    return null;
  }
}
