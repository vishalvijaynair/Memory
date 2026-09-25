import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CloseIcon } from './icons/CloseIcon';
import { BellIcon } from './icons/BellIcon';
import colors from '../constants/colors';
import { METRICS } from '../constants/styles';
import { APP_CONFIG } from '../config/appConfig';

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
  const [activeTab, setActiveTab] = useState<'about' | 'privacy' | 'packages'>('about');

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
                  <Text style={styles.statusValue}>Active (Default Tone)</Text>
                </View>
              </View>

              <View style={styles.statusCard}>
                <View style={[styles.statusIconBox, { backgroundColor: colors.EVENTS_GLOW + '20' }]}>
                  <Text style={styles.offlineIcon}>🔒</Text>
                </View>
                <View style={styles.statusTextBox}>
                  <Text style={styles.statusLabel}>Data Storage</Text>
                  <Text style={styles.statusValue}>100% On-Device</Text>
                </View>
              </View>
            </View>

            {/* Navigation Filter Tabs */}
            <View style={styles.tabBar}>
              <TouchableOpacity
                style={[styles.tabButton, activeTab === 'about' && styles.tabButtonActive]}
                onPress={() => setActiveTab('about')}
              >
                <Text style={[styles.tabButtonText, activeTab === 'about' && styles.tabButtonTextActive]}>
                  About App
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
            </View>

            {/* Tab Contents */}
            {activeTab === 'about' && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionHeading}>{APP_CONFIG.aboutApp.title}</Text>
                {APP_CONFIG.aboutApp.paragraphs.map((p, idx) => (
                  <Text key={idx} style={styles.paragraph}>
                    {p}
                  </Text>
                ))}
              </View>
            )}

            {activeTab === 'privacy' && (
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
    maxHeight: '90%',
    minHeight: '75%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.BORDER_MODAL,
  },
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.WHITE,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.BELL_BG,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    gap: 16,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderRadius: METRICS.radiusMd,
    padding: 16,
    gap: 14,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
  },
  heroLogo: {
    width: 54,
    height: 54,
  },
  heroTextContainer: {
    flex: 1,
    gap: 4,
  },
  appNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroTitle: {
    fontSize: 22,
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
  },
  versionBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.TASKS_GLOW,
  },
  heroTagline: {
    fontSize: 13,
    color: colors.TEXT_MUTED,
  },
  statusGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statusCard: {
    flex: 1,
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
  },
  offlineIcon: {
    fontSize: 16,
  },
  statusTextBox: {
    flex: 1,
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
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  tabButtonActive: {
    backgroundColor: colors.FAB_GLOW,
  },
  tabButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.TEXT_MUTED,
  },
  tabButtonTextActive: {
    color: colors.WHITE,
    fontWeight: '700',
  },
  sectionCard: {
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderRadius: METRICS.radiusMd,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.WHITE,
    marginBottom: 12,
  },
  paragraph: {
    fontSize: 14,
    lineHeight: 22,
    color: colors.TEXT_MUTED,
    marginBottom: 12,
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
    gap: 4,
    borderWidth: 1,
    borderColor: colors.BORDER_MODAL,
  },
  packageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  packageName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.WHITE,
  },
  packageVersionTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: colors.BELL_BG,
  },
  packageVersionText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.TASKS_GLOW,
  },
  packageDesc: {
    fontSize: 12,
    color: colors.TEXT_MUTED,
    lineHeight: 16,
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
  },
  developerHighlight: {
    fontWeight: '700',
    color: colors.WHITE,
  },
  buildInfoText: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.TEXT_MUTED,
  },
});
