import CryptoJS from 'crypto-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CIRCLE_KEYS_STORAGE = '@memory_circle_keys_v1';
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PBKDF2_ITERATIONS = 1000;

let memoryKeyCache: Record<string, string> | null = null;

/**
 * Generates random bytes as a CryptoJS WordArray without relying on Node's `crypto` module,
 * preventing crashes in React Native Hermes environments lacking `crypto.getRandomValues`.
 */
function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  const gCrypto = (globalThis as { crypto?: { getRandomValues?: (arr: Uint8Array) => Uint8Array } }).crypto;

  if (gCrypto && typeof gCrypto.getRandomValues === 'function') {
    gCrypto.getRandomValues(bytes);
  } else {
    // Multi-source entropy fallback hashed through SHA-256
    let seed = `${Date.now()}:${Math.random()}:${Math.random()}`;
    let offset = 0;
    while (offset < byteLength) {
      seed = CryptoJS.SHA256(`${seed}:${offset}:${Math.random()}`).toString(CryptoJS.enc.Hex);
      for (let i = 0; i < seed.length && offset < byteLength; i += 2) {
        bytes[offset++] = parseInt(seed.substring(i, i + 2), 16);
      }
    }
  }

  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

function randomChars(length: number): string {
  const bytesHex = randomHex(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    const byteVal = parseInt(bytesHex.substring(i * 2, i * 2 + 2), 16);
    out += CODE_ALPHABET[byteVal % CODE_ALPHABET.length];
  }
  return out;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export class CircleCrypto {
  /**
   * Generates a strong 8-char alphanumeric invite code formatted as `XXXX-XXXX`.
   */
  static generateInviteCode(): string {
    return `${randomChars(4)}-${randomChars(4)}`;
  }

  /**
   * Normalizes an invite code for lookup.
   */
  static normalizeInviteCode(code: string): string {
    return code.trim().toUpperCase().replace(/\s+/g, '');
  }

  /**
   * Creates a salted PBKDF2 + SHA-256 verifier for a circle password.
   * The plaintext password is NEVER stored or sent to Firestore.
   */
  static createPasswordVerifier(password: string): {
    joinSalt: string;
    joinPasswordHash: string;
  } {
    const joinSalt = randomHex(16);
    const derived = CryptoJS.PBKDF2(password, CryptoJS.enc.Hex.parse(joinSalt), {
      keySize: 256 / 32,
      iterations: PBKDF2_ITERATIONS,
      hasher: CryptoJS.algo.SHA256,
    });
    // Second SHA-256 pass separates auth verifier from encryption material
    const joinPasswordHash = CryptoJS.SHA256(
      `verify:${derived.toString(CryptoJS.enc.Hex)}`
    ).toString(CryptoJS.enc.Hex);

    return { joinSalt, joinPasswordHash };
  }

  /**
   * Verifies a candidate password against stored salt + hash.
   */
  static verifyCirclePassword(
    password: string,
    joinSalt: string,
    expectedHash: string
  ): boolean {
    if (!password || !joinSalt || !expectedHash) return false;
    const derived = CryptoJS.PBKDF2(password, CryptoJS.enc.Hex.parse(joinSalt), {
      keySize: 256 / 32,
      iterations: PBKDF2_ITERATIONS,
      hasher: CryptoJS.algo.SHA256,
    });
    const candidateHash = CryptoJS.SHA256(
      `verify:${derived.toString(CryptoJS.enc.Hex)}`
    ).toString(CryptoJS.enc.Hex);
    return constantTimeEqual(candidateHash, expectedHash);
  }

  /**
   * Generates a dedicated random salt for deriving the circle's AES-256 encryption key.
   */
  static createEncryptionSalt(): string {
    return randomHex(16);
  }

  /**
   * Derives a 256-bit AES key (hex) from the circle password and encryptionSalt.
   */
  static deriveEncryptionKey(password: string, encryptionSalt: string): string {
    const key = CryptoJS.PBKDF2(password, CryptoJS.enc.Hex.parse(encryptionSalt), {
      keySize: 256 / 32,
      iterations: PBKDF2_ITERATIONS,
      hasher: CryptoJS.algo.SHA256,
    });
    return key.toString(CryptoJS.enc.Hex);
  }

  /**
   * Encrypts any JSON-serializable object using AES-256-CBC + HMAC-SHA256 (Encrypt-then-MAC).
   */
  static encryptObject(payload: unknown, masterKeyHex: string): string {
    const encKey = CryptoJS.SHA256(`enc:${masterKeyHex}`);
    const macKey = CryptoJS.SHA256(`mac:${masterKeyHex}`);
    const ivHex = randomHex(16);
    const iv = CryptoJS.enc.Hex.parse(ivHex);

    const plaintext = JSON.stringify(payload);
    const encrypted = CryptoJS.AES.encrypt(plaintext, encKey, {
      iv,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    });

    const cipherB64 = encrypted.ciphertext.toString(CryptoJS.enc.Base64);
    const macHex = CryptoJS.HmacSHA256(`v1:${ivHex}:${cipherB64}`, macKey).toString(
      CryptoJS.enc.Hex
    );

    return `e2ee:v1:${ivHex}:${cipherB64}:${macHex}`;
  }

  /**
   * Verifies HMAC-SHA256 and decrypts an `e2ee:v1:...` token back to an object.
   */
  static decryptObject<T>(token: string, masterKeyHex: string): T | null {
    try {
      if (!token || !token.startsWith('e2ee:v1:') || !masterKeyHex) return null;

      const parts = token.split(':');
      if (parts.length !== 5) return null;
      const [, , ivHex, cipherB64, macHex] = parts;

      const encKey = CryptoJS.SHA256(`enc:${masterKeyHex}`);
      const macKey = CryptoJS.SHA256(`mac:${masterKeyHex}`);

      const expectedMac = CryptoJS.HmacSHA256(`v1:${ivHex}:${cipherB64}`, macKey).toString(
        CryptoJS.enc.Hex
      );

      if (!constantTimeEqual(macHex, expectedMac)) {
        return null;
      }

      const cipherParams = CryptoJS.lib.CipherParams.create({
        ciphertext: CryptoJS.enc.Base64.parse(cipherB64),
      });

      const decrypted = CryptoJS.AES.decrypt(cipherParams, encKey, {
        iv: CryptoJS.enc.Hex.parse(ivHex),
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7,
      });

      const jsonStr = decrypted.toString(CryptoJS.enc.Utf8);
      if (!jsonStr) return null;

      return JSON.parse(jsonStr) as T;
    } catch {
      return null;
    }
  }

  /**
   * Local device keyring storing derived circle keys (never uploaded to Firestore).
   */
  static async loadKeyring(): Promise<Record<string, string>> {
    if (memoryKeyCache) return memoryKeyCache;
    try {
      const raw = await AsyncStorage.getItem(CIRCLE_KEYS_STORAGE);
      memoryKeyCache = raw ? JSON.parse(raw) : {};
      return memoryKeyCache!;
    } catch {
      memoryKeyCache = {};
      return {};
    }
  }

  static async saveCircleKey(spaceId: string, masterKeyHex: string): Promise<void> {
    const ring = await this.loadKeyring();
    ring[spaceId] = masterKeyHex;
    memoryKeyCache = { ...ring };
    await AsyncStorage.setItem(CIRCLE_KEYS_STORAGE, JSON.stringify(memoryKeyCache));
  }

  static async getCircleKey(spaceId: string): Promise<string | null> {
    const ring = await this.loadKeyring();
    return ring[spaceId] || null;
  }

  static async removeCircleKey(spaceId: string): Promise<void> {
    const ring = await this.loadKeyring();
    if (spaceId in ring) {
      delete ring[spaceId];
      memoryKeyCache = { ...ring };
      await AsyncStorage.setItem(CIRCLE_KEYS_STORAGE, JSON.stringify(memoryKeyCache));
    }
  }
}
