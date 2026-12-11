import {
  collection,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  onSnapshot,
  Unsubscribe,
  CollectionReference,
  DocumentReference,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebaseConfig';
import { AuthorInfo } from '../../types';
import { UserAccount } from './authService';
import { CircleCrypto } from '../crypto/circleCrypto';
import emojis from '../../constants/emojis';

export type ItemType = 'notes' | 'tasks' | 'events' | 'goals';

const ITEM_COLLECTIONS: readonly ItemType[] = ['notes', 'tasks', 'events', 'goals'];

interface EncryptedDocEnvelope {
  id: string;
  spaceId: string;
  isEncrypted?: boolean;
  encryptedPayload?: string;
  createdBy?: AuthorInfo;
  createdAt?: number;
  updatedAt?: number;
}

export interface SyncSaveOptions {
  isEdit?: boolean;
  baseUpdatedAt?: number;
  mergeOnlyFields?: string[];
}

export type SyncSaveResult<T> =
  | { status: 'saved'; updatedAt: number }
  | { status: 'deleted' }
  | { status: 'conflict'; remoteItem: T; editorName: string };

function decryptRemoteDoc(
  docId: string,
  spaceId: string,
  raw: EncryptedDocEnvelope,
  keyHex: string | null
): Record<string, any> {
  if (raw.isEncrypted && raw.encryptedPayload) {
    const decrypted = keyHex
      ? CircleCrypto.decryptObject<Record<string, any>>(raw.encryptedPayload, keyHex)
      : null;

    if (decrypted) {
      const { authorName, editorName, editorId, ...rest } = decrypted;
      const isCircle = spaceId === 'shared' || spaceId.startsWith('circle_');
      return {
        ...rest,
        id: docId,
        spaceId,
        createdAt: raw.createdAt || Date.now(),
        updatedAt: raw.updatedAt || rest.updatedAt || raw.createdAt || Date.now(),
        createdBy: isCircle
          ? {
              id: raw.createdBy?.id || '',
              name: authorName || raw.createdBy?.name || 'Member',
            }
          : raw.createdBy,
        ...(editorName ? { updatedBy: { id: editorId || '', name: editorName } } : {}),
      };
    }

    return {
      id: docId,
      spaceId,
      title: `${emojis.LOCK} Encrypted Memory (Sign In Required)`,
      completed: false,
      date: '',
      content: '',
      createdAt: raw.createdAt || Date.now(),
      updatedAt: raw.updatedAt || raw.createdAt || Date.now(),
      createdBy: raw.createdBy,
    };
  }
  return { ...raw, id: docId, spaceId };
}

function hasOnlyCompletionChanged(
  local: Record<string, any>,
  remote: Record<string, any>
): boolean {
  const keys = ['title', 'description', 'dueDate', 'dueTime', 'hasReminder', 'repeat'];
  return (
    typeof local.completed === 'boolean' &&
    typeof remote.completed === 'boolean' &&
    remote.completed !== local.completed &&
    keys.every((k) => local[k] === remote[k])
  );
}

function getCollectionRef(spaceId: string, colName: ItemType, uid?: string): CollectionReference | null {
  if (!db || spaceId === 'personal') return null;
  if (spaceId === 'cloud_personal') {
    return uid ? collection(db, 'users', uid, colName) : null;
  }
  return collection(db, 'spaces', spaceId, colName);
}

function getDocRef(
  spaceId: string,
  colName: ItemType,
  itemId: string,
  uid?: string
): DocumentReference | null {
  if (!db || spaceId === 'personal') return null;
  if (spaceId === 'cloud_personal') {
    return uid ? doc(db, 'users', uid, colName, itemId) : null;
  }
  return doc(db, 'spaces', spaceId, colName, itemId);
}

export const ItemsSyncService = {
  subscribeToSpaceItems(
    spaceId: string,
    uid: string | undefined,
    onCollectionUpdate: (col: ItemType, items: any[]) => void
  ): Unsubscribe {
    if (!isFirebaseConfigured() || !db || spaceId === 'personal') return () => {};
    if (spaceId === 'cloud_personal' && !uid) return () => {};

    const unsubs: Unsubscribe[] = [];

    try {
      for (const colName of ITEM_COLLECTIONS) {
        const colRef = getCollectionRef(spaceId, colName, uid);
        if (!colRef) continue;

        unsubs.push(
          onSnapshot(
            colRef,
            async (snap) => {
              const keyHex = await CircleCrypto.getCircleKey(spaceId);
              const items = snap.docs.map((d) =>
                decryptRemoteDoc(d.id, spaceId, d.data() as EncryptedDocEnvelope, keyHex)
              );

              onCollectionUpdate(colName, items);
            },
            (err) => console.warn(`[ItemsSyncService] ${colName} sync error:`, err)
          )
        );
      }
    } catch (err) {
      console.warn('[ItemsSyncService] Failed attaching listeners:', err);
    }

    return () => {
      unsubs.forEach((unsub) => {
        try {
          unsub();
        } catch {
          // Ignore detach errors
        }
      });
    };
  },

  async syncSaveItem<
    T extends { id: string; createdAt?: number; createdBy?: AuthorInfo; updatedBy?: AuthorInfo },
  >(
    spaceId: string,
    collectionName: ItemType,
    item: T,
    user: UserAccount,
    options?: SyncSaveOptions
  ): Promise<SyncSaveResult<T>> {
    if (!isFirebaseConfigured() || !db || spaceId === 'personal') {
      return { status: 'saved', updatedAt: Date.now() };
    }

    const itemRef = getDocRef(spaceId, collectionName, item.id, user.uid);
    if (!itemRef) return { status: 'saved', updatedAt: Date.now() };

    const keyHex = await CircleCrypto.getCircleKey(spaceId);
    if (!keyHex) {
      throw new Error(
        spaceId === 'cloud_personal'
          ? 'Cloud Notes locked. Sign in to unlock.'
          : 'Missing encryption key for this circle. Re-join with password.'
      );
    }

    let itemToWrite: Record<string, any> = { ...item };

    if (options?.isEdit) {
      let remoteSnap;
      try {
        remoteSnap = await getDoc(itemRef);
      } catch {
        remoteSnap = null; // Offline: skip conflict check and let write queue
      }

      if (remoteSnap) {
        if (!remoteSnap.exists()) {
          return { status: 'deleted' };
        }

        const rawRemote = remoteSnap.data() as EncryptedDocEnvelope;
        const remoteItem = decryptRemoteDoc(item.id, spaceId, rawRemote, keyHex);

        if (options.mergeOnlyFields?.length) {
          const patched = { ...remoteItem };
          for (const field of options.mergeOnlyFields) {
            patched[field] = (item as Record<string, any>)[field];
          }
          itemToWrite = patched;
        } else if (
          options.baseUpdatedAt &&
          (rawRemote.updatedAt || 0) > options.baseUpdatedAt &&
          remoteItem.updatedBy?.id !== user.uid
        ) {
          if (collectionName === 'tasks' && hasOnlyCompletionChanged(itemToWrite, remoteItem)) {
            itemToWrite.completed = remoteItem.completed;
          } else {
            return {
              status: 'conflict',
              remoteItem: remoteItem as T,
              editorName: remoteItem.updatedBy?.name || remoteItem.createdBy?.name || 'Another member',
            };
          }
        }
      }
    }

    const { id, createdAt, createdBy, updatedBy, spaceId: _s, ...sensitiveFields } = itemToWrite;

    const hasRealAuthor = Boolean(createdBy?.id && createdBy.id !== 'user_local');
    const resolvedAuthorId = hasRealAuthor ? createdBy.id : user.uid;
    const resolvedAuthorName = hasRealAuthor
      ? createdBy.name || user.displayName || 'Member'
      : user.displayName || 'Member';

    const encryptedPayload = CircleCrypto.encryptObject(
      {
        ...sensitiveFields,
        authorName: resolvedAuthorName,
        ...(updatedBy?.name
          ? { editorName: updatedBy.name, editorId: updatedBy.id || user.uid }
          : {}),
      },
      keyHex
    );

    const now = Date.now();
    await setDoc(
      itemRef,
      {
        id,
        spaceId,
        isEncrypted: true,
        encryptedPayload,
        createdBy: { id: resolvedAuthorId, name: 'Encrypted' },
        createdAt: createdAt || now,
        updatedAt: now,
      },
      { merge: true }
    );

    return { status: 'saved', updatedAt: now };
  },

  async syncDeleteItem(
    spaceId: string,
    collectionName: ItemType,
    itemId: string,
    uid?: string
  ): Promise<void> {
    if (!isFirebaseConfigured() || !db || spaceId === 'personal') return;
    const itemRef = getDocRef(spaceId, collectionName, itemId, uid);
    if (!itemRef) return;
    try {
      await deleteDoc(itemRef);
    } catch (error) {
      console.warn(`[ItemsSyncService] Delete ${collectionName} failed:`, error);
    }
  },
};
