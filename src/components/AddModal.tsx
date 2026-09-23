import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import { NoteIcon } from './icons/NoteIcon';
import { TaskIcon } from './icons/TaskIcon';
import { EventIcon } from './icons/EventIcon';
import { GoalIcon } from './icons/GoalIcon';
import colors from '../constants/colors';
import { typography, commonStyles, METRICS } from '../constants/styles';

interface AddModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectType: (type: 'note' | 'task' | 'event' | 'goal') => void;
}

export const AddModal: React.FC<AddModalProps> = ({
  visible,
  onClose,
  onSelectType,
}) => {
  const options = [
    {
      type: 'note' as const,
      label: 'Note',
      desc: 'Capture an idea or thought',
      icon: <NoteIcon size={44} />,
      accent: colors.NOTES_GLOW,
    },
    {
      type: 'task' as const,
      label: 'Task',
      desc: 'To-do item with reminder',
      icon: <TaskIcon size={44} />,
      accent: colors.TASKS_GLOW,
    },
    {
      type: 'event' as const,
      label: 'Event',
      desc: 'Date & time scheduled item',
      icon: <EventIcon size={44} day={new Date().getDate()} />,
      accent: colors.EVENTS_GLOW,
    },
    {
      type: 'goal' as const,
      label: 'Goal',
      desc: 'Long term achievement',
      icon: <GoalIcon size={44} />,
      accent: colors.GOALS_GLOW,
    },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback>
            <View style={styles.sheetContainer}>
              <View style={styles.indicator} />
              
              <Text style={typography.modalTitle}>Remember Something</Text>
              <Text style={typography.modalSubtitle}>Choose what you want to create</Text>

              <View style={styles.optionsList}>
                {options.map((item) => (
                  <TouchableOpacity
                    key={item.type}
                    style={styles.optionRow}
                    activeOpacity={0.7}
                    onPress={() => {
                      onSelectType(item.type);
                      onClose();
                    }}
                  >
                    <View style={styles.iconBox}>{item.icon}</View>
                    <View style={commonStyles.flex1}>
                      <Text style={typography.optionTitle}>{item.label}</Text>
                      <Text style={typography.optionDesc}>{item.desc}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                style={styles.cancelButton}
                onPress={onClose}
                activeOpacity={0.8}
              >
                <Text style={typography.buttonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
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
    paddingTop: 14,
    paddingBottom: 36,
    borderWidth: 1,
    borderColor: colors.BORDER_MODAL,
  },
  indicator: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.INDICATOR_GREY,
    alignSelf: 'center',
    marginBottom: 16,
  },
  optionsList: {
    gap: 12,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.MODAL_ROW_BG,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: METRICS.radiusMd,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
  },
  iconBox: {
    width: 52,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  cancelButton: {
    marginTop: 18,
    backgroundColor: colors.CANCEL_BUTTON_BG,
    paddingVertical: 14,
    borderRadius: 18,
    alignItems: 'center',
  },
});
