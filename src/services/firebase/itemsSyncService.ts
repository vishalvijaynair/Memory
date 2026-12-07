import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebaseConfig';
import { AuthorInfo } from '../../types';
import { UserAccount } from './authService';
import { CircleCrypto } from '../crypto/circleCrypto';

export type ItemType = 'notes' | 'tasks' | 'events' | 'goals';

const ITEM_COLLECTIONS: readonly ItemType[] = ['notes', 'tasks', 'events', 'goals'];

interface EncryptedDocEnvelope {
  id: string;
  spaceId: string;
  isEncrypted?: boolean;
  encryptedPayload?: string;
  createdBy?: AuthorInfo;
  createdAt?: number;
}

export const ItemsSyncService = {
  subscribeToSpaceItems(
    spaceId: string,
    onCollectionUpdate: (col: ItemType, items: any[]) => void
  ): Unsubscribe {
    if (!isFirebaseConfigured() || !db || spaceId === 'personal') return () => {};

    const firestore = db;
    const unsubs: Unsubscribe[] = [];

    try {
      for (const colName of ITEM_COLLECTIONS) {
        unsubs.push(
          onSnapshot(
            collection(firestore, 'spaces', spaceId, colName),
            async (snap) => {
              const keyHex = await CircleCrypto.getCircleKey(spaceId);
              const items = snap.docs.map((d) => {
                const raw = d.data() as EncryptedDocEnvelope;
                if (raw.isEncrypted && raw.encryptedPayload) {
                  const decrypted = keyHex
                    ? CircleCrypto.decryptObject<Record<string, any>>(raw.encryptedPayload, keyHex)
                    : null;

                  if (decrypted) {
                    const { authorName, ...rest } = decrypted;
                    return {
                      ...rest,
                      id: d.id,
                      spaceId,
                      createdAt: raw.createdAt || Date.now(),
                      createdBy: {
                        id: raw.createdBy?.id || '',
                        name: authorName || raw.createdBy?.name || 'Member',
                      },
                    };
                  }

                  return {
                    id: d.id,
                    spaceId,
                    title: '🔒 Encrypted Memory (Password Required)',
                    completed: false,
                    date: '',
                    content: '',
                    createdAt: raw.createdAt || Date.now(),
                    createdBy: raw.createdBy,
                  };
                }
                return { ...raw, id: d.id, spaceId };
              });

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

  async syncSaveItem<T extends { id: string; createdAt?: number; createdBy?: AuthorInfo }>(
    spaceId: string,
    collectionName: ItemType,
    item: T,
    user: UserAccount
  ): Promise<void> {
    if (!isFirebaseConfigured() || !db || spaceId === 'personal') return;

    const keyHex = await CircleCrypto.getCircleKey(spaceId);
    if (!keyHex) {
      throw new Error('Missing encryption key for this circle. Re-join with password.');
    }

    const { id, createdAt, createdBy, spaceId: _s, ...sensitiveFields } = item as T & {
      spaceId?: string;
    };

    const hasRealAuthor = Boolean(createdBy?.id && createdBy.id !== 'user_local');
    const resolvedAuthorId = hasRealAuthor ? createdBy!.id : user.uid;
    const resolvedAuthorName = hasRealAuthor
      ? createdBy!.name || user.displayName || 'You'
      : user.displayName || 'You';

    const encryptedPayload = CircleCrypto.encryptObject(
      { ...sensitiveFields, authorName: resolvedAuthorName },
      keyHex
    );

    await setDoc(
      doc(db, 'spaces', spaceId, collectionName, id),
      {
        id,
        spaceId,
        isEncrypted: true,
        encryptedPayload,
        createdBy: { id: resolvedAuthorId, name: 'Encrypted' },
        createdAt: createdAt || Date.now(),
        updatedAt: Date.now(),
      },
      { merge: true }
    );
  },

  async syncDeleteItem(spaceId: string, collectionName: ItemType, itemId: string): Promise<void> {
    if (!isFirebaseConfigured() || !db || spaceId === 'personal') return;
    try {
      await deleteDoc(doc(db, 'spaces', spaceId, collectionName, itemId));
    } catch (error) {
      console.warn(`[ItemsSyncService] Delete ${collectionName} failed:`, error);
    }
  },
};
