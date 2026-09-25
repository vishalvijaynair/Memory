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
  const [itemToDelete, setItemToDelete] = useState<{ id: string, title: string } | null>(null);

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

  return (
    <View style={[commonStyles.screenContainer, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <ScreenHeader
        title="Goals"
        accentColor={colors.GOALS_GLOW}
        onBack={onBack}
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


            </View>
          )}
        />
      )}

      {/* Floating Action Button */}
      {!loading && goals.length > 0 && (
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
});
