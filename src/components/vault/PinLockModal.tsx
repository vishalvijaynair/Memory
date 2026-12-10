import React, { useState, useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Vibration,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StorageService } from '../../services/storage';
import { useSpaces } from '../../context/SpacesContext';
import colors from '../../constants/colors';
import emojis from '../../constants/emojis';

interface PinLockModalProps {
  visible: boolean;
  mode?: 'unlock' | 'setup' | 'change';
  title?: string;
  subtitle?: string;
  onClose: () => void;
  onSuccess: () => void;
}

export const PinLockModal: React.FC<PinLockModalProps> = ({
  visible,
  mode = 'unlock',
  title,
  subtitle,
  onClose,
  onSuccess,
}) => {
  const insets = useSafeAreaInsets();
  const { setPin, refreshVaultSettings } = useSpaces();

  const [pin, setPinState] = useState<string>('');
  const [setupStep, setSetupStep] = useState<1 | 2>(1);
  const [tempFirstPin, setTempFirstPin] = useState<string>('');
  const [changeStep, setChangeStep] = useState<1 | 2 | 3>(1);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const shakeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setPinState('');
      setSetupStep(1);
      setChangeStep(1);
      setTempFirstPin('');
      setErrorMessage('');
    }
  }, [visible, mode]);

  const triggerShake = (msg: string) => {
    setErrorMessage(msg);
    Vibration.vibrate(200);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start(() => {
      setPinState('');
    });
  };

  const handleDigitPress = (digit: string) => {
    if (pin.length >= 4) return;
    const nextPin = pin + digit;
    setPinState(nextPin);
    setErrorMessage('');

    if (nextPin.length === 4) {
      setTimeout(() => processCompletedPin(nextPin), 150);
    }
  };

  const handleDeletePress = () => {
    if (pin.length > 0) {
      setPinState((prev) => prev.slice(0, -1));
      setErrorMessage('');
    }
  };

  const processCompletedPin = async (enteredPin: string) => {
    if (mode === 'unlock') {
      const ok = await StorageService.verifyPin(enteredPin);
      if (ok) {
        onSuccess();
      } else {
        triggerShake('Incorrect passcode. Try again.');
      }
    } else if (mode === 'setup') {
      if (setupStep === 1) {
        setTempFirstPin(enteredPin);
        setPinState('');
        setSetupStep(2);
      } else {
        if (enteredPin === tempFirstPin) {
          await setPin(enteredPin);
          onSuccess();
          Alert.alert(`Passcode Set ${emojis.LOCK}`, 'Your Local Note vault is now PIN protected.');
        } else {
          triggerShake('Passcodes do not match. Try again.');
          setSetupStep(1);
          setTempFirstPin('');
        }
      }
    } else if (mode === 'change') {
      if (changeStep === 1) {
        const ok = await StorageService.verifyPin(enteredPin);
        if (ok) {
          setChangeStep(2);
          setPinState('');
        } else {
          triggerShake('Incorrect current passcode.');
        }
      } else if (changeStep === 2) {
        setTempFirstPin(enteredPin);
        setPinState('');
        setChangeStep(3);
      } else {
        if (enteredPin === tempFirstPin) {
          await setPin(enteredPin);
          onSuccess();
          Alert.alert(`Passcode Changed ${emojis.LOCK}`, 'Your Local Note vault PIN has been updated.');
        } else {
          triggerShake('New passcodes do not match. Try again.');
          setChangeStep(2);
          setTempFirstPin('');
        }
      }
    }
  };

  const handleForgotPin = () => {
    Alert.alert(
      'Reset Passcode?',
      'Resetting your passcode will remove the lock on your local vault. Your existing notes, tasks, events, and goals will be preserved.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset Passcode',
          style: 'destructive',
          onPress: async () => {
            await StorageService.removePin();
            await refreshVaultSettings();
            onSuccess();
          },
        },
      ]
    );
  };

  const getHeaderTitle = () => {
    if (mode === 'setup') {
      return setupStep === 1 ? 'Create Passcode' : 'Confirm New Passcode';
    }
    if (mode === 'change') {
      if (changeStep === 1) return 'Enter Current PIN';
      if (changeStep === 2) return 'Enter New PIN';
      return 'Confirm New PIN';
    }
    return title || 'Local Note Vault';
  };

  const getHeaderSubtitle = () => {
    if (errorMessage) return errorMessage;
    if (mode === 'setup') {
      return setupStep === 1
        ? 'Step 1 of 2 • Choose a 4-digit PIN'
        : 'Step 2 of 2 • Re-enter your PIN to confirm';
    }
    if (mode === 'change') {
      if (changeStep === 1) return 'Step 1 of 3 • Verify your current 4-digit PIN';
      if (changeStep === 2) return 'Step 2 of 3 • Enter your new 4-digit PIN';
      return 'Step 3 of 3 • Re-enter your new PIN to confirm';
    }
    return subtitle || 'Enter your 4-digit passcode to unlock';
  };

  return (
    <Modal visible={visible} animationType="fade" transparent={false} onRequestClose={onClose}>
      <View
        style={[
          styles.container,
          { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
        ]}
      >
        {/* Top Bar with Cancel */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={onClose}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
        </View>

        {/* Lock Hero & Title */}
        <View style={styles.headerArea}>
          <View style={styles.lockBadge}>
            <Text style={styles.lockEmoji}>{emojis.LOCK}</Text>
          </View>
          <Text style={styles.title}>{getHeaderTitle()}</Text>
          <Text
            style={[
              styles.subtitle,
              errorMessage ? styles.errorSubtitle : undefined,
            ]}
          >
            {getHeaderSubtitle()}
          </Text>
        </View>

        {/* 4 Dot Indicators */}
        <Animated.View
          style={[styles.dotsContainer, { transform: [{ translateX: shakeAnim }] }]}
        >
          {[0, 1, 2, 3].map((index) => {
            const isFilled = pin.length > index;
            return (
              <View
                key={index}
                style={[
                  styles.dot,
                  isFilled && styles.dotFilled,
                  errorMessage ? styles.dotError : undefined,
                ]}
              />
            );
          })}
        </Animated.View>

        {/* Keypad */}
        <View style={styles.keypad}>
          <View style={styles.keypadRow}>
            {['1', '2', '3'].map((digit) => (
              <TouchableOpacity
                key={digit}
                style={styles.key}
                activeOpacity={0.6}
                onPress={() => handleDigitPress(digit)}
              >
                <Text style={styles.keyText}>{digit}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.keypadRow}>
            {['4', '5', '6'].map((digit) => (
              <TouchableOpacity
                key={digit}
                style={styles.key}
                activeOpacity={0.6}
                onPress={() => handleDigitPress(digit)}
              >
                <Text style={styles.keyText}>{digit}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.keypadRow}>
            {['7', '8', '9'].map((digit) => (
              <TouchableOpacity
                key={digit}
                style={styles.key}
                activeOpacity={0.6}
                onPress={() => handleDigitPress(digit)}
              >
                <Text style={styles.keyText}>{digit}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.keypadRow}>
            {/* Left Action: Forgot PIN */}
            {mode === 'unlock' ? (
              <TouchableOpacity
                style={styles.keyAction}
                activeOpacity={0.6}
                onPress={handleForgotPin}
              >
                <Text style={styles.forgotText}>Forgot?</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.keyAction} />
            )}

            {/* Zero */}
            <TouchableOpacity
              style={styles.key}
              activeOpacity={0.6}
              onPress={() => handleDigitPress('0')}
            >
              <Text style={styles.keyText}>0</Text>
            </TouchableOpacity>

            {/* Backspace */}
            <TouchableOpacity
              style={styles.keyAction}
              activeOpacity={0.6}
              onPress={handleDeletePress}
            >
              <Text style={styles.deleteText}>{emojis.BACKSPACE}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.BACKGROUND_DARK,
    paddingHorizontal: 32,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    height: 40,
  },
  cancelBtn: {
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  cancelBtnText: {
    color: colors.TEXT_MUTED,
    fontSize: 15,
    fontWeight: '600',
  },
  headerArea: {
    alignItems: 'center',
    marginTop: 8,
  },
  lockBadge: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(74, 222, 128, 0.12)',
    borderWidth: 1.5,
    borderColor: 'rgba(74, 222, 128, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  lockEmoji: {
    fontSize: 30,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.WHITE,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: colors.TEXT_MUTED,
    textAlign: 'center',
    paddingHorizontal: 20,
    minHeight: 20,
  },
  errorSubtitle: {
    color: colors.VAULT_DANGER_RED,
    fontWeight: '600',
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginVertical: 20,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    backgroundColor: 'transparent',
  },
  dotFilled: {
    borderColor: colors.SPACE_PERSONAL_GREEN,
    backgroundColor: colors.SPACE_PERSONAL_GREEN,
    shadowColor: colors.SPACE_PERSONAL_GREEN,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 4,
  },
  dotError: {
    borderColor: colors.VAULT_DANGER_RED,
    backgroundColor: 'rgba(239, 68, 68, 0.4)',
  },
  keypad: {
    paddingHorizontal: 12,
    marginBottom: 16,
    gap: 16,
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  key: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderWidth: 1,
    borderColor: colors.BORDER_SUBTLE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: {
    fontSize: 26,
    fontWeight: '600',
    color: colors.WHITE,
  },
  keyAction: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteText: {
    fontSize: 24,
    color: colors.TEXT_MUTED,
    fontWeight: '600',
  },
  forgotText: {
    fontSize: 13,
    color: colors.TEXT_MUTED,
    fontWeight: '600',
  },
});

