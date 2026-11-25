import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SearchBar } from './common/SearchBar';
import { NoteIcon } from './icons/NoteIcon';
import { TaskIcon } from './icons/TaskIcon';
import { EventIcon } from './icons/EventIcon';
import { GoalIcon } from './icons/GoalIcon';
import { CheckmarkSmallIcon } from './icons/CheckmarkSmallIcon';
import { StorageService } from '../services/storage';
import { NoteItem, TaskItem, EventItem, GoalItem, ScreenType, SCREENS } from '../types';
import { useSpaces } from '../context/SpacesContext';
import colors from '../constants/colors';

type SearchFilterType = 'all' | 'notes' | 'tasks' | 'events' | 'goals';

interface SearchResultItem {
  id: string;
  type: 'note' | 'task' | 'event' | 'goal';
  title: string;
  subtitle?: string;
  extraInfo?: string;
  isCompleted?: boolean;
  dateStr?: string;
  spaceId?: string;
  spaceName?: string;
  spaceIcon?: string;
  spaceColor?: string;
}

interface SearchModalProps {
  visible: boolean;
  onClose: () => void;
  onNavigateToScreen: (screen: ScreenType) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  visible,
  onClose,
  onNavigateToScreen,
}) => {
  const insets = useSafeAreaInsets();
  const { spaces, isVaultUnlocked, vaultSettings } = useSpaces();
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<SearchFilterType>('all');

  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [goals, setGoals] = useState<GoalItem[]>([]);

  useEffect(() => {
    if (visible) {
      loadAllData();
      setQuery('');
      setActiveFilter('all');
    }
  }, [visible]);

  const loadAllData = async () => {
    const [n, t, e, g] = await Promise.all([
      StorageService.getNotes(),
      StorageService.getTasks(),
      StorageService.getEvents(),
      StorageService.getGoals(),
    ]);
    setNotes(n);
    setTasks(t);
    setEvents(e);
    setGoals(g);
  };

  const allItems: SearchResultItem[] = useMemo(() => {
    const list: SearchResultItem[] = [];
    const isPersonalLocked = vaultSettings.isPinSet && !isVaultUnlocked;
    const getSpace = (spaceId?: string) => spaces.find((s) => s.id === (spaceId || 'personal'));

    notes.forEach((item) => {
      const sId = item.spaceId || 'personal';
      if (sId === 'personal' && isPersonalLocked) return;
      const sp = getSpace(sId);
      list.push({
        id: item.id,
        type: 'note',
        title: item.title,
        subtitle: item.content?.trim() || undefined,
        spaceId: sId,
        spaceName: sp?.name,
        spaceIcon: sp?.icon,
        spaceColor: sp?.color,
        dateStr: item.updatedAt
          ? new Date(item.updatedAt).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
            })
          : undefined,
      });
    });

    tasks.forEach((item) => {
      const sId = item.spaceId || 'personal';
      if (sId === 'personal' && isPersonalLocked) return;
      const sp = getSpace(sId);
      list.push({
        id: item.id,
        type: 'task',
        title: item.title,
        subtitle: item.description?.trim() || undefined,
        isCompleted: item.completed,
        spaceId: sId,
        spaceName: sp?.name,
        spaceIcon: sp?.icon,
        spaceColor: sp?.color,
        extraInfo: item.dueDate
          ? `${item.dueDate}${item.dueTime ? ' ' + item.dueTime : ''}`
          : undefined,
      });
    });

    events.forEach((item) => {
      const sId = item.spaceId || 'personal';
      if (sId === 'personal' && isPersonalLocked) return;
      const sp = getSpace(sId);
      const locationNote = [item.location, item.notes].filter(Boolean).join(' • ');
      list.push({
        id: item.id,
        type: 'event',
        title: item.title,
        subtitle: locationNote || undefined,
        spaceId: sId,
        spaceName: sp?.name,
        spaceIcon: sp?.icon,
        spaceColor: sp?.color,
        extraInfo: `${item.date}${item.time ? ' at ' + item.time : ''}`,
      });
    });

    goals.forEach((item) => {
      const sId = item.spaceId || 'personal';
      if (sId === 'personal' && isPersonalLocked) return;
      const sp = getSpace(sId);
      list.push({
        id: item.id,
        type: 'goal',
        title: item.title,
        subtitle: item.description?.trim() || undefined,
        spaceId: sId,
        spaceName: sp?.name,
        spaceIcon: sp?.icon,
        spaceColor: sp?.color,
        extraInfo: item.targetDate ? `Target: ${item.targetDate}` : undefined,
      });
    });

    return list;
  }, [notes, tasks, events, goals, spaces, isVaultUnlocked, vaultSettings]);

  const filteredResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    const tokens = q.split(/\s+/).filter(Boolean);

    return allItems.filter((item) => {
      if (activeFilter === 'notes' && item.type !== 'note') return false;
      if (activeFilter === 'tasks' && item.type !== 'task') return false;
      if (activeFilter === 'events' && item.type !== 'event') return false;
      if (activeFilter === 'goals' && item.type !== 'goal') return false;

      if (tokens.length === 0) return true;

      const searchableText = `${item.title} ${item.subtitle || ''} ${item.extraInfo || ''}`.toLowerCase();
      return tokens.every((token) => searchableText.includes(token));
    });
  }, [allItems, query, activeFilter]);

  const countsByType = useMemo(() => {
    const q = query.trim().toLowerCase();
    const tokens = q.split(/\s+/).filter(Boolean);

    const matchesQuery = (item: SearchResultItem) => {
      if (tokens.length === 0) return true;
      const searchableText = `${item.title} ${item.subtitle || ''} ${item.extraInfo || ''}`.toLowerCase();
      return tokens.every((token) => searchableText.includes(token));
    };

    return {
      all: allItems.filter(matchesQuery).length,
      notes: allItems.filter((i) => i.type === 'note' && matchesQuery(i)).length,
      tasks: allItems.filter((i) => i.type === 'task' && matchesQuery(i)).length,
      events: allItems.filter((i) => i.type === 'event' && matchesQuery(i)).length,
      goals: allItems.filter((i) => i.type === 'goal' && matchesQuery(i)).length,
    };
  }, [allItems, query]);

  const handleSelectItem = (item: SearchResultItem) => {
    onClose();
    const screenMap: Record<string, ScreenType> = {
      note: SCREENS.NOTES,
      task: SCREENS.TASKS,
      event: SCREENS.EVENTS,
      goal: SCREENS.GOALS,
    };
    onNavigateToScreen(screenMap[item.type]);
  };

  const getTypeColor = (type: SearchResultItem['type']) => {
    switch (type) {
      case 'note':
        return colors.NOTES_GLOW;
      case 'task':
        return colors.TASKS_GLOW;
      case 'event':
        return colors.EVENTS_GLOW;
      case 'goal':
        return colors.GOALS_GLOW;
    }
  };

  const renderIcon = (type: SearchResultItem['type']) => {
    switch (type) {
      case 'note':
        return <NoteIcon size={20} />;
      case 'task':
        return <TaskIcon size={20} />;
      case 'event':
        return <EventIcon size={20} day={new Date().getDate()} />;
      case 'goal':
        return <GoalIcon size={20} />;
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={[styles.container, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 8 }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Header Bar */}
        <View style={styles.headerRow}>
          <View style={styles.searchBarWrapper}>
            <SearchBar
              value={query}
              onChangeText={setQuery}
              placeholder="Search all memories..."
              autoFocus={true}
            />
          </View>
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={onClose}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Close search"
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>

        {/* Filter Pills */}
        <View style={styles.filterTabsRow}>
          {(
            [
              { key: 'all', label: 'All', count: countsByType.all, color: colors.WHITE },
              { key: 'notes', label: 'Notes', count: countsByType.notes, color: colors.NOTES_GLOW },
              { key: 'tasks', label: 'Tasks', count: countsByType.tasks, color: colors.TASKS_GLOW },
              { key: 'events', label: 'Events', count: countsByType.events, color: colors.EVENTS_GLOW },
              { key: 'goals', label: 'Goals', count: countsByType.goals, color: colors.GOALS_GLOW },
            ] as const
          ).map((tab) => {
            const isActive = activeFilter === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[
                  styles.filterPill,
                  isActive && {
                    backgroundColor: tab.color + '25',
                    borderColor: tab.color,
                  },
                ]}
                onPress={() => setActiveFilter(tab.key)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    isActive && { color: tab.color, fontWeight: '700' },
                  ]}
                >
                  {tab.label} ({tab.count})
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Results List */}
        {filteredResults.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>
              {query.trim().length > 0 ? 'No matching memories' : 'Search your memory'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {query.trim().length > 0
                ? `No items found matching "${query}". Try different keywords.`
                : 'Instantly find any note, task, scheduled event, or life goal.'}
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredResults}
            keyExtractor={(item) => `${item.type}-${item.id}`}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => {
              const typeColor = getTypeColor(item.type);
              return (
                <TouchableOpacity
                  style={styles.resultCard}
                  onPress={() => handleSelectItem(item)}
                  activeOpacity={0.7}
                >
                  <View style={styles.cardLeft}>
                    <View style={[styles.typeIconContainer, { borderColor: typeColor + '40' }]}>
                      {renderIcon(item.type)}
                    </View>
                    <View style={styles.cardDetails}>
                      <View style={styles.titleRow}>
                        <Text
                          style={[
                            styles.itemTitle,
                            item.isCompleted && styles.completedTitle,
                          ]}
                          numberOfLines={1}
                        >
                          {item.title}
                        </Text>
                        <View style={styles.badgesWrapper}>
                          {item.spaceName && (
                            <View
                              style={[
                                styles.spaceBadge,
                                {
                                  backgroundColor: (item.spaceColor || colors.TEXT_MUTED) + '20',
                                  borderColor: (item.spaceColor || colors.TEXT_MUTED) + '50',
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.spaceBadgeText,
                                  { color: item.spaceColor || colors.WHITE },
                                ]}
                              >
                                {item.spaceIcon} {item.spaceName}
                              </Text>
                            </View>
                          )}
                          <View
                            style={[
                              styles.typeBadge,
                              { backgroundColor: typeColor + '20', borderColor: typeColor + '50' },
                            ]}
                          >
                            <Text style={[styles.typeBadgeText, { color: typeColor }]}>
                              {item.type.toUpperCase()}
                            </Text>
                          </View>
                        </View>
                      </View>

                      {item.subtitle ? (
                        <Text style={styles.itemSubtitle} numberOfLines={2}>
                          {item.subtitle}
                        </Text>
                      ) : null}

                      {item.extraInfo || item.dateStr ? (
                        <View style={styles.metaRow}>
                          <Text style={styles.metaText}>
                            {item.extraInfo || item.dateStr}
                          </Text>
                          {item.isCompleted ? (
                            <View style={styles.completedBadge}>
                              <CheckmarkSmallIcon size={12} color={colors.TASKS_GLOW} />
                              <Text style={styles.completedBadgeText}>Completed</Text>
                            </View>
                          ) : null}
                        </View>
                      ) : null}
                    </View>
                  </View>
                </TouchableOpacity>
              );
            }}
          />
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.BACKGROUND_DARK,
    paddingHorizontal: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  searchBarWrapper: {
    flex: 1,
  },
  cancelBtn: {
    paddingLeft: 14,
    paddingVertical: 8,
  },
  cancelText: {
    color: colors.WHITE,
    fontSize: 15,
    fontWeight: '600',
  },
  filterTabsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
    flexWrap: 'wrap',
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderWidth: 1,
    borderColor: colors.BORDER_SUBTLE,
  },
  filterPillText: {
    color: colors.TEXT_MUTED,
    fontSize: 12,
    fontWeight: '500',
  },
  listContent: {
    paddingBottom: 24,
    gap: 10,
  },
  resultCard: {
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.BORDER_SUBTLE,
    padding: 12,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  typeIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  cardDetails: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
  },
  itemTitle: {
    color: colors.WHITE,
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
  },
  completedTitle: {
    textDecorationLine: 'line-through',
    color: colors.TEXT_MUTED,
  },
  typeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  badgesWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  spaceBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  spaceBadgeText: {
    fontSize: 9,
    fontWeight: '700',
  },
  typeBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  itemSubtitle: {
    color: colors.TEXT_MUTED,
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  metaText: {
    color: 'rgba(255, 255, 255, 0.45)',
    fontSize: 12,
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  completedBadgeText: {
    color: colors.TASKS_GLOW,
    fontSize: 11,
    fontWeight: '500',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    marginTop: 60,
  },
  emptyTitle: {
    color: colors.WHITE,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    color: colors.TEXT_MUTED,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});
