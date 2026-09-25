import { View, Text, StyleSheet, TouchableOpacity, Modal, Platform } from 'react-native';
import Sound from 'react-native-sound';
import colors from '../../constants/colors';
import { METRICS } from '../../constants/styles';
import { BellIcon } from '../icons/BellIcon';
import React, { useEffect, useRef } from 'react';
import { StorageService } from '../../services/storage';

interface AlarmOverlayProps {
  visible: boolean;
  title: string;
  body: string;
  onSnooze: () => void;
  onStop: () => void;
}

export const AlarmOverlay: React.FC<AlarmOverlayProps> = ({
  visible,
  title,
  body,
  onSnooze,
  onStop,
}) => {
  const soundRef = useRef<Sound | null>(null);

  useEffect(() => {
    let isCancelled = false;

    if (visible) {
      try {
        Sound.setCategory(Platform.OS === 'android' ? 'Alarm' : 'Playback', false);

        const settings = StorageService.getSettingsSync();
        const alarmSoundFile = settings.alarmSound;

        const s = new Sound(alarmSoundFile, Sound.MAIN_BUNDLE, (error) => {
          if (isCancelled) {
            s?.release();
            return;
          }
          if (error) return;

          s.setVolume(1.0);
          s.setNumberOfLoops(-1);
          s.play();
        });

        soundRef.current = s;
      } catch {
        /* ignore audio init error */
      }
    } else {
      if (soundRef.current) {
        soundRef.current.stop(() => {
          soundRef.current?.release();
          soundRef.current = null;
        });
      }
    }

    return () => {
      isCancelled = true;
      if (soundRef.current) {
        soundRef.current.stop(() => {
          soundRef.current?.release();
          soundRef.current = null;
        });
      }
    };
  }, [visible]);

  return (
    <Modal visible={visible} animationType="fade" transparent>
      <View style={styles.container}>
        <View style={styles.content}>
          <View style={styles.iconContainer}>
            <BellIcon color={colors.FAB_GLOW} size={64} />
          </View>
          
          <Text style={styles.title} numberOfLines={2}>{title}</Text>
          <Text style={styles.body}>{body}</Text>

          <View style={styles.buttonContainer}>
            <TouchableOpacity style={[styles.button, styles.snoozeButton]} onPress={onSnooze}>
              <Text style={styles.snoozeText}>Snooze (10m)</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.button, styles.stopButton]} onPress={onStop}>
              <Text style={styles.stopText}>Stop</Text>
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
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: METRICS.paddingHorizontal,
  },
  content: {
    width: '100%',
    backgroundColor: colors.MODAL_ROW_BG,
    borderRadius: METRICS.radiusLg,
    padding: 32,
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: 24,
    padding: 24,
    backgroundColor: 'rgba(37, 99, 235, 0.15)', // colors.FAB_GLOW with opacity
    borderRadius: 64,
  },
  title: {
    fontWeight: '600',
    fontSize: 24,
    color: colors.WHITE,
    textAlign: 'center',
    marginBottom: 12,
  },
  body: {
    fontWeight: '400',
    fontSize: 16,
    color: colors.TEXT_MUTED,
    textAlign: 'center',
    marginBottom: 40,
  },
  buttonContainer: {
    width: '100%',
    gap: 16,
  },
  button: {
    width: '100%',
    height: 56,
    borderRadius: METRICS.radiusMd,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stopButton: {
    backgroundColor: colors.FAB_GLOW,
  },
  stopText: {
    fontWeight: '600',
    fontSize: 18,
    color: colors.WHITE,
  },
  snoozeButton: {
    backgroundColor: colors.CANCEL_BUTTON_BG,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
  },
  snoozeText: {
    fontWeight: '600',
    fontSize: 18,
    color: colors.WHITE,
  },
});
