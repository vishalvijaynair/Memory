import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenHeader } from '../components/ScreenHeader';
import { EmptyState } from '../components/EmptyState';
import { DiscardConfirmationModal } from '../components/common/DiscardConfirmationModal';
import { SearchBar } from '../components/common/SearchBar';
import { AddButton } from '../components/AddButton';
import { NoteIcon } from '../components/icons/NoteIcon';
import { TrashIcon } from '../components/icons/TrashIcon';
import { CreateNoteModal } from '../components/forms/CreateNoteModal';
import { StorageService } from '../services/storage';
import { NoteItem } from '../types';
import colors from '../constants/colors';
import { commonStyles, METRICS } from '../constants/styles';

interface NotesScreenProps {
  onBack: () => void;
  openCreateDirectly?: boolean;
}

export const NotesScreen: React.FC<NotesScreenProps> = ({
  onBack,
  openCreateDirectly = false,
}) => {
  const insets = useSafeAreaInsets();
  const [notes, setNotes] = useState<NoteItem[]>(() => StorageService.getNotesSync() || []);
  const [loading, setLoading] = useState<boolean>(() => !StorageService.getNotesSync());
  const [searchQuery, setSearchQuery] = useState('');
  const [modalVisible, setModalVisible] = useState(openCreateDirectly);
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);
  const [itemToDelete, setItemToDelete] = useState<{id: string, title: string} | null>(null);

  useEffect(() => {
    loadNotes();
  }, []);

  const loadNotes = async () => {
    const list = await StorageService.getNotes();
    setNotes(list);
    setLoading(false);
  };

  const filteredNotes = notes.filter((n) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      n.title.toLowerCase().includes(q) ||
      (n.content && n.content.toLowerCase().includes(q))
    );
  });

  const handleSaveNote = async (noteData: Partial<NoteItem>) => {
    const updated = await StorageService.saveNote(noteData as NoteItem);
    setNotes(updated);
    setEditingNote(null);
  };

  const handleDeleteNote = (id: string, title: string) => {
    setItemToDelete({ id, title });
  };

  const confirmDelete = async () => {
    if (itemToDelete) {
      const updated = await StorageService.deleteNote(itemToDelete.id);
      setNotes(updated);
      setItemToDelete(null);
    }
  };

  const formatDate = (timestamp: number) => {
    const d = new Date(timestamp);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <View style={[commonStyles.screenContainer, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <ScreenHeader
        title="Notes"
        accentColor={colors.NOTES_GLOW}
        onBack={onBack}
      />

      {notes.length > 0 && (
        <View style={styles.searchContainer}>
          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search notes..."
          />
        </View>
      )}

      {loading ? (
        <View style={styles.loadingContainer} />
      ) : notes.length === 0 ? (
        <EmptyState
          icon={<NoteIcon size={72} />}
          title="No notes yet"
          description="Capture your brainstorms, brilliant ideas, insights, and reflections."
          buttonLabel="Create a Note"
          accentColor={colors.NOTES_GLOW}
          onAction={() => {
            setEditingNote(null);
            setModalVisible(true);
          }}
        />
      ) : filteredNotes.length === 0 ? (
        <View style={styles.noResultsContainer}>
          <Text style={styles.noResultsText}>No notes matching "{searchQuery}"</Text>
        </View>
      ) : (
        <FlatList
          data={filteredNotes}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.noteCard}
              activeOpacity={0.7}
              onPress={() => {
                setEditingNote(item);
                setModalVisible(true);
              }}
            >
              <View style={styles.cardHeader}>
                <Text style={styles.noteTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <TouchableOpacity
                  onPress={() => handleDeleteNote(item.id, item.title)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  style={styles.deleteBtn}
                >
                  <TrashIcon size={18} color={colors.TEXT_MUTED} />
                </TouchableOpacity>
              </View>

              {item.content ? (
                <Text style={styles.noteSnippet} numberOfLines={2}>
                  {item.content}
                </Text>
              ) : null}

              <Text style={styles.noteDate}>{formatDate(item.updatedAt || item.createdAt)}</Text>
            </TouchableOpacity>
          )}
        />
      )}

      {/* Floating Action Button */}
      {!loading && notes.length > 0 && (
        <View style={styles.fabContainer}>
          <AddButton
            onPress={() => {
              setEditingNote(null);
              setModalVisible(true);
            }}
            size={70}
            colorType="notes"
          />
        </View>
      )}

      <CreateNoteModal
        visible={modalVisible}
        initialData={editingNote}
        onClose={() => {
          setModalVisible(false);
          setEditingNote(null);
        }}
        onSave={handleSaveNote}
      />

      <DiscardConfirmationModal
        visible={!!itemToDelete}
        title="Delete Note"
        message={itemToDelete ? `Are you sure you want to delete note "${itemToDelete.title}"?` : ''}
        icon={<TrashIcon size={28} color={colors.NOTIFICATION_RED} />}
        keepEditingText="Cancel"
        discardText="Delete"
        onKeepEditing={() => setItemToDelete(null)}
        onDiscard={confirmDelete}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
  },
  fabContainer: {
    position: 'absolute',
    bottom: 40,
    alignSelf: 'center',
    zIndex: 10,
  },
  listContent: {
    paddingHorizontal: METRICS.paddingHorizontal,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 12,
  },
  noteCard: {
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderRadius: METRICS.radiusMd,
    padding: 18,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  noteTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
    color: colors.WHITE,
    marginRight: 10,
    lineHeight: 22,
  },
  deleteBtn: {
    padding: 2,
  },
  noteSnippet: {
    fontSize: 14,
    color: colors.TEXT_MUTED,
    lineHeight: 20,
    marginBottom: 10,
  },
  noteDate: {
    fontSize: 13,
    color: colors.NOTES_GLOW,
    fontWeight: '600',
  },
  searchContainer: {
    paddingHorizontal: METRICS.paddingHorizontal,
    marginBottom: 8,
  },
  noResultsContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    marginTop: 40,
  },
  noResultsText: {
    color: colors.TEXT_MUTED,
    fontSize: 15,
    textAlign: 'center',
  },
});
