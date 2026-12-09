import { AuthorInfo } from '../types';

export function formatAuthorAttribution(
  createdBy?: AuthorInfo,
  updatedBy?: AuthorInfo,
  currentUserId?: string | null
): string | null {
  if (!createdBy) return null;

  const creatorName =
    currentUserId && createdBy.id === currentUserId ? 'You' : createdBy.name;

  if (updatedBy) {
    const isSameActor =
      (updatedBy.id && createdBy.id && updatedBy.id === createdBy.id) ||
      updatedBy.name === createdBy.name;
    if (!isSameActor) {
      const editorName =
        currentUserId && updatedBy.id === currentUserId ? 'You' : updatedBy.name;
      return `By ${creatorName} • Edited by ${editorName}`;
    }
    return `By ${creatorName} (edited)`;
  }

  return creatorName;
}

