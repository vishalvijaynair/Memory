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
import { EventIcon } from '../icons/EventIcon';
import { CloseIcon } from '../icons/CloseIcon';
import { ListFormattingBar } from '../common/ListFormattingBar';
import { DateTimeSelector } from '../common/DateTimePickerModal';
import {
  DiscardConfirmationModal,
  useDiscardConfirmation,
} from '../common/DiscardConfirmationModal';
import colors from '../../constants/colors';
import { METRICS } from '../../constants/styles';
import { EventItem } from '../../types';

interface CreateEventModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (event: Partial<EventItem>) => void;
  initialData?: EventItem | null;
}

export const CreateEventModal: React.FC<CreateEventModalProps> = ({
  visible,
  onClose,
  onSave,
  initialData,
}) => {
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title);
      setLocation(initialData.location || '');
      setDate(initialData.date);
      setTime(initialData.time || '');
      setNotes(initialData.notes || '');
    } else {
      setTitle('');
      setLocation('');
      setDate('');
      setTime('');
      setNotes('');
    }
  }, [initialData, visible]);

  const hasUnsavedChanges = Boolean(
    initialData
      ? title !== initialData.title ||
        location !== (initialData.location || '') ||
        date !== initialData.date ||
        time !== (initialData.time || '') ||
        notes !== (initialData.notes || '')
      : title.trim().length > 0 || location.trim().length > 0 || notes.trim().length > 0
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
    if (!title.trim() || !date.trim()) return;
    onSave({
      id: initialData?.id || Date.now().toString(),
      title: title.trim(),
      location: location.trim() || undefined,
      date: date.trim(),
      time: time.trim() || undefined,
      notes: notes.trim() || undefined,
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
                    <EventIcon size={28} day={new Date().getDate()} />
                    <Text style={styles.sheetTitle}>
                      {initialData ? 'Edit Event' : 'New Event'}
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
                  <Text style={styles.inputLabel}>Event Title</Text>
                  <TextInput
                    style={styles.titleInput}
                    placeholder="e.g., Team Sync, Dinner, Flight..."
                    placeholderTextColor={colors.TEXT_MUTED}
                    value={title}
                    onChangeText={setTitle}
                    maxLength={100}
                  />

                  {/* Separate Date & Time Picker */}
                  <DateTimeSelector
                    date={date}
                    time={time}
                    onChangeDate={setDate}
                    onChangeTime={setTime}
                    accentColor={colors.EVENTS_GLOW}
                    dateLabel="Event Date *"
                    timeLabel="Event Time"
                  />

                  {/* Location Input */}
                  <Text style={styles.inputLabel}>Location / Link (Optional)</Text>
                  <TextInput
                    style={styles.titleInput}
                    placeholder="e.g., Downtown Bistro or Zoom link..."
                    placeholderTextColor={colors.TEXT_MUTED}
                    value={location}
                    onChangeText={setLocation}
                  />

                  {/* Notes & Agenda with List Formatting */}
                  <Text style={styles.inputLabel}>Agenda & Notes (Optional)</Text>
                  <ListFormattingBar
                    text={notes}
                    onChangeText={setNotes}
                    accentColor={colors.EVENTS_GLOW}
                  />
                  <TextInput
                    style={styles.descInput}
                    placeholder="Add agenda items, reminders, or details..."
                    placeholderTextColor={colors.TEXT_MUTED}
                    value={notes}
                    onChangeText={setNotes}
                    multiline
                    textAlignVertical="top"
                  />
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
                      { opacity: !title.trim() || !date.trim() ? 0.6 : 1 },
                    ]}
                    onPress={handleSave}
                    disabled={!title.trim() || !date.trim()}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.saveBtnText}>
                      {initialData ? 'Save Changes' : 'Save Event'}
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
      title="Discard Unsaved Event?"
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
  descInput: {
    backgroundColor: colors.MODAL_ROW_BG,
    borderRadius: METRICS.radiusMd,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: colors.WHITE,
    fontSize: 15,
    minHeight: 90,
    maxHeight: 180,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
    includeFontPadding: false,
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
    backgroundColor: colors.EVENTS_GLOW,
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
