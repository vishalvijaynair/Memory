import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebaseConfig';
import { CircleCrypto } from '../crypto/circleCrypto';

export const CLOUD_PERSONAL_SPACE_ID = 'cloud_personal';

interface RemoteKeyringBackup {
  salt: string;
  verifierHash: string;
  encryptedKeyring: string;
  updatedAt: number;
}

export const UserVaultSyncService = {
  async hasRemoteBackup(uid: string): Promise<boolean> {
    if (!isFirebaseConfigured() || !db || !uid) return false;
    try {
      const snap = await getDoc(doc(db, 'users', uid, 'profile', 'keyring'));
      return snap.exists();
    } catch {
      return false;
    }
  },

  /**
   * Unlocks Cloud Personal and restores all backed-up Shared Circle E2EE keys
   * using one Master Sync Passphrase (or creates the backup if none exists yet).
   */
  async unlockOrInitializeVault(
    uid: string,
    passphrase: string
  ): Promise<{ restoredCirclesCount: number; initialized: boolean }> {
    if (!isFirebaseConfigured() || !db) {
      throw new Error('Firebase is not configured.');
    }
    if (!passphrase || passphrase.length < 6) {
      throw new Error('Sync Passphrase must be at least 6 characters.');
    }

    const ref = doc(db, 'users', uid, 'profile', 'keyring');
    const snap = await getDoc(ref);

    if (!snap.exists()) {
      const { salt, joinPasswordHash, masterKeyHex } = CircleCrypto.deriveSecret(passphrase);
      await CircleCrypto.saveCircleKey(CLOUD_PERSONAL_SPACE_ID, masterKeyHex);
      const keyring = await CircleCrypto.loadKeyring();
      const encryptedKeyring = CircleCrypto.encryptObject(keyring, masterKeyHex);

      await setDoc(ref, {
        salt,
        verifierHash: joinPasswordHash,
        encryptedKeyring,
        updatedAt: Date.now(),
      } satisfies RemoteKeyringBackup);

      return { restoredCirclesCount: Object.keys(keyring).length - 1, initialized: true };
    }

    const data = snap.data() as RemoteKeyringBackup;
    const masterKeyHex = CircleCrypto.verifyAndDerive(passphrase, data.salt, data.verifierHash);
    if (!masterKeyHex) {
      throw new Error('Incorrect Master Sync Passphrase.');
    }

    const restored = CircleCrypto.decryptObject<Record<string, string>>(
      data.encryptedKeyring,
      masterKeyHex
    );
    if (!restored) {
      throw new Error('Failed to decrypt cloud keyring.');
    }

    await CircleCrypto.mergeKeyring({
      ...restored,
      [CLOUD_PERSONAL_SPACE_ID]: masterKeyHex,
    });

    const circleCount = Object.keys(restored).filter((k) => k !== CLOUD_PERSONAL_SPACE_ID).length;
    return { restoredCirclesCount: circleCount, initialized: false };
  },

  /**
   * Keeps the user's encrypted cloud keyring backup in sync whenever they create or join a circle.
   */
  async syncKeyringIfUnlocked(uid: string): Promise<void> {
    if (!isFirebaseConfigured() || !db || !uid) return;
    try {
      const masterKeyHex = await CircleCrypto.getCircleKey(CLOUD_PERSONAL_SPACE_ID);
      if (!masterKeyHex) return; // Cloud Personal not unlocked yet

      const ref = doc(db, 'users', uid, 'profile', 'keyring');
      const snap = await getDoc(ref);
      if (!snap.exists()) return;

      const keyring = await CircleCrypto.loadKeyring();
      const encryptedKeyring = CircleCrypto.encryptObject(keyring, masterKeyHex);
      await setDoc(
        ref,
        {
          encryptedKeyring,
          updatedAt: Date.now(),
        },
        { merge: true }
      );
    } catch (err) {
      console.warn('[UserVaultSyncService] Keyring backup sync skipped:', err);
    }
  },
};
