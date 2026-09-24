import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import colors from '../../constants/colors';

export interface DiscardConfirmationModalProps {
  visible: boolean;
  title?: string;
  message?: string;
  keepEditingText?: string;
  discardText?: string;
  onKeepEditing: () => void;
  onDiscard: () => void;
}

export const DiscardConfirmationModal: React.FC<DiscardConfirmationModalProps> = ({
  visible,
  title = 'Discard Unsaved Changes?',
  message = 'You have unsaved changes. Are you sure you want to discard them?',
  keepEditingText = 'Keep Editing',
  discardText = 'Discard',
  onKeepEditing,
  onDiscard,
}) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onKeepEditing}
    >
      <TouchableWithoutFeedback onPress={onKeepEditing}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <View style={styles.dialogCard}>
              {/* Warning Icon Badge */}
              <View style={styles.iconContainer}>
                <Text style={styles.iconText}>⚠️</Text>
              </View>

              {/* Title & Message */}
              <Text style={styles.title}>{title}</Text>
              <Text style={styles.message}>{message}</Text>

              {/* Action Buttons */}
              <View style={styles.buttonRow}>
                <TouchableOpacity
                  style={[styles.button, styles.keepEditingButton]}
                  onPress={onKeepEditing}
                  activeOpacity={0.8}
                >
                  <Text style={styles.keepEditingButtonText}>{keepEditingText}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.button, styles.discardButton]}
                  onPress={onDiscard}
                  activeOpacity={0.8}
                >
                  <Text style={styles.discardButtonText}>{discardText}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export interface UseDiscardConfirmationOptions {
  hasUnsavedChanges: boolean;
  onClose: () => void;
}

export function useDiscardConfirmation({
  hasUnsavedChanges,
  onClose,
}: UseDiscardConfirmationOptions) {
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);

  const handleRequestClose = useCallback(() => {
    if (hasUnsavedChanges) {
      setShowDiscardConfirm(true);
    } else {
      onClose();
    }
  }, [hasUnsavedChanges, onClose]);

  const handleConfirmDiscard = useCallback(() => {
    setShowDiscardConfirm(false);
    onClose();
  }, [onClose]);

  const handleCancelDiscard = useCallback(() => {
    setShowDiscardConfirm(false);
  }, []);

  return {
    showDiscardConfirm,
    handleRequestClose,
    handleConfirmDiscard,
    handleCancelDiscard,
  };
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.BORDER_MODAL,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.6,
    shadowRadius: 24,
    elevation: 16,
  },
  iconContainer: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  iconText: {
    fontSize: 24,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.WHITE,
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: -0.2,
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.TEXT_MUTED,
    textAlign: 'center',
    marginBottom: 22,
  },
  buttonRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
  },
  button: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  keepEditingButton: {
    backgroundColor: colors.CANCEL_BUTTON_BG,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
  },
  keepEditingButtonText: {
    color: colors.WHITE,
    fontSize: 14,
    fontWeight: '600',
  },
  discardButton: {
    backgroundColor: colors.NOTIFICATION_RED,
  },
  discardButtonText: {
    color: colors.WHITE,
    fontSize: 14,
    fontWeight: '700',
  },
});
