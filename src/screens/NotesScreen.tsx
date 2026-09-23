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
  const [modalVisible, setModalVisible] = useState(openCreateDirectly);
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);

  useEffect(() => {
    loadNotes();
  }, []);

  const loadNotes = async () => {
    const list = await StorageService.getNotes();
    setNotes(list);
    setLoading(false);
  };

  const handleSaveNote = async (noteData: Partial<NoteItem>) => {
    const updated = await StorageService.saveNote(noteData as NoteItem);
    setNotes(updated);
    setEditingNote(null);
  };

  const handleDeleteNote = (id: string, title: string) => {
    Alert.alert('Delete Note', `Are you sure you want to delete "${title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const updated = await StorageService.deleteNote(id);
          setNotes(updated);
        },
      },
    ]);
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
        count={notes.length}
        onBack={onBack}
        onAdd={() => {
          setEditingNote(null);
          setModalVisible(true);
        }}
      />

      {loading ? (
        <View style={styles.loadingContainer} />
      ) : notes.length === 0 ? (
        <EmptyState
          icon={<NoteIcon size={72} />}
          title="No notes yet"
          description="Capture your thoughts, book recommendations, and things you want to remember."
          buttonLabel="Create a Note"
          accentColor={colors.NOTES_GLOW}
          onAction={() => {
            setEditingNote(null);
            setModalVisible(true);
          }}
        />
      ) : (
        <FlatList
          data={notes}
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
                >
                  <TrashIcon size={18} color={colors.TEXT_MUTED} />
                </TouchableOpacity>
              </View>

              {item.content ? (
                <Text style={styles.noteSnippet} numberOfLines={3}>
                  {item.content}
                </Text>
              ) : null}

              <Text style={styles.noteDate}>{formatDate(item.updatedAt || item.createdAt)}</Text>
            </TouchableOpacity>
          )}
        />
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
    </View>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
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
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
    shadowColor: colors.BLACK,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  noteTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.WHITE,
    flex: 1,
    marginRight: 10,
  },
  noteSnippet: {
    fontSize: 14,
    color: colors.TEXT_MUTED,
    lineHeight: 20,
    marginBottom: 12,
  },
  noteDate: {
    fontSize: 12,
    color: colors.NOTES_GLOW,
    fontWeight: '600',
  },
});
