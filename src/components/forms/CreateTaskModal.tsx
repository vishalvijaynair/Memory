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
import { TaskIcon } from '../icons/TaskIcon';
import { CloseIcon } from '../icons/CloseIcon';
import colors from '../../constants/colors';
import { commonStyles, METRICS } from '../../constants/styles';
import { TaskItem } from '../../types';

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
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [hasReminder, setHasReminder] = useState(true);

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title);
      setDescription(initialData.description || '');
      setDueDate(initialData.dueDate || '');
      setHasReminder(initialData.hasReminder ?? true);
    } else {
      setTitle('');
      setDescription('');
      setDueDate('');
      setHasReminder(true);
    }
  }, [initialData, visible]);

  const handleSave = () => {
    if (!title.trim()) return;
    onSave({
      id: initialData?.id || Date.now().toString(),
      title: title.trim(),
      description: description.trim() || undefined,
      dueDate: dueDate.trim() || undefined,
      hasReminder,
      completed: initialData?.completed || false,
      createdAt: initialData?.createdAt || Date.now(),
    });
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={styles.backdrop}>
            <TouchableWithoutFeedback>
              <View style={styles.sheetContainer}>
                {/* Header */}
                <View style={styles.headerRow}>
                  <View style={styles.titleWithIcon}>
                    <TaskIcon size={28} />
                    <Text style={styles.sheetTitle}>
                      {initialData ? 'Edit Task' : 'New Task'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.closeBtn}
                    onPress={onClose}
                    activeOpacity={0.7}
                  >
                    <CloseIcon size={18} color={colors.TEXT_MUTED} />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.formScroll} showsVerticalScrollIndicator={false}>
                  {/* Title Input */}
                  <Text style={styles.inputLabel}>What do you need to do?</Text>
                  <TextInput
                    style={styles.titleInput}
                    placeholder="e.g., Buy groceries, call doctor..."
                    placeholderTextColor={colors.TEXT_MUTED}
                    value={title}
                    onChangeText={setTitle}
                    maxLength={100}
                  />

                  {/* Due Date Input */}
                  <Text style={styles.inputLabel}>When (Due Time)</Text>
                  <TextInput
                    style={styles.titleInput}
                    placeholder="e.g., Today at 6:00 PM, Tomorrow..."
                    placeholderTextColor={colors.TEXT_MUTED}
                    value={dueDate}
                    onChangeText={setDueDate}
                  />

                  {/* Description Input */}
                  <Text style={styles.inputLabel}>Additional Notes (Optional)</Text>
                  <TextInput
                    style={styles.descInput}
                    placeholder="Add any extra details..."
                    placeholderTextColor={colors.TEXT_MUTED}
                    value={description}
                    onChangeText={setDescription}
                    multiline
                    textAlignVertical="top"
                  />

                  {/* Reminder Toggle */}
                  <View style={styles.switchRow}>
                    <View>
                      <Text style={styles.switchLabel}>Set Reminder</Text>
                      <Text style={styles.switchSub}>Notify me when due</Text>
                    </View>
                    <Switch
                      value={hasReminder}
                      onValueChange={setHasReminder}
                      trackColor={{ false: colors.CANCEL_BUTTON_BG, true: colors.TASKS_GLOW }}
                      thumbColor={colors.WHITE}
                    />
                  </View>
                </ScrollView>

                {/* Actions */}
                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={onClose}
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
    paddingBottom: 36,
    maxHeight: '85%',
    borderWidth: 1,
    borderColor: colors.BORDER_MODAL,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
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
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.TEXT_MUTED,
    marginBottom: 8,
    marginTop: 12,
  },
  titleInput: {
    backgroundColor: colors.MODAL_ROW_BG,
    borderRadius: METRICS.radiusMd,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: colors.WHITE,
    fontSize: 16,
    fontWeight: '600',
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
  },
  descInput: {
    backgroundColor: colors.MODAL_ROW_BG,
    borderRadius: METRICS.radiusMd,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: colors.WHITE,
    fontSize: 15,
    minHeight: 80,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.MODAL_ROW_BG,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: METRICS.radiusMd,
    marginTop: 16,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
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
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: colors.CANCEL_BUTTON_BG,
    paddingVertical: 15,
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
    paddingVertical: 15,
    borderRadius: METRICS.radiusMd,
    alignItems: 'center',
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.WHITE,
  },
});
