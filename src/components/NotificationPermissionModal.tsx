import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  AppState,
  Alert,
  ScrollView,
} from 'react-native';
import { AuthorizationStatus } from '@notifee/react-native';
import { BellIcon } from './icons/BellIcon';
import { TaskIcon } from './icons/TaskIcon';
import { EventIcon } from './icons/EventIcon';
import { CloseIcon } from './icons/CloseIcon';
import { NotificationService } from '../services/notifications';
import colors from '../constants/colors';

interface NotificationPermissionModalProps {
  visible: boolean;
  onClose: () => void;
  onGranted: () => void;
}

export const NotificationPermissionModal: React.FC<NotificationPermissionModalProps> = ({
  visible,
  onClose,
  onGranted,
}) => {
  const [requesting, setRequesting] = useState(false);

  // When returning from Settings to app, check if permissions got granted
  useEffect(() => {
    if (!visible) return;

    const sub = AppState.addEventListener('change', async (nextState) => {
      if (nextState === 'active') {
        const granted = await NotificationService.checkPermissions();
        if (granted) {
          onGranted();
          onClose();
        }
      }
    });

    return () => sub.remove();
  }, [visible, onClose, onGranted]);

  const handleEnablePress = async () => {
    setRequesting(true);
    try {
      const status = await NotificationService.getAuthorizationStatus();
      if (status === AuthorizationStatus.DENIED) {
        Alert.alert(
          'Notifications are Disabled',
          'Notification permissions are currently turned off in your system settings. Please enable them to receive timely alerts for tasks and events.',
          [
            { text: 'Maybe Later', style: 'cancel', onPress: onClose },
            {
              text: 'Open Settings',
              onPress: () => {
                NotificationService.openSettings();
              },
            },
          ]
        );
        setRequesting(false);
        return;
      }

      const granted = await NotificationService.requestPermissions();
      setRequesting(false);
      if (granted) {
        onGranted();
        onClose();
      } else {
        // User denied in system prompt
        onClose();
      }
    } catch {
      setRequesting(false);
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <View style={styles.card}>
              {/* Close Button Top Right */}
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={onClose}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <CloseIcon size={16} color={colors.TEXT_MUTED} />
              </TouchableOpacity>

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
              >
                {/* Glowing Bell Hero */}
                <View style={styles.heroOuterCircle}>
                  <View style={styles.heroInnerCircle}>
                    <BellIcon size={26} color={colors.TASKS_GLOW} />
                    <View style={styles.bellBadgeDot} />
                  </View>
                </View>

                {/* Header Title & Subtitle */}
                <Text style={styles.title}>Never Miss What Matters</Text>
                <Text style={styles.subtitle}>
                  Get timely reminders and alarms so you stay ahead of your schedule, even when the app is closed.
                </Text>

                {/* Benefits List */}
                <View style={styles.benefitsContainer}>
                  {/* Benefit 1: Tasks */}
                  <View style={styles.benefitRow}>
                    <View style={[styles.benefitIconBox, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
                      <TaskIcon size={16} />
                    </View>
                    <View style={styles.benefitTextBox}>
                      <Text style={styles.benefitTitle}>Task Reminders</Text>
                      <Text style={styles.benefitDesc}>Get notified the moment your tasks are due</Text>
                    </View>
                  </View>

                  {/* Benefit 2: Events */}
                  <View style={styles.benefitRow}>
                    <View style={[styles.benefitIconBox, { backgroundColor: 'rgba(139, 92, 246, 0.15)' }]}>
                      <EventIcon size={16} day={new Date().getDate()} />
                    </View>
                    <View style={styles.benefitTextBox}>
                      <Text style={styles.benefitTitle}>Scheduled Events</Text>
                      <Text style={styles.benefitDesc}>Timely heads-up for meetings & appointments</Text>
                    </View>
                  </View>

                  {/* Benefit 3: Alarms */}
                  <View style={styles.benefitRow}>
                    <View style={[styles.benefitIconBox, { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]}>
                      <BellIcon size={16} color={colors.NOTES_GLOW} />
                    </View>
                    <View style={styles.benefitTextBox}>
                      <Text style={styles.benefitTitle}>Sound & Vibration Alarms</Text>
                      <Text style={styles.benefitDesc}>Reliable alerts that wake you into action</Text>
                    </View>
                  </View>
                </View>

                {/* Action Buttons */}
                <View style={styles.buttonContainer}>
                  <TouchableOpacity
                    style={[styles.enableBtn, requesting && styles.btnDisabled]}
                    onPress={handleEnablePress}
                    disabled={requesting}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.enableBtnText}>
                      {requesting ? 'Checking...' : 'Enable Notifications'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.laterBtn}
                    onPress={onClose}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.laterBtnText}>Maybe Later</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    maxHeight: '85%',
    backgroundColor: '#16171E',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.6,
    shadowRadius: 24,
    elevation: 12,
    position: 'relative',
    overflow: 'hidden',
  },
  scrollContent: {
    paddingTop: 28,
    paddingBottom: 22,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    padding: 6,
    zIndex: 10,
  },
  heroOuterCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  heroInnerCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#1E202B',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.35)',
    position: 'relative',
  },
  bellBadgeDot: {
    position: 'absolute',
    top: 10,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.NOTIFICATION_RED,
    borderWidth: 1.5,
    borderColor: '#1E202B',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.WHITE,
    textAlign: 'center',
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: colors.TEXT_MUTED,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 8,
    marginBottom: 20,
  },
  benefitsContainer: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 20,
    gap: 10,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  benefitIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  benefitTextBox: {
    flex: 1,
  },
  benefitTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.WHITE,
  },
  benefitDesc: {
    fontSize: 11.5,
    color: colors.TEXT_MUTED,
    marginTop: 1,
  },
  buttonContainer: {
    width: '100%',
    alignItems: 'center',
    gap: 8,
  },
  enableBtn: {
    width: '100%',
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.TASKS_GLOW,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.TASKS_GLOW,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 6,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  enableBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.WHITE,
    letterSpacing: -0.2,
  },
  laterBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  laterBtnText: {
    fontSize: 13.5,
    fontWeight: '500',
    color: colors.TEXT_MUTED,
  },
});
