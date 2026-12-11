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
import { TaskIcon } from '../components/icons/TaskIcon';
import { TrashIcon } from '../components/icons/TrashIcon';
import { CheckmarkSmallIcon } from '../components/icons/CheckmarkSmallIcon';
import { CreateTaskModal } from '../components/forms/CreateTaskModal';
import { useSpaces } from '../context/SpacesContext';
import { StorageService } from '../services/storage';
import { formatAuthorAttribution } from '../utils/authorLabel';
import { TaskItem } from '../types';
import colors from '../constants/colors';
import emojis from '../constants/emojis';
import { commonStyles, METRICS } from '../constants/styles';

interface TasksScreenProps {
  onBack: () => void;
  openCreateDirectly?: boolean;
}

export const TasksScreen: React.FC<TasksScreenProps> = ({
  onBack,
  openCreateDirectly = false,
}) => {
  const insets = useSafeAreaInsets();
  const { activeSpace, activeSpaceId, currentUser, buildItemAuthor, buildEditorAuthor } = useSpaces();
  const [tasks, setTasks] = useState<TaskItem[]>(() => StorageService.getTasksSync() || []);
  const [loading, setLoading] = useState<boolean>(() => !StorageService.getTasksSync());
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [modalVisible, setModalVisible] = useState(openCreateDirectly);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [itemToDelete, setItemToDelete] = useState<{ id: string, title: string } | null>(null);

  useEffect(() => {
    loadTasks();
    const unsub = StorageService.subscribe(() => {
      loadTasks();
    });
    return () => unsub();
  }, []);

  const loadTasks = async () => {
    const list = await StorageService.getTasks();
    setTasks(list);
    setLoading(false);
  };

  const handleToggleTask = async (id: string) => {
    const updated = await StorageService.toggleTask(id);
    setTasks(updated);
  };

  const handleSaveTask = async (taskData: Partial<TaskItem>) => {
    const baseUpdatedAt = editingTask ? editingTask.updatedAt ?? editingTask.createdAt : undefined;
    const latest = editingTask
      ? StorageService.getTasksSync()?.find((t) => t.id === editingTask.id)
      : undefined;
    const toSave: TaskItem = {
      ...(taskData as TaskItem),
      completed: latest?.completed ?? taskData.completed ?? false,
      spaceId: taskData.spaceId || activeSpaceId,
      createdBy: buildItemAuthor(taskData.createdBy || editingTask?.createdBy),
      updatedBy: editingTask ? buildEditorAuthor() : undefined,
      updatedAt: editingTask ? Date.now() : undefined,
    };
    const updated = await StorageService.saveTask(toSave, baseUpdatedAt);
    setTasks(updated);
    setEditingTask(null);
  };

  const handleDeleteTask = (id: string, title: string) => {
    setItemToDelete({ id, title });
  };

  const confirmDelete = async () => {
    if (itemToDelete) {
      const updated = await StorageService.deleteTask(itemToDelete.id);
      setTasks(updated);
      setItemToDelete(null);
    }
  };

  const spaceTasks = tasks.filter((t) => (t.spaceId || 'personal') === activeSpaceId);

  const filteredTasks = spaceTasks.filter((t) => {
    if (filter === 'pending' && t.completed) return false;
    if (filter === 'completed' && !t.completed) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        t.title.toLowerCase().includes(q) ||
        (t.description && t.description.toLowerCase().includes(q)) ||
        (t.dueDate && t.dueDate.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  return (
    <View style={[commonStyles.screenContainer, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <ScreenHeader
        title="Tasks"
        accentColor={colors.TASKS_GLOW}
        onBack={onBack}
      />

      {activeSpace.type !== 'personal' && (
        <View
          style={[
            styles.spaceBanner,
            {
              backgroundColor: (activeSpace.color || colors.TASKS_GLOW) + '15',
              borderColor: (activeSpace.color || colors.TASKS_GLOW) + '40',
            },
          ]}
        >
          <Text style={styles.spaceBannerEmoji}>{activeSpace.icon}</Text>
          <Text
            style={[
              styles.spaceBannerText,
              { color: activeSpace.color || colors.TASKS_GLOW },
            ]}
          >
            {activeSpace.name} ({activeSpace.type === 'shared' ? 'Shared Circle' : 'Cloud Synced'})
          </Text>
        </View>
      )}

      {spaceTasks.length > 0 && (
        <View style={styles.searchContainer}>
          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={`Search ${activeSpace.name} tasks...`}
          />
        </View>
      )}

      {/* Filter Tabs */}
      {spaceTasks.length > 0 && (
        <View style={styles.filterRow}>
          {(['all', 'pending', 'completed'] as const).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[
                styles.filterTab,
                filter === tab && { backgroundColor: colors.TASKS_GLOW + '25', borderColor: colors.TASKS_GLOW },
              ]}
              onPress={() => setFilter(tab)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.filterTabText,
                  filter === tab && { color: colors.TASKS_GLOW, fontWeight: '700' },
                ]}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {loading ? (
        <View style={styles.loadingContainer} />
      ) : spaceTasks.length === 0 ? (
        <EmptyState
          icon={<TaskIcon size={72} />}
          title={activeSpace.type === 'shared' ? `No tasks in ${activeSpace.name}` : 'No tasks yet'}
          description={
            activeSpace.type === 'shared'
              ? `Manage collaborative tasks, chores, and group action items for ${activeSpace.name}.`
              : 'Organize your daily priorities, focus tasks, and action items.'
          }
          buttonLabel="Add a Task"
          accentColor={activeSpace.color || colors.TASKS_GLOW}
          onAction={() => {
            setEditingTask(null);
            setModalVisible(true);
          }}
        />
      ) : filteredTasks.length === 0 ? (
        <View style={styles.noResultsContainer}>
          <Text style={styles.noResultsText}>
            {searchQuery.trim()
              ? `No tasks matching "${searchQuery}"`
              : `No ${filter} tasks found`}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredTasks}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={styles.taskCard}>
              {/* Checkbox */}
              <TouchableOpacity
                style={[
                  styles.checkbox,
                  item.completed && { backgroundColor: colors.TASKS_GLOW, borderColor: colors.TASKS_GLOW },
                ]}
                onPress={() => handleToggleTask(item.id)}
                activeOpacity={0.7}
              >
                {item.completed && <CheckmarkSmallIcon size={14} color={colors.WHITE} />}
              </TouchableOpacity>

              {/* Task Details */}
              <TouchableOpacity
                style={styles.taskDetails}
                activeOpacity={0.7}
                onPress={() => {
                  setEditingTask(item);
                  setModalVisible(true);
                }}
              >
                <Text
                  style={[
                    styles.taskTitle,
                    item.completed && styles.taskTitleDone,
                  ]}
                  numberOfLines={2}
                >
                  {item.title}
                </Text>

                <View style={styles.taskFooterRow}>
                  {(item.dueDate || item.dueTime) ? (
                    <Text style={styles.dueDateText}>
                      {emojis.CLOCK} {item.dueDate || ""}{item.dueDate && item.dueTime ? " • " : ""}{item.dueTime || ""}
                    </Text>
                  ) : null}
                  {(() => {
                    const label = formatAuthorAttribution(item.createdBy, item.updatedBy, currentUser?.uid);
                    return label ? (
                      <View style={styles.authorBadge}>
                        <Text style={styles.authorBadgeText}>{emojis.USER} {label}</Text>
                      </View>
                    ) : null;
                  })()}
                </View>
              </TouchableOpacity>

              {/* Delete */}
              <TouchableOpacity
                onPress={() => handleDeleteTask(item.id, item.title)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={styles.deleteBtn}
              >
                <TrashIcon size={18} color={colors.TEXT_MUTED} />
              </TouchableOpacity>
            </View>
          )}
        />
      )}

      {/* Floating Action Button */}
      {!loading && spaceTasks.length > 0 && (
        <View style={styles.fabContainer}>
          <AddButton
            onPress={() => {
              setEditingTask(null);
              setModalVisible(true);
            }}
            size={70}
            colorType="tasks"
          />
        </View>
      )}

      <CreateTaskModal
        visible={modalVisible}
        initialData={editingTask}
        onClose={() => {
          setModalVisible(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
      />

      <DiscardConfirmationModal
        visible={!!itemToDelete}
        title="Delete Task"
        message={itemToDelete ? `Are you sure you want to delete task "${itemToDelete.title}"?` : ''}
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
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: METRICS.paddingHorizontal,
    gap: 8,
    marginBottom: 14,
  },
  filterTab: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: METRICS.radiusSm,
    backgroundColor: colors.CANCEL_BUTTON_BG,
    borderWidth: 1,
    borderColor: colors.TRANSPARENT,
  },
  filterTabText: {
    fontSize: 13,
    color: colors.TEXT_MUTED,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: METRICS.paddingHorizontal,
    paddingTop: 4,
    paddingBottom: 24,
    gap: 10,
  },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderRadius: METRICS.radiusMd,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.TASKS_GLOW,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  taskDetails: {
    flex: 1,
    marginRight: 10,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.WHITE,
    lineHeight: 22,
  },
  taskTitleDone: {
    textDecorationLine: 'line-through',
    color: colors.TEXT_MUTED,
  },
  dueDateText: {
    fontSize: 12,
    color: colors.TASKS_GLOW,
    fontWeight: '600',
    marginTop: 4,
  },
  taskFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  authorBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  authorBadgeText: {
    fontSize: 11,
    color: colors.TEXT_MUTED,
    fontWeight: '600',
  },
  spaceBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    marginHorizontal: METRICS.paddingHorizontal,
    marginBottom: 10,
    gap: 8,
  },
  spaceBannerEmoji: {
    fontSize: 16,
  },
  spaceBannerText: {
    fontSize: 13,
    fontWeight: '700',
  },
  deleteBtn: {
    padding: 4,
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
