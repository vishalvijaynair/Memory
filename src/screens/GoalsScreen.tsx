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
import { AddButton } from '../components/AddButton';
import { GoalIcon } from '../components/icons/GoalIcon';
import { TrashIcon } from '../components/icons/TrashIcon';
import { SearchBar } from '../components/common/SearchBar';
import { CreateGoalModal } from '../components/forms/CreateGoalModal';
import { useSpaces } from '../context/SpacesContext';
import { StorageService } from '../services/storage';
import { formatAuthorAttribution } from '../utils/authorLabel';
import { GoalItem } from '../types';
import colors from '../constants/colors';
import emojis from '../constants/emojis';
import { commonStyles, METRICS } from '../constants/styles';

interface GoalsScreenProps {
  onBack: () => void;
  openCreateDirectly?: boolean;
}

type GoalFilter = 'all' | 'target' | 'ongoing';

const GOAL_FILTER_TABS: { key: GoalFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'target', label: 'Target Date' },
  { key: 'ongoing', label: 'Ongoing' },
];

export const GoalsScreen: React.FC<GoalsScreenProps> = ({
  onBack,
  openCreateDirectly = false,
}) => {
  const insets = useSafeAreaInsets();
  const { activeSpace, activeSpaceId, currentUser, buildItemAuthor, buildEditorAuthor } = useSpaces();
  const [goals, setGoals] = useState<GoalItem[]>(() => StorageService.getGoalsSync() || []);
  const [loading, setLoading] = useState<boolean>(() => !StorageService.getGoalsSync());
  const [modalVisible, setModalVisible] = useState(openCreateDirectly);
  const [editingGoal, setEditingGoal] = useState<GoalItem | null>(null);
  const [itemToDelete, setItemToDelete] = useState<{ id: string, title: string } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<GoalFilter>('all');

  useEffect(() => {
    loadGoals();
    const unsub = StorageService.subscribe(() => {
      loadGoals();
    });
    return () => unsub();
  }, []);

  const loadGoals = async () => {
    const list = await StorageService.getGoals();
    setGoals(list);
    setLoading(false);
  };

  const handleSaveGoal = async (goalData: Partial<GoalItem>) => {
    const baseUpdatedAt = editingGoal ? editingGoal.updatedAt ?? editingGoal.createdAt : undefined;
    const latest = editingGoal
      ? StorageService.getGoalsSync()?.find((g) => g.id === editingGoal.id)
      : undefined;
    const toSave: GoalItem = {
      ...(goalData as GoalItem),
      ...(latest ? { progress: latest.progress, contributors: latest.contributors } : {}),
      spaceId: goalData.spaceId || activeSpaceId,
      createdBy: buildItemAuthor(goalData.createdBy || editingGoal?.createdBy),
      updatedBy: editingGoal ? buildEditorAuthor() : undefined,
      updatedAt: editingGoal ? Date.now() : undefined,
    };
    const updated = await StorageService.saveGoal(toSave, baseUpdatedAt);
    setGoals(updated);
    setEditingGoal(null);
  };

  const handleDeleteGoal = (id: string, title: string) => {
    setItemToDelete({ id, title });
  };

  const confirmDelete = async () => {
    if (itemToDelete) {
      const updated = await StorageService.deleteGoal(itemToDelete.id);
      setGoals(updated);
      setItemToDelete(null);
    }
  };

  const spaceGoals = goals.filter((g) => (g.spaceId || 'personal') === activeSpaceId);

  const filteredGoals = spaceGoals.filter((item) => {
    // Filter tab logic
    if (filter === 'target' && !item.targetDate) return false;
    if (filter === 'ongoing' && item.targetDate) return false;

    // Search query matching
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const matchTitle = item.title?.toLowerCase().includes(q);
      const matchDesc = item.description?.toLowerCase().includes(q);
      const matchTarget = item.targetDate?.toLowerCase().includes(q);
      if (!matchTitle && !matchDesc && !matchTarget) {
        return false;
      }
    }

    return true;
  });

  return (
    <View style={[commonStyles.screenContainer, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <ScreenHeader
        title="Goals"
        accentColor={colors.GOALS_GLOW}
        onBack={onBack}
      />

      {activeSpace.type !== 'personal' && (
        <View
          style={[
            styles.spaceBanner,
            {
              backgroundColor: (activeSpace.color || colors.GOALS_GLOW) + '15',
              borderColor: (activeSpace.color || colors.GOALS_GLOW) + '40',
            },
          ]}
        >
          <Text style={styles.spaceBannerEmoji}>{activeSpace.icon}</Text>
          <Text
            style={[
              styles.spaceBannerText,
              { color: activeSpace.color || colors.GOALS_GLOW },
            ]}
          >
            {activeSpace.name} ({activeSpace.type === 'shared' ? 'Shared Goals' : 'Cloud Synced'})
          </Text>
        </View>
      )}

      {/* Search Bar */}
      {spaceGoals.length > 0 && (
        <View style={styles.searchContainer}>
          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={`Search ${activeSpace.name} goals...`}
          />
        </View>
      )}

      {/* Filter Tabs */}
      {spaceGoals.length > 0 && (
        <View style={styles.filterRow}>
          {GOAL_FILTER_TABS.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.filterTab,
                filter === tab.key && {
                  backgroundColor: colors.GOALS_GLOW + '25',
                  borderColor: colors.GOALS_GLOW,
                },
              ]}
              onPress={() => setFilter(tab.key)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.filterTabText,
                  filter === tab.key && { color: colors.GOALS_GLOW, fontWeight: '700' },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {loading ? (
        <View style={styles.loadingContainer} />
      ) : spaceGoals.length === 0 ? (
        <EmptyState
          icon={<GoalIcon size={72} />}
          title={activeSpace.type === 'shared' ? `No shared goals in ${activeSpace.name}` : 'No goals yet'}
          description={
            activeSpace.type === 'shared'
              ? `Set milestones to conquer together—vacation savings, fitness targets, or shared projects.`
              : 'Set clear, meaningful aspirations and milestones to work toward.'
          }
          buttonLabel={activeSpace.type === 'shared' ? 'Create a Shared Goal' : 'Create a Goal'}
          accentColor={activeSpace.color || colors.GOALS_GLOW}
          onAction={() => {
            setEditingGoal(null);
            setModalVisible(true);
          }}
        />
      ) : filteredGoals.length === 0 ? (
        <View style={styles.noResultsContainer}>
          <Text style={styles.noResultsText}>
            {searchQuery.trim()
              ? `No goals matching "${searchQuery}"`
              : `No ${filter === 'target' ? 'targeted' : filter === 'ongoing' ? 'ongoing' : ''} goals found`}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredGoals}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={styles.goalCard}>
              {/* Top Row: Title + Target Date + Delete */}
              <View style={styles.cardHeader}>
                <TouchableOpacity
                  style={styles.titleWrapper}
                  activeOpacity={0.7}
                  onPress={() => {
                    setEditingGoal(item);
                    setModalVisible(true);
                  }}
                >
                  <Text style={styles.goalTitle}>{item.title}</Text>
                  {item.description ? (
                    <Text style={styles.goalDescription} numberOfLines={2}>
                      {item.description}
                    </Text>
                  ) : null}
                  {item.targetDate ? (
                    <Text style={styles.targetDateText}>{emojis.TARGET} Target: {item.targetDate}</Text>
                  ) : null}
                  {(() => {
                    const label = formatAuthorAttribution(item.createdBy, item.updatedBy, currentUser?.uid);
                    return label ? (
                      <View style={styles.authorBadge}>
                        <Text style={styles.authorBadgeText}>
                          {emojis.GROUP} Shared Goal • {label}
                        </Text>
                      </View>
                    ) : null;
                  })()}
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleDeleteGoal(item.id, item.title)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <TrashIcon size={18} color={colors.TEXT_MUTED} />
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      {/* Floating Action Button */}
      {!loading && spaceGoals.length > 0 && (
        <View style={styles.fabContainer}>
          <AddButton
            onPress={() => {
              setEditingGoal(null);
              setModalVisible(true);
            }}
            size={70}
            colorType="goals"
          />
        </View>
      )}

      <CreateGoalModal
        visible={modalVisible}
        initialData={editingGoal}
        onClose={() => {
          setModalVisible(false);
          setEditingGoal(null);
        }}
        onSave={handleSaveGoal}
      />

      <DiscardConfirmationModal
        visible={!!itemToDelete}
        title="Delete Goal"
        message={itemToDelete ? `Are you sure you want to delete goal "${itemToDelete.title}"?` : ''}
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
  searchContainer: {
    paddingHorizontal: METRICS.paddingHorizontal,
    marginBottom: 8,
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
    gap: 14,
  },
  goalCard: {
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderRadius: METRICS.radiusMd,
    padding: 18,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  titleWrapper: {
    flex: 1,
    marginRight: 10,
  },
  goalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.WHITE,
    marginBottom: 4,
  },
  goalDescription: {
    fontSize: 14,
    color: colors.TEXT_MUTED,
    lineHeight: 20,
    marginBottom: 8,
  },
  targetDateText: {
    fontSize: 13,
    color: colors.GOALS_GLOW,
    fontWeight: '600',
  },
  authorBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 6,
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
