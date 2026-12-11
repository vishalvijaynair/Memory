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
  Switch,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TaskIcon } from '../icons/TaskIcon';
import { CloseIcon } from '../icons/CloseIcon';
import { TrashIcon } from '../icons/TrashIcon';
import { FormTitleInput } from './common/FormInputs';
import { DateTimeSelector } from '../common/DateTimePickerModal';
import {
  DiscardConfirmationModal,
  useDiscardConfirmation,
} from '../common/DiscardConfirmationModal';
import { useSpaces } from '../../context/SpacesContext';
import { NotificationService } from '../../services/notifications';
import colors from '../../constants/colors';
import { METRICS } from '../../constants/styles';
import { TaskItem, RepeatOption } from '../../types';

interface CreateTaskModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (task: Partial<TaskItem>) => void;
  initialData?: TaskItem | null;
}

export const CreateTaskModal: React.FC<CreateTaskModalProps> = ({
  visible,
  onClose,
  onSave,
  initialData,
}) => {
  const insets = useSafeAreaInsets();
  const { activeSpace } = useSpaces();
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [hasReminder, setHasReminder] = useState(true);
  const [repeat, setRepeat] = useState<RepeatOption>('None');

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title);
      setDueDate(initialData.dueDate || '');
      setDueTime(initialData.dueTime || '');
      setHasReminder(initialData.hasReminder ?? true);
      setRepeat(initialData.repeat || 'None');
    } else {
      setTitle('');
      setDueDate('');
      setDueTime('');
      setHasReminder(true);
      setRepeat('None');
    }
  }, [initialData, visible]);

  const hasUnsavedChanges = Boolean(
    initialData
      ? title !== initialData.title ||
        dueDate !== (initialData.dueDate || '') ||
        dueTime !== (initialData.dueTime || '') ||
        hasReminder !== (initialData.hasReminder ?? true) ||
        repeat !== (initialData.repeat || 'None')
      : title.trim().length > 0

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

  const handleSave = () => {
    if (!title.trim()) return;
    onSave({
      id: initialData?.id || Date.now().toString(),
      title: title.trim(),
      dueDate: dueDate.trim() || undefined,
      dueTime: dueTime.trim() || undefined,
      hasReminder,
      repeat,
      ...(initialData ? {} : { completed: false }),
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
              <View style={[styles.sheetContainer, { 
                paddingTop: Math.max(insets.top + 20, 20), 
                paddingBottom: Math.max(insets.bottom + 20, 24) 
              }]}>
                {/* Header */}
                <View style={styles.headerRow}>
                  <View style={styles.titleWithIcon}>
                    <TaskIcon size={28} />
                    <View>
                      <Text style={styles.sheetTitle}>
                        {initialData ? 'Edit Task' : 'New Task'}
                      </Text>
                      <View
                        style={[
                          styles.spaceTagPill,
                          {
                            backgroundColor: (activeSpace.color || colors.TASKS_GLOW) + '18',
                            borderColor: (activeSpace.color || colors.TASKS_GLOW) + '50',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.spaceTagText,
                            { color: activeSpace.color || colors.TASKS_GLOW },
                          ]}
                        >
                          {activeSpace.icon} {activeSpace.name}
                        </Text>
                      </View>
                    </View>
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
                  <FormTitleInput
                    label="Task Title"
                    value={title}
                    onChangeText={setTitle}
                    placeholder="Buy groceries, pay electricity bill..."
                    maxLength={100}
                  />

                  {/* Separate Date & Time Picker */}
                  <DateTimeSelector
                    date={dueDate}
                    time={dueTime}
                    onChangeDate={setDueDate}
                    onChangeTime={setDueTime}
                    accentColor={colors.TASKS_GLOW}
                    dateLabel="Due Date"
                    timeLabel="Due Time"
                  />

                  {/* Repeat Options */}
                  <Text style={styles.inputLabel}>Repeat</Text>
                  <View style={styles.repeatBtnRow}>
                    {(['None', 'Daily', 'Weekly', 'Monthly'] as RepeatOption[]).map((r) => (
                      <TouchableOpacity
                        key={r}
                        style={[
                          styles.repeatPreset,
                          repeat === r && { backgroundColor: colors.TASKS_GLOW, borderColor: colors.TASKS_GLOW },
                        ]}
                        onPress={() => setRepeat(r)}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.repeatPresetText,
                            repeat === r && { color: colors.WHITE, fontWeight: '700' },
                          ]}
                        >
                          {r}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* Reminder Toggle */}
                  <View style={styles.switchRow}>
                    <View>
                      <Text style={styles.switchLabel}>Set Reminder</Text>
                      <Text style={styles.switchSub}>Notify me when due</Text>
                    </View>
                    <Switch
                      value={hasReminder}
                      onValueChange={async (val) => {
                        setHasReminder(val);
                        if (val) {
                          await NotificationService.requestPermissions();
                        }
                      }}
                      trackColor={{ false: colors.CANCEL_BUTTON_BG, true: colors.TASKS_GLOW }}
                      thumbColor={colors.WHITE}
                    />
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
                      {initialData ? 'Save Changes' : 'Save Task'}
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
      title="Discard Unsaved Task?"
      icon={<CloseIcon size={28} color={colors.NOTIFICATION_RED} />}
      onKeepEditing={handleCancelDiscard}
      onDiscard={handleConfirmDiscard}
    />
  </>
  );
};

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
    backgroundColor: colors.BACKGROUND_DARK,
  },
  backdrop: {
    flex: 1,
    backgroundColor: colors.BACKGROUND_DARK,
  },
  sheetContainer: {
    flex: 1,
    backgroundColor: colors.BACKGROUND_DARK,
    paddingHorizontal: 24,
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
  spaceTagPill: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
    marginTop: 2,
    alignSelf: 'flex-start',
  },
  spaceTagText: {
    fontSize: 10,
    fontWeight: '700',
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
  repeatBtnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  repeatPreset: {
    flex: 1,
    paddingVertical: 10,
    backgroundColor: colors.MODAL_ROW_BG,
    borderRadius: METRICS.radiusSm,
    alignItems: 'center',
  },
  repeatPresetText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.TEXT_MUTED,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.MODAL_ROW_BG,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: METRICS.radiusMd,
    marginTop: 14,
  },
  switchLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.WHITE,
  },
  switchSub: {
    fontSize: 13,
    color: colors.TEXT_MUTED,
    marginTop: 2,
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
    backgroundColor: colors.TASKS_GLOW,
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
