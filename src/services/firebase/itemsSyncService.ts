import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebaseConfig';
import { NoteItem, TaskItem, EventItem, GoalItem } from '../../types';
import { UserAccount } from './authService';

export type ItemType = 'notes' | 'tasks' | 'events' | 'goals';

export interface SpaceItemsPayload {
  notes?: NoteItem[];
  tasks?: TaskItem[];
  events?: EventItem[];
  goals?: GoalItem[];
}

export class ItemsSyncService {
  /**
   * Subscribes to real-time updates for notes, tasks, events, and goals in a shared space.
   */
  static subscribeToSpaceItems(
    spaceId: string,
    onUpdate: (payload: SpaceItemsPayload) => void
  ): Unsubscribe {
    if (!isFirebaseConfigured() || !db || spaceId === 'personal') {
      return () => {};
    }

    const unsubs: Unsubscribe[] = [];

    try {
      // Notes listener
      const notesCol = collection(db, 'spaces', spaceId, 'notes');
      unsubs.push(
        onSnapshot(
          notesCol,
          (snap) => {
            const notes: NoteItem[] = [];
            snap.forEach((d) => notes.push({ ...(d.data() as NoteItem), id: d.id, spaceId }));
            onUpdate({ notes });
          },
          (err) => console.warn('[ItemsSyncService] Notes sync error:', err)
        )
      );

      // Tasks listener
      const tasksCol = collection(db, 'spaces', spaceId, 'tasks');
      unsubs.push(
        onSnapshot(
          tasksCol,
          (snap) => {
            const tasks: TaskItem[] = [];
            snap.forEach((d) => tasks.push({ ...(d.data() as TaskItem), id: d.id, spaceId }));
            onUpdate({ tasks });
          },
          (err) => console.warn('[ItemsSyncService] Tasks sync error:', err)
        )
      );

      // Events listener
      const eventsCol = collection(db, 'spaces', spaceId, 'events');
      unsubs.push(
        onSnapshot(
          eventsCol,
          (snap) => {
            const events: EventItem[] = [];
            snap.forEach((d) => events.push({ ...(d.data() as EventItem), id: d.id, spaceId }));
            onUpdate({ events });
          },
          (err) => console.warn('[ItemsSyncService] Events sync error:', err)
        )
      );

      // Goals listener
      const goalsCol = collection(db, 'spaces', spaceId, 'goals');
      unsubs.push(
        onSnapshot(
          goalsCol,
          (snap) => {
            const goals: GoalItem[] = [];
            snap.forEach((d) => goals.push({ ...(d.data() as GoalItem), id: d.id, spaceId }));
            onUpdate({ goals });
          },
          (err) => console.warn('[ItemsSyncService] Goals sync error:', err)
        )
      );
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
   * Pushes a note, task, event, or goal to Firestore for shared circle collaboration.
   */
  static async syncSaveItem<T extends { id: string }>(
    spaceId: string,
    collectionName: ItemType,
    item: T,
    user: UserAccount
  ): Promise<void> {
    if (!isFirebaseConfigured() || !db || spaceId === 'personal') return;

    try {
      const itemRef = doc(db, 'spaces', spaceId, collectionName, item.id);
      const payload = {
        ...item,
        spaceId,
        createdBy: {
          id: user.uid,
          name: user.displayName || 'You',
        },
        updatedAt: Date.now(),
      };
      await setDoc(itemRef, payload, { merge: true });
    } catch (error) {
      console.warn(`[ItemsSyncService] Error saving ${collectionName} item to Firestore:`, error);
    }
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

