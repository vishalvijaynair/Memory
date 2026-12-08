import CryptoJS from 'crypto-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CIRCLE_KEYS_STORAGE = '@memory_circle_keys_v1';
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PBKDF2_ITERATIONS = 1000;

let keyringCache: Record<string, string> | null = null;

function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  const gCrypto = (globalThis as { crypto?: { getRandomValues?: (arr: Uint8Array) => Uint8Array } }).crypto;

  if (gCrypto && typeof gCrypto.getRandomValues === 'function') {
    gCrypto.getRandomValues(bytes);
  } else {
    let seed = `${Date.now()}:${Math.random()}:${Math.random()}`;
    let offset = 0;
    while (offset < byteLength) {
      seed = CryptoJS.SHA256(`${seed}:${offset}:${Math.random()}`).toString(CryptoJS.enc.Hex);
      for (let i = 0; i < seed.length && offset < byteLength; i += 2) {
        bytes[offset++] = parseInt(seed.substring(i, i + 2), 16);
      }
    }
  }

  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function deriveMasterKeyHex(password: string, saltHex: string): string {
  return CryptoJS.PBKDF2(password, CryptoJS.enc.Hex.parse(saltHex), {
    keySize: 256 / 32,
    iterations: PBKDF2_ITERATIONS,
    hasher: CryptoJS.algo.SHA256,
  }).toString(CryptoJS.enc.Hex);
}

function computeVerifierHash(masterKeyHex: string): string {
  return CryptoJS.SHA256(`verify:${masterKeyHex}`).toString(CryptoJS.enc.Hex);
}

export const CircleCrypto = {
  generateInviteCode(): string {
    const hex = randomHex(8);
    let code = '';
    for (let i = 0; i < 8; i++) {
      const idx = parseInt(hex.substring(i * 2, i * 2 + 2), 16) % CODE_ALPHABET.length;
      code += CODE_ALPHABET[idx];
    }
    return `${code.slice(0, 4)}-${code.slice(4)}`;
  },

  normalizeInviteCode(code: string): string {
    return code.trim().toUpperCase().replace(/\s+/g, '');
  },

  /** Single-pass PBKDF2 derivation producing salt, auth verifier hash, and local E2EE key. */
  deriveSecret(password: string, existingSalt?: string) {
    const salt = existingSalt || randomHex(16);
    const masterKeyHex = deriveMasterKeyHex(password, salt);
    return {
      salt,
      joinPasswordHash: computeVerifierHash(masterKeyHex),
      masterKeyHex,
    };
  },

  /** Verifies candidate password in one PBKDF2 pass and returns masterKeyHex if valid. */
  verifyAndDerive(password: string, salt: string, expectedHash: string): string | null {
    if (!password || !salt || !expectedHash) return null;
    const masterKeyHex = deriveMasterKeyHex(password, salt);
    return constantTimeEqual(computeVerifierHash(masterKeyHex), expectedHash) ? masterKeyHex : null;
  },

  /** Encrypts JSON object using AES-256-CBC + HMAC-SHA256 (Encrypt-then-MAC). */
  encryptObject(payload: unknown, masterKeyHex: string): string {
    const encKey = CryptoJS.SHA256(`enc:${masterKeyHex}`);
    const macKey = CryptoJS.SHA256(`mac:${masterKeyHex}`);
    const ivHex = randomHex(16);

    const encrypted = CryptoJS.AES.encrypt(JSON.stringify(payload), encKey, {
      iv: CryptoJS.enc.Hex.parse(ivHex),
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    });

    const cipherB64 = encrypted.ciphertext.toString(CryptoJS.enc.Base64);
    const macHex = CryptoJS.HmacSHA256(`v1:${ivHex}:${cipherB64}`, macKey).toString(CryptoJS.enc.Hex);
    return `e2ee:v1:${ivHex}:${cipherB64}:${macHex}`;
  },

  decryptObject<T>(token: string, masterKeyHex: string): T | null {
    try {
      if (!token?.startsWith('e2ee:v1:') || !masterKeyHex) return null;
      const [, , ivHex, cipherB64, macHex] = token.split(':');
      if (!ivHex || !cipherB64 || !macHex) return null;

      const encKey = CryptoJS.SHA256(`enc:${masterKeyHex}`);
      const macKey = CryptoJS.SHA256(`mac:${masterKeyHex}`);
      const expectedMac = CryptoJS.HmacSHA256(`v1:${ivHex}:${cipherB64}`, macKey).toString(
        CryptoJS.enc.Hex
      );
      if (!constantTimeEqual(macHex, expectedMac)) return null;

      const decrypted = CryptoJS.AES.decrypt(
        CryptoJS.lib.CipherParams.create({ ciphertext: CryptoJS.enc.Base64.parse(cipherB64) }),
        encKey,
        {
          iv: CryptoJS.enc.Hex.parse(ivHex),
          mode: CryptoJS.mode.CBC,
          padding: CryptoJS.pad.Pkcs7,
        }
      );

      const jsonStr = decrypted.toString(CryptoJS.enc.Utf8);
      return jsonStr ? (JSON.parse(jsonStr) as T) : null;
    } catch {
      return null;
    }
  },

  async loadKeyring(): Promise<Record<string, string>> {
    if (keyringCache) return keyringCache;
    try {
      const raw = await AsyncStorage.getItem(CIRCLE_KEYS_STORAGE);
      keyringCache = raw ? JSON.parse(raw) : {};
      return keyringCache!;
    } catch {
      keyringCache = {};
      return {};
    }
  },

  async saveCircleKey(spaceId: string, masterKeyHex: string): Promise<void> {
    const ring = await this.loadKeyring();
    keyringCache = { ...ring, [spaceId]: masterKeyHex };
    await AsyncStorage.setItem(CIRCLE_KEYS_STORAGE, JSON.stringify(keyringCache));
  },

  async getCircleKey(spaceId: string): Promise<string | null> {
    const ring = await this.loadKeyring();
    return ring[spaceId] || null;
  },

  async removeCircleKey(spaceId: string): Promise<void> {
    const ring = await this.loadKeyring();
    if (spaceId in ring) {
      const next = { ...ring };
      delete next[spaceId];
      keyringCache = next;
      await AsyncStorage.setItem(CIRCLE_KEYS_STORAGE, JSON.stringify(next));
    }
  },

  async mergeKeyring(entries: Record<string, string>): Promise<void> {
    const ring = await this.loadKeyring();
    keyringCache = { ...ring, ...entries };
    await AsyncStorage.setItem(CIRCLE_KEYS_STORAGE, JSON.stringify(keyringCache));
  },

  async clearKeyring(): Promise<void> {
    keyringCache = {};
    await AsyncStorage.removeItem(CIRCLE_KEYS_STORAGE);
  },
};
