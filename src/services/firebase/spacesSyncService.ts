import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  where,
  limit,
  updateDoc,
  arrayUnion,
  deleteDoc,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebaseConfig';
import { Space, SpaceMember } from '../../types';
import { UserAccount } from './authService';
import { CircleCrypto } from '../crypto/circleCrypto';

interface EncryptedSpaceMeta {
  name: string;
  icon: string;
  description?: string;
}

function decryptSpaceDoc(spaceId: string, raw: Space, keyHex: string | null): Space {
  if (raw.isEncrypted && raw.encryptedMeta && keyHex) {
    const meta = CircleCrypto.decryptObject<EncryptedSpaceMeta>(raw.encryptedMeta, keyHex);
    if (meta) {
      return {
        ...raw,
        id: spaceId,
        name: meta.name,
        icon: meta.icon,
        description: meta.description,
      };
    }
  }
  return {
    ...raw,
    id: spaceId,
  };
}

export class SpacesSyncService {
  /**
   * Creates an encrypted shared circle in Firestore protected by a high-entropy invite code and password.
   * Circle name, icon, and description are encrypted client-side before upload.
   */
  static async createRemoteSpace(
    spaceData: {
      name: string;
      icon: string;
      color: string;
      description?: string;
      password: string;
    },
    user: UserAccount
  ): Promise<Space> {
    if (!isFirebaseConfigured() || !db) {
      throw new Error('Firebase is not configured. Check your .env file and restart Metro.');
    }

    const spaceId = 'circle_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
    const inviteCode = CircleCrypto.generateInviteCode();
    const now = Date.now();

    const { joinSalt, joinPasswordHash } = CircleCrypto.createPasswordVerifier(spaceData.password);
    const encryptionSalt = CircleCrypto.createEncryptionSalt();
    const masterKeyHex = CircleCrypto.deriveEncryptionKey(spaceData.password, encryptionSalt);

    // Store encryption key locally on creator's device ONLY (never uploaded to Firestore)
    await CircleCrypto.saveCircleKey(spaceId, masterKeyHex);

    const metaPayload: EncryptedSpaceMeta = {
      name: spaceData.name.trim(),
      icon: spaceData.icon,
      description: spaceData.description?.trim() || undefined,
    };
    const encryptedMeta = CircleCrypto.encryptObject(metaPayload, masterKeyHex);

    const initialMember: SpaceMember = {
      id: user.uid,
      name: 'Owner',
      isOwner: true,
      avatarColor: spaceData.color,
    };

    // Stored in Firestore with ZERO plaintext title/description
    const firestoreDoc = {
      id: spaceId,
      name: 'Encrypted Circle',
      type: 'shared' as const,
      icon: '🔐',
      color: spaceData.color,
      inviteCode,
      joinSalt,
      joinPasswordHash,
      encryptionSalt,
      encryptedMeta,
      isEncrypted: true,
      memberUids: [user.uid],
      members: [initialMember],
      createdAt: now,
      updatedAt: now,
    };

    const spaceDocRef = doc(db, 'spaces', spaceId);
    await setDoc(spaceDocRef, firestoreDoc);

    return {
      ...firestoreDoc,
      name: metaPayload.name,
      icon: metaPayload.icon,
      description: metaPayload.description,
    };
  }

  /**
   * Verifies BOTH invite code and circle password, derives the E2EE key locally,
   * decrypts circle metadata, and joins the member in Firestore.
   */
  static async joinRemoteSpaceWithCode(
    code: string,
    password: string,
    user: UserAccount
  ): Promise<Space> {
    if (!isFirebaseConfigured() || !db) {
      throw new Error('Firebase is not configured. Check your .env file and restart Metro.');
    }

    const cleanCode = CircleCrypto.normalizeInviteCode(code);
    if (!cleanCode) {
      throw new Error('Please enter an invite code.');
    }
    if (!password) {
      throw new Error('Please enter the circle password.');
    }

    const spacesRef = collection(db, 'spaces');
    const q = query(spacesRef, where('inviteCode', '==', cleanCode), limit(1));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      throw new Error('No circle found with that invite code.');
    }

    const docSnap = snapshot.docs[0];
    const remoteData = docSnap.data() as Space & { memberUids?: string[] };

    // Verify password against salted PBKDF2 verifier
    if (remoteData.joinSalt && remoteData.joinPasswordHash) {
      const validPassword = CircleCrypto.verifyCirclePassword(
        password,
        remoteData.joinSalt,
        remoteData.joinPasswordHash
      );
      if (!validPassword) {
        throw new Error('Incorrect circle password.');
      }
    }

    // Derive and persist encryption key locally
    let masterKeyHex: string | null = null;
    if (remoteData.encryptionSalt) {
      masterKeyHex = CircleCrypto.deriveEncryptionKey(password, remoteData.encryptionSalt);
      await CircleCrypto.saveCircleKey(docSnap.id, masterKeyHex);
    }

    const alreadyMember = remoteData.memberUids?.includes(user.uid);
    if (!alreadyMember) {
      const newMember: SpaceMember = {
        id: user.uid,
        name: 'Member',
        isOwner: false,
        avatarColor: remoteData.color || '#60A5FA',
      };

      const updatedMembers = [...(remoteData.members || []), newMember];
      await updateDoc(docSnap.ref, {
        members: updatedMembers,
        memberUids: arrayUnion(user.uid),
        updatedAt: Date.now(),
      });
      remoteData.members = updatedMembers;
    }

    return decryptSpaceDoc(docSnap.id, remoteData, masterKeyHex);
  }

  /**
   * Unlocks an already-joined circle whose key is missing from local storage.
   */
  static async unlockCircleWithPassword(space: Space, password: string): Promise<Space> {
    if (space.joinSalt && space.joinPasswordHash) {
      const ok = CircleCrypto.verifyCirclePassword(
        password,
        space.joinSalt,
        space.joinPasswordHash
      );
      if (!ok) {
        throw new Error('Incorrect circle password.');
      }
    }
    if (!space.encryptionSalt) return space;

    const keyHex = CircleCrypto.deriveEncryptionKey(password, space.encryptionSalt);
    await CircleCrypto.saveCircleKey(space.id, keyHex);
    return decryptSpaceDoc(space.id, space, keyHex);
  }

  /**
   * Subscribes to real-time updates for all shared spaces the user belongs to,
   * decrypting circle metadata locally with each space's stored key.
   */
  static subscribeToUserSpaces(
    user: UserAccount,
    onUpdate: (spaces: Space[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    if (!isFirebaseConfigured() || !db) {
      return () => {};
    }

    try {
      const spacesRef = collection(db, 'spaces');
      const q = query(spacesRef, where('memberUids', 'array-contains', user.uid));

      return onSnapshot(
        q,
        async (snapshot) => {
          const keyring = await CircleCrypto.loadKeyring();
          const list: Space[] = [];
          snapshot.forEach((d) => {
            const data = d.data() as Space;
            const keyHex = keyring[d.id] || null;
            list.push(decryptSpaceDoc(d.id, data, keyHex));
          });
          onUpdate(list);
        },
        (error) => {
          console.warn('[SpacesSyncService] Realtime listener error:', error);
          onError?.(error);
        }
      );
    } catch (err: any) {
      console.warn('[SpacesSyncService] Realtime subscription init error:', err);
      onError?.(err);
      return () => {};
    }
  }

  /**
   * Owner deletes the circle; non-owner member leaves the circle.
   */
  static async deleteRemoteSpace(spaceId: string, user: UserAccount): Promise<void> {
    await CircleCrypto.removeCircleKey(spaceId);
    if (!isFirebaseConfigured() || !db) return;

    const spaceDocRef = doc(db, 'spaces', spaceId);
    const snap = await getDoc(spaceDocRef);
    if (!snap.exists()) return;

    const data = snap.data() as Space & { memberUids?: string[] };
    const isOwner = data.memberUids?.[0] === user.uid;

    if (isOwner) {
      await deleteDoc(spaceDocRef);
    } else {
      const nextMemberUids = (data.memberUids || []).filter((uid) => uid !== user.uid);
      const nextMembers = (data.members || []).filter((m) => m.id !== user.uid);
      await updateDoc(spaceDocRef, {
        memberUids: nextMemberUids,
        members: nextMembers,
        updatedAt: Date.now(),
      });
    }
  }
}
