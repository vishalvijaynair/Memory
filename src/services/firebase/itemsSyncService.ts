import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebaseConfig';
import { AuthorInfo, NoteItem, TaskItem, EventItem, GoalItem } from '../../types';
import { UserAccount } from './authService';
import { CircleCrypto } from '../crypto/circleCrypto';

export type ItemType = 'notes' | 'tasks' | 'events' | 'goals';

const ITEM_COLLECTIONS: readonly ItemType[] = ['notes', 'tasks', 'events', 'goals'];

export interface SpaceItemsPayload {
  notes?: NoteItem[];
  tasks?: TaskItem[];
  events?: EventItem[];
  goals?: GoalItem[];
}

interface EncryptedDocEnvelope {
  id: string;
  spaceId: string;
  isEncrypted?: boolean;
  encryptedPayload?: string;
  createdBy?: AuthorInfo;
  createdAt?: number;
  updatedAt?: number;
  title?: string;
}

export class ItemsSyncService {
  /**
   * Subscribes to real-time updates for notes, tasks, events, and goals in a shared space,
   * automatically decrypting client-side ciphertext using the circle's local encryption key.
   */
  static subscribeToSpaceItems(
    spaceId: string,
    onUpdate: (payload: SpaceItemsPayload) => void
  ): Unsubscribe {
    if (!isFirebaseConfigured() || !db || spaceId === 'personal') {
      return () => {};
    }

    const firestore = db;
    const unsubs: Unsubscribe[] = [];

    try {
      for (const colName of ITEM_COLLECTIONS) {
        const colRef = collection(firestore, 'spaces', spaceId, colName);
        unsubs.push(
          onSnapshot(
            colRef,
            async (snap) => {
              const keyHex = await CircleCrypto.getCircleKey(spaceId);
              const items = snap.docs.map((d) => {
                const raw = d.data() as EncryptedDocEnvelope;
                if (raw.isEncrypted && raw.encryptedPayload) {
                  const decrypted = keyHex
                    ? CircleCrypto.decryptObject<Record<string, any>>(raw.encryptedPayload, keyHex)
                    : null;

                  if (decrypted) {
                    const { authorName, ...restFields } = decrypted;
                    return {
                      ...restFields,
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

                return {
                  ...raw,
                  id: d.id,
                  spaceId,
                };
              });

              onUpdate({ [colName]: items } as SpaceItemsPayload);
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
  }

  /**
   * Encrypts all sensitive fields (title, content, description, dates, progress, author name)
   * with the circle's AES-256 + HMAC key before pushing to Firestore.
   * Zero plaintext content is ever visible in Firestore.
   */
  static async syncSaveItem<T extends { id: string; createdAt?: number; createdBy?: AuthorInfo }>(
    spaceId: string,
    collectionName: ItemType,
    item: T,
    user: UserAccount
  ): Promise<void> {
    if (!isFirebaseConfigured() || !db || spaceId === 'personal') return;

    const keyHex = await CircleCrypto.getCircleKey(spaceId);
    if (!keyHex) {
      throw new Error('Missing encryption key for this circle. Please re-join with password.');
    }

    const { id, createdAt, createdBy, spaceId: _s, ...sensitiveFields } = item as T & {
      spaceId?: string;
    };

    const resolvedAuthorId =
      createdBy?.id && createdBy.id !== 'user_local' ? createdBy.id : user.uid;
    const resolvedAuthorName =
      createdBy?.id && createdBy.id !== 'user_local'
        ? createdBy.name || user.displayName || 'You'
        : user.displayName || 'You';

    const encryptedPayload = CircleCrypto.encryptObject(
      {
        ...sensitiveFields,
        authorName: resolvedAuthorName,
      },
      keyHex
    );

    const itemRef = doc(db, 'spaces', spaceId, collectionName, id);
    await setDoc(
      itemRef,
      {
        id,
        spaceId,
        isEncrypted: true,
        encryptedPayload,
        createdBy: {
          id: resolvedAuthorId,
          name: 'Encrypted',
        },
        createdAt: createdAt || Date.now(),
        updatedAt: Date.now(),
      },
      { merge: true }
    );
  }

  /**
   * Deletes an item from Firestore in a shared space.
   */
  static async syncDeleteItem(
    spaceId: string,
    collectionName: ItemType,
    itemId: string
  ): Promise<void> {
    if (!isFirebaseConfigured() || !db || spaceId === 'personal') return;

    try {
      const itemRef = doc(db, 'spaces', spaceId, collectionName, itemId);
      await deleteDoc(itemRef);
    } catch (error) {
      console.warn(`[ItemsSyncService] Error deleting ${collectionName} item in Firestore:`, error);
    }
  }
}
