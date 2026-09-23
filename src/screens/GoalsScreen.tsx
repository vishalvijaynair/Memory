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
import { GoalIcon } from '../components/icons/GoalIcon';
import { TrashIcon } from '../components/icons/TrashIcon';
import { CheckmarkSmallIcon } from '../components/icons/CheckmarkSmallIcon';
import { CreateGoalModal } from '../components/forms/CreateGoalModal';
import { StorageService } from '../services/storage';
import { GoalItem } from '../types';
import colors from '../constants/colors';
import { commonStyles, METRICS } from '../constants/styles';

interface GoalsScreenProps {
  onBack: () => void;
  openCreateDirectly?: boolean;
}

export const GoalsScreen: React.FC<GoalsScreenProps> = ({
  onBack,
  openCreateDirectly = false,
}) => {
  const insets = useSafeAreaInsets();
  const [goals, setGoals] = useState<GoalItem[]>(() => StorageService.getGoalsSync() || []);
  const [loading, setLoading] = useState<boolean>(() => !StorageService.getGoalsSync());
  const [modalVisible, setModalVisible] = useState(openCreateDirectly);
  const [editingGoal, setEditingGoal] = useState<GoalItem | null>(null);

  useEffect(() => {
    loadGoals();
  }, []);

  const loadGoals = async () => {
    const list = await StorageService.getGoals();
    setGoals(list);
    setLoading(false);
  };

  const handleSaveGoal = async (goalData: Partial<GoalItem>) => {
    const updated = await StorageService.saveGoal(goalData as GoalItem);
    setGoals(updated);
    setEditingGoal(null);
  };

  const handleQuickProgress = async (id: string, delta: number) => {
    const goal = goals.find((g) => g.id === id);
    if (!goal) return;
    const newProgress = Math.min(100, Math.max(0, goal.progress + delta));
    const updated = await StorageService.updateGoalProgress(id, newProgress);
    setGoals(updated);
  };

  const handleToggleMilestone = async (goalId: string, milestoneId: string) => {
    const goal = goals.find((g) => g.id === goalId);
    if (!goal || !goal.milestones) return;

    const updatedMilestones = goal.milestones.map((m) =>
      m.id === milestoneId ? { ...m, completed: !m.completed } : m
    );

    // Auto recalculate progress based on completed milestones
    const completedCount = updatedMilestones.filter((m) => m.completed).length;
    const autoProgress = Math.round((completedCount / updatedMilestones.length) * 100);

    const updatedGoal: GoalItem = {
      ...goal,
      milestones: updatedMilestones,
      progress: autoProgress,
    };

    const updatedList = await StorageService.saveGoal(updatedGoal);
    setGoals(updatedList);
  };

  const handleDeleteGoal = (id: string, title: string) => {
    Alert.alert('Delete Goal', `Are you sure you want to delete "${title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const updated = await StorageService.deleteGoal(id);
          setGoals(updated);
        },
      },
    ]);
  };

  return (
    <View style={[commonStyles.screenContainer, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <ScreenHeader
        title="Goals"
        accentColor={colors.GOALS_GLOW}
        count={goals.length}
        onBack={onBack}
        onAdd={() => {
          setEditingGoal(null);
          setModalVisible(true);
        }}
      />

      {loading ? (
        <View style={styles.loadingContainer} />
      ) : goals.length === 0 ? (
        <EmptyState
          icon={<GoalIcon size={72} />}
          title="No goals set yet"
          description="Set ambitious targets, break them into milestones, and track your long-term success."
          buttonLabel="Set a Goal"
          accentColor={colors.GOALS_GLOW}
          onAction={() => {
            setEditingGoal(null);
            setModalVisible(true);
          }}
        />
      ) : (
        <FlatList
          data={goals}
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
                  {item.targetDate ? (
                    <Text style={styles.targetDateText}>🎯 Target: {item.targetDate}</Text>
                  ) : null}
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleDeleteGoal(item.id, item.title)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <TrashIcon size={18} color={colors.TEXT_MUTED} />
                </TouchableOpacity>
              </View>

              {/* Progress Bar */}
              <View style={styles.progressContainer}>
                <View style={styles.progressBarBg}>
                  <View style={[styles.progressBarFill, { width: `${item.progress}%` }]} />
                </View>
                <Text style={styles.progressPercent}>{item.progress}%</Text>
              </View>

              {/* Quick Adjust Progress */}
              <View style={styles.quickAdjustRow}>
                <Text style={styles.quickLabel}>Quick update:</Text>
                <TouchableOpacity
                  style={styles.quickBtn}
                  onPress={() => handleQuickProgress(item.id, -10)}
                >
                  <Text style={styles.quickBtnText}>-10%</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.quickBtn}
                  onPress={() => handleQuickProgress(item.id, 10)}
                >
                  <Text style={styles.quickBtnText}>+10%</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.quickBtn, item.progress === 100 && styles.quickBtnDone]}
                  onPress={() => handleQuickProgress(item.id, 100 - item.progress)}
                >
                  <Text style={styles.quickBtnText}>100% ✓</Text>
                </TouchableOpacity>
              </View>

              {/* Milestones list */}
              {item.milestones && item.milestones.length > 0 && (
                <View style={styles.milestonesSection}>
                  <Text style={styles.milestonesTitle}>Milestones</Text>
                  {item.milestones.map((m) => (
                    <TouchableOpacity
                      key={m.id}
                      style={styles.milestoneRow}
                      activeOpacity={0.7}
                      onPress={() => handleToggleMilestone(item.id, m.id)}
                    >
                      <View
                        style={[
                          styles.milestoneCheck,
                          m.completed && { backgroundColor: colors.GOALS_GLOW, borderColor: colors.GOALS_GLOW },
                        ]}
                      >
                        {m.completed && <CheckmarkSmallIcon size={12} color={colors.WHITE} />}
                      </View>
                      <Text
                        style={[
                          styles.milestoneText,
                          m.completed && styles.milestoneTextDone,
                        ]}
                      >
                        {m.title}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          )}
        />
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
    gap: 14,
  },
  goalCard: {
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderRadius: METRICS.radiusMd,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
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
  targetDateText: {
    fontSize: 13,
    color: colors.GOALS_GLOW,
    fontWeight: '600',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  progressBarBg: {
    flex: 1,
    height: 8,
    backgroundColor: colors.CANCEL_BUTTON_BG,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.GOALS_GLOW,
    borderRadius: 4,
  },
  progressPercent: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.WHITE,
    minWidth: 38,
    textAlign: 'right',
  },
  quickAdjustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 4,
    paddingBottom: 8,
  },
  quickLabel: {
    fontSize: 12,
    color: colors.TEXT_MUTED,
  },
  quickBtn: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    backgroundColor: colors.CANCEL_BUTTON_BG,
    borderRadius: METRICS.radiusSm,
  },
  quickBtnDone: {
    backgroundColor: colors.GOALS_GLOW + '40',
  },
  quickBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.WHITE,
  },
  milestonesSection: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.BORDER_ROW,
  },
  milestonesTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.TEXT_MUTED,
    marginBottom: 8,
  },
  milestoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  milestoneCheck: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: colors.GOALS_GLOW,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  milestoneText: {
    fontSize: 14,
    color: colors.WHITE,
    flex: 1,
  },
  milestoneTextDone: {
    textDecorationLine: 'line-through',
    color: colors.TEXT_MUTED,
  },
});
