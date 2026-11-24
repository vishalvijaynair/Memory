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
import { StorageService } from '../services/storage';
import { TaskItem } from '../types';
import colors from '../constants/colors';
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
  const [tasks, setTasks] = useState<TaskItem[]>(() => StorageService.getTasksSync() || []);
  const [loading, setLoading] = useState<boolean>(() => !StorageService.getTasksSync());
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [modalVisible, setModalVisible] = useState(openCreateDirectly);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [itemToDelete, setItemToDelete] = useState<{ id: string, title: string } | null>(null);

  useEffect(() => {
    loadTasks();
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
    const updated = await StorageService.saveTask(taskData as TaskItem);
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

  const filteredTasks = tasks.filter((t) => {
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

      {tasks.length > 0 && (
        <View style={styles.searchContainer}>
          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search tasks..."
          />
        </View>
      )}

      {/* Filter Tabs */}
      {tasks.length > 0 && (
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
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={<TaskIcon size={72} />}
          title="No tasks yet"
          description="Organize your daily priorities, focus tasks, and action items."
          buttonLabel="Add a Task"
          accentColor={colors.TASKS_GLOW}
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

                {(item.dueDate || item.dueTime) ? (
                  <Text style={styles.dueDateText}>
                    ⏰ {item.dueDate || ""}{item.dueDate && item.dueTime ? " • " : ""}{item.dueTime || ""}
                  </Text>
                ) : null}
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
      {!loading && filteredTasks.length > 0 && (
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
