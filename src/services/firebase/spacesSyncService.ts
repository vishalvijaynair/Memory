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
import colors from '../../constants/colors';
import emojis from '../../constants/emojis';

interface EncryptedSpaceMeta {
  name: string;
  icon: string;
  description?: string;
}

function decryptSpaceDoc(spaceId: string, raw: Space, keyHex: string | null): Space {
  if (raw.isEncrypted && raw.encryptedMeta && keyHex) {
    const meta = CircleCrypto.decryptObject<EncryptedSpaceMeta>(raw.encryptedMeta, keyHex);
    if (meta) {
      return { ...raw, id: spaceId, name: meta.name, icon: meta.icon, description: meta.description };
    }
  }
  return { ...raw, id: spaceId };
}

export const SpacesSyncService = {
  async createRemoteSpace(
    spaceData: { name: string; icon: string; color: string; description?: string; password: string },
    user: UserAccount
  ): Promise<Space> {
    if (!isFirebaseConfigured() || !db) {
      throw new Error('Firebase is not configured. Check .env and restart Metro.');
    }

    const spaceId = `circle_${Date.now().toString(36)}${Math.random().toString(36).substring(2, 6)}`;
    const inviteCode = CircleCrypto.generateInviteCode();
    const now = Date.now();
    const { salt, joinPasswordHash, masterKeyHex } = CircleCrypto.deriveSecret(spaceData.password);

    await CircleCrypto.saveCircleKey(spaceId, masterKeyHex);

    const meta: EncryptedSpaceMeta = {
      name: spaceData.name.trim(),
      icon: spaceData.icon,
      description: spaceData.description?.trim() || undefined,
    };

    const docData = {
      id: spaceId,
      name: 'Encrypted Circle',
      type: 'shared' as const,
      icon: emojis.ENCRYPTED,
      color: spaceData.color,
      inviteCode,
      salt,
      joinPasswordHash,
      encryptedMeta: CircleCrypto.encryptObject(meta, masterKeyHex),
      isEncrypted: true,
      memberUids: [user.uid],
      members: [
        {
          id: user.uid,
          name: user.displayName || 'Owner',
          isOwner: true,
          avatarColor: spaceData.color,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    await setDoc(doc(db, 'spaces', spaceId), docData);
    return { ...docData, name: meta.name, icon: meta.icon, description: meta.description };
  },

  async joinRemoteSpaceWithCode(code: string, password: string, user: UserAccount): Promise<Space> {
    if (!isFirebaseConfigured() || !db) {
      throw new Error('Firebase is not configured. Check .env and restart Metro.');
    }

    const cleanCode = CircleCrypto.normalizeInviteCode(code);
    if (!cleanCode) throw new Error('Please enter an invite code.');
    if (!password) throw new Error('Please enter the circle password.');

    const snap = await getDocs(query(collection(db, 'spaces'), where('inviteCode', '==', cleanCode), limit(1)));
    if (snap.empty) throw new Error('No circle found with that invite code.');

    const docSnap = snap.docs[0];
    const remote = docSnap.data() as Space & { memberUids?: string[] };

    let keyHex: string | null = null;
    if (remote.salt && remote.joinPasswordHash) {
      keyHex = CircleCrypto.verifyAndDerive(password, remote.salt, remote.joinPasswordHash);
      if (!keyHex) throw new Error('Incorrect circle password.');
      await CircleCrypto.saveCircleKey(docSnap.id, keyHex);
    }

    if (!remote.memberUids?.includes(user.uid)) {
      const newMember: SpaceMember = {
        id: user.uid,
        name: user.displayName || 'Member',
        isOwner: false,
        avatarColor: remote.color || colors.SPACE_CLOUD_BLUE,
      };
      const members = [...(remote.members || []), newMember];
      await updateDoc(docSnap.ref, {
        members,
        memberUids: arrayUnion(user.uid),
        updatedAt: Date.now(),
      });
      remote.members = members;
    }

    return decryptSpaceDoc(docSnap.id, remote, keyHex);
  },

  subscribeToUserSpaces(
    user: UserAccount,
    onUpdate: (spaces: Space[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    if (!isFirebaseConfigured() || !db) return () => {};

    try {
      const q = query(collection(db, 'spaces'), where('memberUids', 'array-contains', user.uid));
      return onSnapshot(
        q,
        async (snap) => {
          const keyring = await CircleCrypto.loadKeyring();
          const list = snap.docs.map((d) =>
            decryptSpaceDoc(d.id, d.data() as Space, keyring[d.id] || null)
          );
          onUpdate(list);
        },
        (error) => {
          console.warn('[SpacesSyncService] Listener error:', error);
          onError?.(error);
        }
      );
    } catch (err: any) {
      onError?.(err);
      return () => {};
    }
  },

  async deleteRemoteSpace(spaceId: string, user: UserAccount): Promise<void> {
    await CircleCrypto.removeCircleKey(spaceId);
    if (!isFirebaseConfigured() || !db) return;

    const spaceRef = doc(db, 'spaces', spaceId);
    const snap = await getDoc(spaceRef);
    if (!snap.exists()) return;

    const data = snap.data() as Space & { memberUids?: string[] };
    if (data.memberUids?.[0] === user.uid) {
      await deleteDoc(spaceRef);
    } else {
      await updateDoc(spaceRef, {
        memberUids: (data.memberUids || []).filter((uid) => uid !== user.uid),
        members: (data.members || []).filter((m) => m.id !== user.uid),
        updatedAt: Date.now(),
      });
    }
  },
};
