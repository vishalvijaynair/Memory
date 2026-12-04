import {
  collection,
  doc,
  setDoc,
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

export class SpacesSyncService {
  /**
   * Creates a shared space/circle in Firestore.
   */
  static async createRemoteSpace(
    spaceData: {
      name: string;
      icon: string;
      color: string;
      description?: string;
    },
    user: UserAccount
  ): Promise<Space> {
    const spaceId = 'circle_' + Math.random().toString(36).substring(2, 9);
    const inviteCode =
      spaceData.name.substring(0, 3).toUpperCase().replace(/[^A-Z]/g, 'MEM') +
      '-' +
      Math.floor(1000 + Math.random() * 9000);

    const initialMember: SpaceMember = {
      id: user.uid,
      name: user.displayName || 'Creator',
      isOwner: true,
      avatarColor: spaceData.color,
    };

    const newSpace: Space = {
      id: spaceId,
      name: spaceData.name.trim(),
      type: 'shared',
      icon: spaceData.icon,
      color: spaceData.color,
      description: spaceData.description?.trim(),
      inviteCode,
      members: [initialMember],
      createdAt: Date.now(),
    };

    if (isFirebaseConfigured() && db) {
      try {
        const spaceDocRef = doc(db, 'spaces', spaceId);
        await setDoc(spaceDocRef, {
          ...newSpace,
          memberUids: [user.uid],
        });
      } catch (error) {
        console.warn('[SpacesSyncService] Failed creating remote space in Firestore:', error);
      }
    }

    return newSpace;
  }

  /**
   * Joins an existing shared space by invite code.
   */
  static async joinRemoteSpaceWithCode(
    code: string,
    user: UserAccount
  ): Promise<Space | null> {
    const cleanCode = code.trim().toUpperCase();

    if (isFirebaseConfigured() && db) {
      try {
        const spacesRef = collection(db, 'spaces');
        const q = query(spacesRef, where('inviteCode', '==', cleanCode), limit(1));
        const snapshot = await getDocs(q);

        if (snapshot.empty) {
          return null;
        }

        const docSnap = snapshot.docs[0];
        const remoteData = docSnap.data() as Space & { memberUids?: string[] };

        // Check if user is already a member
        const alreadyMember = remoteData.members?.some((m) => m.id === user.uid);
        if (alreadyMember) {
          return {
            ...remoteData,
            id: docSnap.id,
          };
        }

        const newMember: SpaceMember = {
          id: user.uid,
          name: user.displayName || 'Friend',
          isOwner: false,
          avatarColor: remoteData.color || '#60A5FA',
        };

        const updatedMembers = [...(remoteData.members || []), newMember];

        await updateDoc(docSnap.ref, {
          members: updatedMembers,
          memberUids: arrayUnion(user.uid),
          updatedAt: Date.now(),
        });

        return {
          ...remoteData,
          id: docSnap.id,
          members: updatedMembers,
        };
      } catch (error) {
        console.warn('[SpacesSyncService] Failed joining space in Firestore:', error);
      }
    }

    return null;
  }

  /**
   * Subscribes to real-time updates for all shared spaces the user is part of.
   */
  static subscribeToUserSpaces(
    user: UserAccount,
    onUpdate: (spaces: Space[]) => void
  ): Unsubscribe {
    if (isFirebaseConfigured() && db) {
      try {
        const spacesRef = collection(db, 'spaces');
        const q = query(spacesRef, where('memberUids', 'array-contains', user.uid));

        return onSnapshot(
          q,
          (snapshot) => {
            const list: Space[] = [];
            snapshot.forEach((d) => {
              const data = d.data() as Space;
              list.push({
                ...data,
                id: d.id,
              });
            });
            onUpdate(list);
          },
          (error) => {
            console.warn('[SpacesSyncService] Realtime listener error:', error);
          }
        );
      } catch (err) {
        console.warn('[SpacesSyncService] Realtime subscription init error:', err);
      }
    }

    return () => {};
  }

  /**
   * Deletes or leaves a remote space.
   */
  static async deleteRemoteSpace(spaceId: string, _user: UserAccount): Promise<void> {
    if (!isFirebaseConfigured() || !db) return;

    try {
      const spaceDocRef = doc(db, 'spaces', spaceId);
      await deleteDoc(spaceDocRef);
    } catch (error) {
      console.warn('[SpacesSyncService] Error deleting remote space:', error);
    }
  }
}
