import React, { useState, useEffect, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Switch,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CloseIcon } from './icons/CloseIcon';
import { BellIcon } from './icons/BellIcon';
import colors from '../constants/colors';
import emojis from '../constants/emojis';
import { METRICS } from '../constants/styles';
import { APP_CONFIG } from '../config/appConfig';
import { useSpaces } from '../context/SpacesContext';
import { StorageService } from '../services/storage';
import { AudioService, PreviewStreamType } from '../services/audio';
import { AppSettings } from '../types';

const AppLogo = require('../assets/images/app_logo.png');

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  visible,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const {
    activeSpace,
    firebaseStatus,
    isCloudUnlocked,
    vaultSettings,
    isVaultUnlocked,
    lockVault,
    openPinSetup,
    openPinChange,
    removePin,
  } = useSpaces();
  const [activeTab, setActiveTab] = useState<'about' | 'privacy' | 'packages' | 'sound'>('about');
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [playingSound, setPlayingSound] = useState<string | null>(null);

  const stopPreview = useCallback(() => {
    AudioService.stop();
    setPlayingSound((prev) => (prev !== null ? null : prev));
  }, []);

  const togglePreviewSound = useCallback(
    (soundFile: string, streamType: PreviewStreamType) => {
      if (playingSound === soundFile) {
        stopPreview();
        return;
      }
      setPlayingSound(soundFile);
      AudioService.playPreview(soundFile, streamType, () => {
        setPlayingSound((prev) => (prev === soundFile ? null : prev));
      });
    },
    [playingSound, stopPreview]
  );

  useEffect(() => {
    if (visible) {
      StorageService.getSettings().then(setSettings);
    }
    if (!visible || activeTab !== 'sound') {
      stopPreview();
    }
  }, [visible, activeTab, stopPreview]);

  useEffect(() => stopPreview, [stopPreview]);

  const renderSoundOptions = <T extends string>(
    options: readonly { label: string; value: T }[],
    selectedValue: T,
    streamType: PreviewStreamType,
    onSelect: (value: T) => void
  ) => (
    <View style={styles.radioGroup}>
      {options.map((opt) => {
        const isSelected = selectedValue === opt.value;
        const isPlaying = playingSound === opt.value;
        return (
          <View key={opt.value} style={styles.soundOptionRow}>
            <TouchableOpacity
              style={styles.soundSelectTouch}
              onPress={() => onSelect(opt.value)}
              activeOpacity={0.75}
            >
              <View style={[styles.radioCircle, isSelected && styles.radioCircleActive]}>
                {isSelected && <View style={styles.radioDot} />}
              </View>
              <Text style={styles.radioLabel}>{opt.label}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.previewSoundBtn, isPlaying && styles.previewSoundBtnActive]}
              onPress={() => togglePreviewSound(opt.value, streamType)}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={isPlaying ? `Stop ${opt.label}` : `Preview ${opt.label}`}
            >
              <Text style={[styles.previewSoundText, isPlaying && styles.previewSoundTextActive]}>
                {isPlaying ? `${emojis.STOP} Stop` : `${emojis.PLAY} Play`}
              </Text>
            </TouchableOpacity>
          </View>
        );
      })}
    </View>
  );

  const handleUpdateSetting = async (updates: Partial<AppSettings>) => {
    const nextSettings = await StorageService.updateSettings(updates);
    setSettings(nextSettings);
    
    // Reschedule all active reminders with the new settings
    const tasks = StorageService.getTasksSync();
    const events = StorageService.getEventsSync();
    if (tasks && events) {
      import('../services/notifications').then(({ NotificationService }) => {
        NotificationService.syncAll(tasks, events);
      });
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View
          style={[
            styles.modalContent,
            {
              paddingTop: insets.top + 16,
              paddingBottom: insets.bottom + 16,
            },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitleContainer}>
              <Text style={styles.headerTitle}>Settings & About</Text>
            </View>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onClose}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <CloseIcon size={18} color={colors.TEXT_MUTED} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollContainer}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* App Brand Hero Card */}
            <View style={styles.heroCard}>
              <Image
                source={AppLogo}
                style={styles.heroLogo}
                resizeMode="contain"
              />
              <View style={styles.heroTextContainer}>
                <View style={styles.appNameRow}>
                  <Text style={styles.heroTitle}>{APP_CONFIG.appName}</Text>
                  <View style={styles.versionBadge}>
                    <Text style={styles.versionBadgeText}>
                      v{APP_CONFIG.versionName} ({APP_CONFIG.versionCode})
                    </Text>
                  </View>
                </View>
                <Text style={styles.heroTagline}>{APP_CONFIG.tagline}</Text>
              </View>
            </View>

            {/* Quick Status Cards */}
            <View style={styles.statusGrid}>
              <View style={styles.statusCard}>
                <View style={[styles.statusIconBox, { backgroundColor: colors.TASKS_GLOW + '20' }]}>
                  <BellIcon size={18} color={colors.TASKS_GLOW} />
                </View>
                <View style={styles.statusTextBox}>
                  <Text style={styles.statusLabel}>Alarms & Sound</Text>
                  <Text style={styles.statusValue}>
                    {settings?.muteUntil && settings.muteUntil > Date.now() ? 'Muted' : 'Active'}
                  </Text>
                </View>
              </View>

              <View style={styles.statusCard}>
                <View style={[styles.statusIconBox, { backgroundColor: (activeSpace.color || colors.EVENTS_GLOW) + '20' }]}>
                  <Text style={styles.offlineIcon}>{activeSpace.icon}</Text>
                </View>
                <View style={styles.statusTextBox}>
                  <Text style={styles.statusLabel}>Active Space</Text>
                  <Text style={styles.statusValue} numberOfLines={1}>
                    {activeSpace.type === 'personal'
                      ? 'Local • On-Device'
                      : activeSpace.type === 'cloud_personal'
                      ? isCloudUnlocked
                        ? 'Cloud • E2EE Sync'
                        : 'Cloud • Locked'
                      : `${activeSpace.name} • E2EE`}
                  </Text>
                </View>
              </View>
            </View>

            {/* Navigation Filter Tabs */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.tabBarWrapper}
              contentContainerStyle={styles.tabBar}
            >
              <TouchableOpacity
                style={[styles.tabButton, activeTab === 'about' && styles.tabButtonActive]}
                onPress={() => setActiveTab('about')}
              >
                <Text style={[styles.tabButtonText, activeTab === 'about' && styles.tabButtonTextActive]}>
                  About
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tabButton, activeTab === 'privacy' && styles.tabButtonActive]}
                onPress={() => setActiveTab('privacy')}
              >
                <Text style={[styles.tabButtonText, activeTab === 'privacy' && styles.tabButtonTextActive]}>
                  Privacy
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tabButton, activeTab === 'packages' && styles.tabButtonActive]}
                onPress={() => setActiveTab('packages')}
              >
                <Text style={[styles.tabButtonText, activeTab === 'packages' && styles.tabButtonTextActive]}>
                  Libraries
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tabButton, activeTab === 'sound' && styles.tabButtonActive]}
                onPress={() => setActiveTab('sound')}
              >
                <Text style={[styles.tabButtonText, activeTab === 'sound' && styles.tabButtonTextActive]}>
                  Sound
                </Text>
              </TouchableOpacity>
            </ScrollView>

            {/* Tab Contents */}
            {activeTab === 'sound' && settings && (
              <View style={styles.sectionCard}>
                <View style={[styles.settingRow, { marginBottom: 16 }]}>
                  <Text style={[styles.sectionHeading, { marginBottom: 0, flex: 1, flexShrink: 1 }]}>
                    Mute Notifications
                  </Text>
                  <Switch
                    value={!!(settings.muteUntil && settings.muteUntil > Date.now())}
                    onValueChange={(val) => {
                      if (val) {
                        handleUpdateSetting({ 
                          muteUntil: Date.now() + (1 * 60 * 60 * 1000), 
                          muteDuration: 1 * 60 * 60 * 1000 
                        });
                      } else {
                        handleUpdateSetting({ muteUntil: null, muteDuration: null });
                      }
                    }}
                    trackColor={{ false: colors.BORDER_ROW, true: colors.FAB_GLOW }}
                    thumbColor={colors.WHITE}
                  />
                </View>

                {!!(settings.muteUntil && settings.muteUntil > Date.now()) && (
                  <View style={[styles.radioGroup, { marginBottom: 16 }]}>
                    {[
                      { label: 'Mute for 1 Hour', value: 1 * 60 * 60 * 1000 },
                      { label: 'Mute for 4 Hours', value: 4 * 60 * 60 * 1000 },
                      { label: 'Mute for 8 Hours', value: 8 * 60 * 60 * 1000 },
                      { label: 'Mute for 24 Hours', value: 24 * 60 * 60 * 1000 },
                    ].map((opt) => {
                      const isMutedMatch = settings.muteDuration === opt.value;
                      
                      return (
                        <TouchableOpacity
                          key={opt.label}
                          style={styles.radioOption}
                          onPress={() => handleUpdateSetting({ 
                            muteUntil: Date.now() + opt.value,
                            muteDuration: opt.value,
                          })}
                        >
                          <View style={[styles.radioCircle, isMutedMatch && styles.radioCircleActive]}>
                            {isMutedMatch && <View style={styles.radioDot} />}
                          </View>
                          <Text style={styles.radioLabel}>{opt.label}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}

                <View style={styles.divider} />

                <Text style={styles.sectionHeading}>Notification Sound</Text>
                {renderSoundOptions(
                  [
                    { label: 'Default Chime', value: 'notification_sound.wav' },
                    { label: 'Sound 2', value: 'notif2.mp3' },
                    { label: 'Sound 3', value: 'notif3.mp3' },
                  ] as const,
                  settings.notificationSound,
                  'notification',
                  (notificationSound) => handleUpdateSetting({ notificationSound })
                )}

                <View style={styles.divider} />

                <Text style={styles.sectionHeading}>Alarm Sound</Text>
                {renderSoundOptions(
                  [
                    { label: 'Default Alarm', value: 'alarm.wav' },
                    { label: 'iPhone Alarm', value: 'alarm2.mp3' },
                    { label: 'Morning Flower', value: 'alarm3.mp3' },
                  ] as const,
                  settings.alarmSound,
                  'alarm',
                  (alarmSound) => handleUpdateSetting({ alarmSound })
                )}
              </View>
            )}

            {activeTab === 'about' && (
              <>
                <View style={styles.sectionCard}>
                  <Text style={styles.sectionHeading}>{APP_CONFIG.aboutApp.title}</Text>
                  {APP_CONFIG.aboutApp.paragraphs.map((p, idx) => (
                    <Text key={idx} style={styles.paragraph}>
                      {p}
                    </Text>
                  ))}
                </View>

                <View style={styles.sectionCard}>
                  <Text style={styles.sectionHeading}>How Your 3 Spaces Work</Text>
                  <View style={styles.packagesList}>
                    {APP_CONFIG.aboutApp.spacesGuide.map((item) => (
                      <View key={item.title} style={styles.packageItem}>
                        <Text style={styles.packageName}>
                          {item.icon}  {item.title}
                        </Text>
                        <Text style={styles.packageDesc}>{item.desc}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </>
            )}

            {activeTab === 'privacy' && (
              <>
                <View style={[styles.sectionCard, { marginBottom: 4 }]}>
                  <Text style={styles.sectionHeading}>Local Note Vault (Offline)</Text>
                  <Text style={[styles.paragraph, { marginBottom: 12 }]}>
                    Lock your offline Local Note memories with a 4-digit PIN. Auto-locks whenever you leave the app.
                  </Text>
                  <View style={styles.vaultStatusRow}>
                    <Text style={styles.vaultStatusLabel}>Security:</Text>
                    <Text
                      style={[
                        styles.vaultStatusValue,
                        { color: vaultSettings.isPinSet ? colors.SPACE_PERSONAL_GREEN : colors.TEXT_MUTED },
                      ]}
                    >
                      {vaultSettings.isPinSet
                        ? isVaultUnlocked
                          ? `${emojis.UNLOCK} PIN Active (Unlocked)`
                          : `${emojis.LOCK} PIN Protected (Locked)`
                        : `${emojis.UNLOCK} No Passcode Set`}
                    </Text>
                  </View>
                  <View style={styles.vaultBtnRow}>
                    {vaultSettings.isPinSet ? (
                      <>
                        {isVaultUnlocked && (
                          <TouchableOpacity
                            style={[styles.vaultBtn, { backgroundColor: 'rgba(239, 68, 68, 0.16)' }]}
                            onPress={() => {
                              lockVault();
                              onClose();
                            }}
                          >
                            <Text style={[styles.vaultBtnText, { color: colors.VAULT_DANGER_RED }]}>Lock Now</Text>
                          </TouchableOpacity>
                        )}
                        <TouchableOpacity
                          style={[styles.vaultBtn, { backgroundColor: colors.CANCEL_BUTTON_BG }]}
                          onPress={() => {
                            onClose();
                            openPinChange();
                          }}
                        >
                          <Text style={styles.vaultBtnText}>Change PIN</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.vaultBtn, { backgroundColor: 'rgba(239, 68, 68, 0.2)' }]}
                          onPress={async () => {
                            await removePin();
                          }}
                        >
                          <Text style={[styles.vaultBtnText, { color: colors.VAULT_DANGER_RED }]}>Remove PIN</Text>
                        </TouchableOpacity>
                      </>
                    ) : (
                      <TouchableOpacity
                        style={[styles.vaultBtn, { backgroundColor: colors.SPACE_PERSONAL_GREEN }]}
                        onPress={() => {
                          onClose();
                          openPinSetup();
                        }}
                      >
                        <Text style={[styles.vaultBtnText, { color: colors.BACKGROUND_DARK }]}>
                          Set 4-Digit Passcode
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>

                <View style={[styles.sectionCard, { marginBottom: 4 }]}>
                  <Text style={styles.sectionHeading}>Cloud Sync & E2EE Keyring</Text>
                  <View style={styles.vaultStatusRow}>
                    <Text style={styles.vaultStatusLabel}>Account:</Text>
                    <Text style={[styles.vaultStatusValue, { color: colors.WHITE }]}>
                      {!firebaseStatus.configured
                        ? 'Offline Mode'
                        : firebaseStatus.isAnonymous
                        ? 'Not Signed In (Offline only)'
                        : `${firebaseStatus.displayName ? `${firebaseStatus.displayName} • ` : ''}${firebaseStatus.email || 'Signed In'}`}
                    </Text>
                  </View>
                  <View style={styles.vaultStatusRow}>
                    <Text style={styles.vaultStatusLabel}>Cloud Backup:</Text>
                    <Text
                      style={[
                        styles.vaultStatusValue,
                        { color: isCloudUnlocked ? colors.SPACE_PERSONAL_GREEN : colors.SPACE_CLOUD_BLUE },
                      ]}
                    >
                      {isCloudUnlocked ? `${emojis.ENCRYPTED} Synced with Account` : `${emojis.KEY} Sign in via Cloud Hub`}
                    </Text>
                  </View>
                  <Text style={[styles.paragraph, { marginTop: 6, marginBottom: 0 }]}>
                    {`Sign in, restore your Cloud Notes & circles, or manage Shared Circle keys from the top-right ${emojis.LOCK} / ${emojis.CLOUD} button on Home.`}
                  </Text>
                </View>

                <View style={styles.sectionCard}>
                  <Text style={styles.sectionHeading}>{APP_CONFIG.privacyPolicy.title}</Text>
                  <Text style={[styles.paragraph, { marginBottom: 16 }]}>
                    {APP_CONFIG.privacyPolicy.summary}
                  </Text>
                  {APP_CONFIG.privacyPolicy.points.map((pt, idx) => (
                    <View key={idx} style={styles.bulletRow}>
                      <View style={styles.bulletDot} />
                      <Text style={styles.bulletText}>{pt}</Text>
                    </View>
                  ))}
                </View>
              </>
            )}

            {activeTab === 'packages' && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionHeading}>Open Source Libraries</Text>
                <Text style={[styles.paragraph, { marginBottom: 14 }]}>
                  Memory is powered by high-performance native open-source libraries:
                </Text>
                <View style={styles.packagesList}>
                  {APP_CONFIG.packagesUsed.map((pkg, idx) => (
                    <View key={idx} style={styles.packageItem}>
                      <View style={styles.packageHeader}>
                        <Text style={styles.packageName}>{pkg.name}</Text>
                        <View style={styles.packageVersionTag}>
                          <Text style={styles.packageVersionText}>v{pkg.version}</Text>
                        </View>
                      </View>
                      <Text style={styles.packageDesc}>{pkg.description}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Footer */}
            <View style={styles.footer}>
              <Text style={styles.developerText}>
                Developed by <Text style={styles.developerHighlight}>{APP_CONFIG.developer}</Text>
              </Text>
              <Text style={styles.buildInfoText}>
                Version {APP_CONFIG.versionName} ({APP_CONFIG.versionCode})
              </Text>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.BACKGROUND_DARK,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '92%',
    minHeight: '75%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.BORDER_MODAL,
  },
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    flexShrink: 1,
    marginRight: 10,
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: colors.WHITE,
    flexShrink: 1,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.BELL_BG,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 14,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderRadius: METRICS.radiusMd,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
  },
  heroLogo: {
    width: 48,
    height: 48,
    flexShrink: 0,
  },
  heroTextContainer: {
    flex: 1,
    flexShrink: 1,
    gap: 4,
  },
  appNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  heroTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: colors.WHITE,
  },
  versionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: colors.FAB_GLOW + '25',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.FAB_GLOW + '50',
    flexShrink: 0,
  },
  versionBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.TASKS_GLOW,
  },
  heroTagline: {
    fontSize: 13,
    color: colors.TEXT_MUTED,
    lineHeight: 18,
  },
  statusGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statusCard: {
    flex: 1,
    minWidth: 130,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderRadius: METRICS.radiusMd,
    padding: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
  },
  statusIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  offlineIcon: {
    fontSize: 16,
  },
  statusTextBox: {
    flex: 1,
    flexShrink: 1,
  },
  statusLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.TEXT_MUTED,
  },
  statusValue: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.WHITE,
    marginTop: 2,
    flexShrink: 1,
  },
  tabBarWrapper: {
    flexGrow: 0,
    marginBottom: 2,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
    minWidth: '100%',
  },
  tabButton: {
    flex: 1,
    minWidth: 70,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  tabButtonActive: {
    backgroundColor: colors.FAB_GLOW,
  },
  tabButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.TEXT_MUTED,
    textAlign: 'center',
  },
  tabButtonTextActive: {
    color: colors.WHITE,
    fontWeight: '700',
  },
  sectionCard: {
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderRadius: METRICS.radiusMd,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
    overflow: 'hidden',
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.WHITE,
    marginBottom: 12,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  divider: {
    height: 1,
    backgroundColor: colors.BORDER_ROW,
    marginVertical: 16,
  },
  radioGroup: {
    gap: 12,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  soundOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  soundSelectTouch: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 2,
  },
  previewSoundBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors.MODAL_ROW_BG,
    borderWidth: 1,
    borderColor: colors.BORDER_SUBTLE,
  },
  previewSoundBtnActive: {
    borderColor: colors.VAULT_DANGER_RED,
    backgroundColor: colors.BLACK_TRANSPARENT_30,
  },
  previewSoundText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.SPACE_CLOUD_BLUE,
  },
  previewSoundTextActive: {
    color: colors.VAULT_DANGER_RED,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.TEXT_MUTED,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  radioCircleActive: {
    borderColor: colors.FAB_GLOW,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.FAB_GLOW,
  },
  radioLabel: {
    fontSize: 14,
    color: colors.WHITE,
    flex: 1,
    flexShrink: 1,
  },
  paragraph: {
    fontSize: 14,
    lineHeight: 22,
    color: colors.TEXT_MUTED,
    marginBottom: 12,
  },
  vaultStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  vaultStatusLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.TEXT_MUTED,
  },
  vaultStatusValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  vaultBtnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 8,
  },
  vaultBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  vaultBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.WHITE,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 10,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.TASKS_GLOW,
    marginTop: 7,
    flexShrink: 0,
  },
  bulletText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.TEXT_MUTED,
  },
  packagesList: {
    gap: 10,
  },
  packageItem: {
    backgroundColor: colors.MODAL_ROW_BG,
    padding: 12,
    borderRadius: 10,
    gap: 6,
    borderWidth: 1,
    borderColor: colors.BORDER_MODAL,
    overflow: 'hidden',
  },
  packageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: 8,
  },
  packageName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.WHITE,
    flex: 1,
    flexShrink: 1,
    minWidth: 140,
  },
  packageVersionTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: colors.BELL_BG,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
    alignSelf: 'flex-start',
    flexShrink: 0,
  },
  packageVersionText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.TASKS_GLOW,
  },
  packageDesc: {
    fontSize: 12,
    color: colors.TEXT_MUTED,
    lineHeight: 17,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 12,
    gap: 4,
  },
  developerText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.TEXT_MUTED,
    textAlign: 'center',
  },
  developerHighlight: {
    fontWeight: '700',
    color: colors.WHITE,
  },
  buildInfoText: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.TEXT_MUTED,
    textAlign: 'center',
  },
});
