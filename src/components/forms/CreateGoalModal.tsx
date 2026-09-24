import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { GoalIcon } from '../icons/GoalIcon';
import { CloseIcon } from '../icons/CloseIcon';
import { ListFormattingBar } from '../common/ListFormattingBar';
import { DateTimeSelector } from '../common/DateTimePickerModal';
import {
  DiscardConfirmationModal,
  useDiscardConfirmation,
} from '../common/DiscardConfirmationModal';
import colors from '../../constants/colors';
import { METRICS } from '../../constants/styles';
import { GoalItem, GoalMilestone } from '../../types';

interface CreateGoalModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (goal: Partial<GoalItem>) => void;
  initialData?: GoalItem | null;
}

export const CreateGoalModal: React.FC<CreateGoalModalProps> = ({
  visible,
  onClose,
  onSave,
  initialData,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [progress, setProgress] = useState(0);
  const [milestones, setMilestones] = useState<GoalMilestone[]>([]);
  const [newMilestoneText, setNewMilestoneText] = useState('');

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title);
      setDescription(initialData.description || '');
      setTargetDate(initialData.targetDate || '');
      setProgress(initialData.progress || 0);
      setMilestones(initialData.milestones || []);
    } else {
      setTitle('');
      setDescription('');
      setTargetDate('');
      setProgress(0);
      setMilestones([]);
      setNewMilestoneText('');
    }
  }, [initialData, visible]);

  const hasUnsavedChanges = Boolean(
    initialData
      ? title !== initialData.title ||
        description !== (initialData.description || '') ||
        targetDate !== (initialData.targetDate || '') ||
        progress !== (initialData.progress || 0) ||
        milestones.length !== (initialData.milestones || []).length
      : title.trim().length > 0 || description.trim().length > 0 || milestones.length > 0
  );

  const {
    showDiscardConfirm,
    handleRequestClose,
    handleConfirmDiscard,
    handleCancelDiscard,
  } = useDiscardConfirmation({
    hasUnsavedChanges,
    onClose,
  });

  const handleAddMilestone = () => {
    if (!newMilestoneText.trim()) return;
    const newM: GoalMilestone = {
      id: Date.now().toString(),
      title: newMilestoneText.trim(),
      completed: false,
    };
    setMilestones((prev) => [...prev, newM]);
    setNewMilestoneText('');
  };

  const handleRemoveMilestone = (id: string) => {
    setMilestones((prev) => prev.filter((m) => m.id !== id));
  };

  const handleSave = () => {
    if (!title.trim()) return;
    onSave({
      id: initialData?.id || Date.now().toString(),
      title: title.trim(),
      description: description.trim() || undefined,
      targetDate: targetDate.trim() || undefined,
      progress,
      milestones,
      createdAt: initialData?.createdAt || Date.now(),
    });
    onClose();
  };

  return (
    <>
      <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleRequestClose}
    >
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 0}
      >
        <TouchableWithoutFeedback onPress={handleRequestClose}>
          <View style={styles.backdrop}>
            <TouchableWithoutFeedback>
              <View style={styles.sheetContainer}>
                {/* Header */}
                <View style={styles.headerRow}>
                  <View style={styles.titleWithIcon}>
                    <GoalIcon size={28} />
                    <Text style={styles.sheetTitle}>
                      {initialData ? 'Edit Goal' : 'New Goal'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.closeBtn}
                    onPress={handleRequestClose}
                    activeOpacity={0.7}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <CloseIcon size={18} color={colors.TEXT_MUTED} />
                  </TouchableOpacity>
                </View>

                <ScrollView
                  style={styles.formScroll}
                  contentContainerStyle={styles.formScrollContent}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  keyboardDismissMode="on-drag"
                >
                  {/* Title Input */}
                  <Text style={styles.inputLabel}>Goal Title</Text>
                  <TextInput
                    style={styles.titleInput}
                    placeholder="e.g., Learn a new language, Going to Gym..."
                    placeholderTextColor={colors.TEXT_MUTED}
                    value={title}
                    onChangeText={setTitle}
                    maxLength={100}
                  />

                  {/* Target Date Picker */}
                  <DateTimeSelector
                    date={targetDate}
                    onChangeDate={setTargetDate}
                    onChangeTime={() => {}}
                    showTime={false}
                    accentColor={colors.GOALS_GLOW}
                    dateLabel="Target Completion Date (Optional)"
                  />

                  {/* Current Progress selector */}
                  <Text style={styles.inputLabel}>Current Progress: {progress}%</Text>
                  <View style={styles.progressBtnRow}>
                    {[0, 25, 50, 75, 100].map((p) => (
                      <TouchableOpacity
                        key={p}
                        style={[
                          styles.progressPreset,
                          progress === p && { backgroundColor: colors.GOALS_GLOW, borderColor: colors.GOALS_GLOW },
                        ]}
                        onPress={() => setProgress(p)}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.progressPresetText,
                            progress === p && { color: colors.WHITE, fontWeight: '700' },
                          ]}
                        >
                          {p}%
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* Description / Motivation Input with List Formatting */}
                  <Text style={styles.inputLabel}>Vision & Motivation (Optional)</Text>
                  <ListFormattingBar
                    text={description}
                    onChangeText={setDescription}
                    accentColor={colors.GOALS_GLOW}
                  />
                  <TextInput
                    style={styles.descInput}
                    placeholder="Why does this goal matter to you? Key success factors..."
                    placeholderTextColor={colors.TEXT_MUTED}
                    value={description}
                    onChangeText={setDescription}
                    multiline
                    textAlignVertical="top"
                  />

                  {/* Milestones Section */}
                  <Text style={styles.inputLabel}>Key Milestones / Action Steps</Text>
                  {milestones.map((m, index) => (
                    <View key={m.id} style={styles.milestoneRow}>
                      <Text style={styles.milestoneIndex}>{index + 1}.</Text>
                      <Text style={styles.milestoneText}>{m.title}</Text>
                      <TouchableOpacity
                        onPress={() => handleRemoveMilestone(m.id)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <CloseIcon size={16} color={colors.TEXT_MUTED} />
                      </TouchableOpacity>
                    </View>
                  ))}

                  <View style={styles.addMilestoneBox}>
                    <TextInput
                      style={styles.milestoneInput}
                      placeholder="Add a milestone step..."
                      placeholderTextColor={colors.TEXT_MUTED}
                      value={newMilestoneText}
                      onChangeText={setNewMilestoneText}
                      onSubmitEditing={handleAddMilestone}
                    />
                    <TouchableOpacity
                      style={styles.addMilestoneBtn}
                      onPress={handleAddMilestone}
                    >
                      <Text style={styles.addMilestoneBtnText}>Add Step</Text>
                    </TouchableOpacity>
                  </View>
                </ScrollView>

                {/* Actions */}
                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={handleRequestClose}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.saveBtn,
                      { opacity: !title.trim() ? 0.6 : 1 },
                    ]}
                    onPress={handleSave}
                    disabled={!title.trim()}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.saveBtnText}>
                      {initialData ? 'Save Changes' : 'Save Goal'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </Modal>

    <DiscardConfirmationModal
      visible={showDiscardConfirm}
      title="Discard Unsaved Goal?"
      message="You have unsaved changes. Are you sure you want to discard them?"
      onKeepEditing={handleCancelDiscard}
      onDiscard={handleConfirmDiscard}
    />
  </>
  );
};

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    backgroundColor: colors.BLACK_TRANSPARENT_75,
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderTopLeftRadius: METRICS.radiusLg,
    borderTopRightRadius: METRICS.radiusLg,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    maxHeight: '92%',
    minHeight: 380,
    borderWidth: 1,
    borderColor: colors.BORDER_MODAL,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  titleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sheetTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.WHITE,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.CANCEL_BUTTON_BG,
    justifyContent: 'center',
    alignItems: 'center',
  },
  formScroll: {
    flexShrink: 1,
    marginBottom: 16,
  },
  formScrollContent: {
    paddingBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.TEXT_MUTED,
    marginBottom: 6,
    marginTop: 10,
  },
  titleInput: {
    backgroundColor: colors.MODAL_ROW_BG,
    borderRadius: METRICS.radiusMd,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: colors.WHITE,
    fontSize: 16,
    fontWeight: '600',
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
    includeFontPadding: false,
  },
  progressBtnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  progressPreset: {
    flex: 1,
    paddingVertical: 10,
    backgroundColor: colors.MODAL_ROW_BG,
    borderRadius: METRICS.radiusSm,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
    alignItems: 'center',
  },
  progressPresetText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.TEXT_MUTED,
  },
  descInput: {
    backgroundColor: colors.MODAL_ROW_BG,
    borderRadius: METRICS.radiusMd,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: colors.WHITE,
    fontSize: 15,
    minHeight: 80,
    maxHeight: 160,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
    includeFontPadding: false,
  },
  milestoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.MODAL_ROW_BG,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: METRICS.radiusSm,
    marginBottom: 8,
    gap: 8,
  },
  milestoneIndex: {
    color: colors.GOALS_GLOW,
    fontWeight: '700',
    fontSize: 14,
  },
  milestoneText: {
    color: colors.WHITE,
    fontSize: 14,
    flex: 1,
  },
  addMilestoneBox: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  milestoneInput: {
    flex: 1,
    backgroundColor: colors.MODAL_ROW_BG,
    borderRadius: METRICS.radiusSm,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: colors.WHITE,
    fontSize: 14,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
    includeFontPadding: false,
  },
  addMilestoneBtn: {
    backgroundColor: colors.CANCEL_BUTTON_BG,
    paddingHorizontal: 16,
    borderRadius: METRICS.radiusSm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addMilestoneBtnText: {
    color: colors.WHITE,
    fontWeight: '600',
    fontSize: 14,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 8,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: colors.CANCEL_BUTTON_BG,
    paddingVertical: 14,
    borderRadius: METRICS.radiusMd,
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.TEXT_MUTED,
  },
  saveBtn: {
    flex: 2,
    backgroundColor: colors.GOALS_GLOW,
    paddingVertical: 14,
    borderRadius: METRICS.radiusMd,
    alignItems: 'center',
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.WHITE,
  },
});
