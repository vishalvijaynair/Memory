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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EventIcon } from '../icons/EventIcon';
import { CloseIcon } from '../icons/CloseIcon';
import { TrashIcon } from '../icons/TrashIcon';
import { FormTitleInput, FormDescriptionInput } from './common/FormInputs';
import { DateTimeSelector } from '../common/DateTimePickerModal';
import {
  DiscardConfirmationModal,
  useDiscardConfirmation,
} from '../common/DiscardConfirmationModal';
import { useSpaces } from '../../context/SpacesContext';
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
  const insets = useSafeAreaInsets();
  const { activeSpace } = useSpaces();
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
              <View style={[styles.sheetContainer, { 
                paddingTop: Math.max(insets.top + 20, 20), 
                paddingBottom: Math.max(insets.bottom + 20, 24) 
              }]}>
                {/* Header */}
                <View style={styles.headerRow}>
                  <View style={styles.titleWithIcon}>
                    <EventIcon size={28} day={new Date().getDate()} />
                    <View>
                      <Text style={styles.sheetTitle}>
                        {initialData ? 'Edit Event' : 'New Event'}
                      </Text>
                      <View
                        style={[
                          styles.spaceTagPill,
                          {
                            backgroundColor: (activeSpace.color || colors.EVENTS_GLOW) + '18',
                            borderColor: (activeSpace.color || colors.EVENTS_GLOW) + '50',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.spaceTagText,
                            { color: activeSpace.color || colors.EVENTS_GLOW },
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
                    label="Event Title"
                    value={title}
                    onChangeText={setTitle}
                    placeholder="Team sync, dinner, flight..."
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
                  <FormTitleInput
                    label="Location / Link (Optional)"
                    value={location}
                    onChangeText={setLocation}
                    placeholder="Downtown Bistro or Zoom link..."
                  />

                  {/* Notes & Agenda with List Formatting */}
                  <FormDescriptionInput
                    label="Agenda & Notes (Optional)"
                    value={notes}
                    onChangeText={setNotes}
                    placeholder="Add agenda items, reminders, or details..."
                    accentColor={colors.EVENTS_GLOW}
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
