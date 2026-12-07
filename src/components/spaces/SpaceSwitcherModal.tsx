import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Share,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSpaces } from '../../context/SpacesContext';
import { CreateCircleModal } from './CreateCircleModal';
import { CloseIcon } from '../icons/CloseIcon';
import colors from '../../constants/colors';

interface SpaceSwitcherModalProps {
  visible: boolean;
  onClose: () => void;
}

export const SpaceSwitcherModal: React.FC<SpaceSwitcherModalProps> = ({ visible, onClose }) => {
  const insets = useSafeAreaInsets();
  const {
    spaces,
    activeSpaceId,
    activeSpace,
    firebaseStatus,
    isVaultUnlocked,
    vaultSettings,
    switchSpace,
    lockVault,
    openPinSetup,
    openPinChange,
    deleteCircle,
    retryFirebaseAuth,
  } = useSpaces();

  const [createCircleVisible, setCreateCircleVisible] = useState(false);

  const personalSpace = spaces.find((s) => s.id === 'personal');
  const sharedCircles = spaces.filter((s) => s.type === 'shared');

  const handleSelectSpace = async (spaceId: string) => {
    onClose();
    await switchSpace(spaceId);
  };

  const handleLockNow = () => {
    lockVault();
    onClose();
    Alert.alert('Vault Locked', 'Your personal space has been locked.');
  };

  const handleShareInviteCode = (circleName: string, code: string) => {
    Share.share({
      message: `Join my encrypted "${circleName}" circle on Memory!\nInvite Code: ${code}\n(Ask me for the Circle Password separately to unlock.)`,
    });
  };

  const handleDeleteCircleConfirm = (id: string, name: string) => {
    Alert.alert(
      'Leave Circle?',
      `Are you sure you want to leave or delete "${name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: async () => {
            await deleteCircle(id);
          },
        },
      ]
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View
          style={[
            styles.container,
            { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.headerTitle}>Switch Memory Space</Text>
              <Text style={styles.headerSubtitle}>
                Active: {activeSpace.icon} {activeSpace.name}
              </Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <CloseIcon size={18} color={colors.TEXT_MUTED} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
            {/* PERSONAL SPACE SECTION */}
            <Text style={styles.sectionHeading}>PERSONAL SPACE</Text>
            {personalSpace && (
              <TouchableOpacity
                style={[
                  styles.spaceCard,
                  activeSpaceId === 'personal' && styles.spaceCardActive,
                ]}
                activeOpacity={0.7}
                onPress={() => handleSelectSpace('personal')}
              >
                <View style={styles.spaceCardLeft}>
                  <View
                    style={[
                      styles.spaceIconCircle,
                      {
                        backgroundColor: (personalSpace.color || '#4ADE80') + '20',
                        borderColor: personalSpace.color || '#4ADE80',
                      },
                    ]}
                  >
                    <Text style={styles.spaceEmoji}>{personalSpace.icon}</Text>
                  </View>
                  <View style={styles.spaceInfo}>
                    <View style={styles.titleRow}>
                      <Text style={styles.spaceName}>{personalSpace.name}</Text>
                      {activeSpaceId === 'personal' && (
                        <View style={styles.activePill}>
                          <Text style={styles.activePillText}>ACTIVE</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.spaceDesc}>
                      {vaultSettings.isPinSet
                        ? isVaultUnlocked
                          ? '🔓 Unlocked for this session'
                          : '🔒 PIN Protected'
                        : '🔒 Private local vault'}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            )}

            {/* Vault Security Actions Card */}
            <View style={styles.vaultSecurityCard}>
              <View style={styles.vaultSecurityLeft}>
                <Text style={styles.vaultSecurityTitle}>
                  {vaultSettings.isPinSet ? 'Vault Protection Active' : 'Protect with Passcode'}
                </Text>
                <Text style={styles.vaultSecurityDesc}>
                  {vaultSettings.isPinSet
                    ? isVaultUnlocked
                      ? 'Passcode configured. Vault locks on exit.'
                      : 'Vault is currently locked.'
                    : 'Set a 4-digit PIN to secure your personal memories.'}
                </Text>
              </View>

              <View style={styles.vaultSecurityBtns}>
                {vaultSettings.isPinSet ? (
                  <>
                    {isVaultUnlocked && (
                      <TouchableOpacity
                        style={[styles.smallActionBtn, styles.lockBtn]}
                        onPress={handleLockNow}
                      >
                        <Text style={styles.lockBtnText}>Lock Now</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={styles.smallActionBtn}
                      onPress={() => {
                        onClose();
                        openPinChange();
                      }}
                    >
                      <Text style={styles.smallActionBtnText}>Change PIN</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <TouchableOpacity
                    style={[styles.smallActionBtn, styles.setupPinBtn]}
                    onPress={() => {
                      onClose();
                      openPinSetup();
                    }}
                  >
                    <Text style={styles.setupPinBtnText}>Set PIN</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* SHARED CIRCLES SECTION */}
            <View style={styles.sharedSectionHeader}>
              <Text style={styles.sectionHeading}>SHARED CIRCLES (E2EE)</Text>
              <TouchableOpacity
                style={styles.addCircleHeaderBtn}
                onPress={() => setCreateCircleVisible(true)}
              >
                <Text style={styles.addCircleHeaderBtnText}>+ New Circle</Text>
              </TouchableOpacity>
            </View>

            {/* Live Cloud Sync Diagnostic Pill */}
            <TouchableOpacity
              style={[
                styles.cloudStatusPill,
                firebaseStatus.error || !firebaseStatus.uid
                  ? styles.cloudStatusError
                  : styles.cloudStatusOk,
              ]}
              activeOpacity={0.75}
              onPress={retryFirebaseAuth}
            >
              <Text style={styles.cloudStatusText}>
                {!firebaseStatus.configured
                  ? '⚪ Local Mode (Add Firebase keys to .env)'
                  : firebaseStatus.error
                  ? `🔴 Sync Error: ${firebaseStatus.error} (Tap to retry)`
                  : firebaseStatus.uid
                  ? `🟢 Cloud E2EE Connected • ID: ${firebaseStatus.uid.slice(0, 8)}...`
                  : '🟡 Connecting to Firebase...'}
              </Text>
            </TouchableOpacity>

            {sharedCircles.length === 0 ? (
              <View style={styles.emptyCirclesCard}>
                <Text style={styles.emptyCirclesEmoji}>👨‍👩‍👧</Text>
                <Text style={styles.emptyCirclesTitle}>No shared circles yet</Text>
                <Text style={styles.emptyCirclesDesc}>
                  Create a circle for family, partner, or friends to share goals and notes together.
                </Text>
                <TouchableOpacity
                  style={styles.createFirstBtn}
                  onPress={() => setCreateCircleVisible(true)}
                >
                  <Text style={styles.createFirstBtnText}>Create or Join Circle</Text>
                </TouchableOpacity>
              </View>
            ) : (
              sharedCircles.map((circle) => {
                const isActive = activeSpaceId === circle.id;
                return (
                  <TouchableOpacity
                    key={circle.id}
                    style={[styles.spaceCard, isActive && styles.spaceCardActive]}
                    activeOpacity={0.7}
                    onPress={() => handleSelectSpace(circle.id)}
                  >
                    <View style={styles.spaceCardLeft}>
                      <View
                        style={[
                          styles.spaceIconCircle,
                          {
                            backgroundColor: circle.color + '20',
                            borderColor: circle.color,
                          },
                        ]}
                      >
                        <Text style={styles.spaceEmoji}>{circle.icon}</Text>
                      </View>
                      <View style={styles.spaceInfo}>
                        <View style={styles.titleRow}>
                          <Text style={styles.spaceName}>{circle.name}</Text>
                          {isActive && (
                            <View style={styles.activePill}>
                              <Text style={styles.activePillText}>ACTIVE</Text>
                            </View>
                          )}
                        </View>
                        <Text style={styles.spaceDesc}>
                          {circle.description || `${circle.members?.length || 2} members`}
                        </Text>
                        {circle.inviteCode && (
                          <View style={styles.inviteCodeRow}>
                            <Text style={styles.inviteCodeLabel}>Code: </Text>
                            <Text style={styles.inviteCodeValue}>{circle.inviteCode}</Text>
                          </View>
                        )}
                      </View>
                    </View>

                    <View style={styles.circleActions}>
                      {circle.inviteCode && (
                        <TouchableOpacity
                          style={styles.circleActionIcon}
                          onPress={() => handleShareInviteCode(circle.name, circle.inviteCode!)}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                          <Text style={styles.shareEmoji}>🔗</Text>
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity
                        style={styles.circleActionIcon}
                        onPress={() => handleDeleteCircleConfirm(circle.id, circle.name)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Text style={styles.deleteEmoji}>✕</Text>
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}

            {/* Bottom Add Circle Button */}
            {sharedCircles.length > 0 && (
              <TouchableOpacity
                style={styles.bottomAddBtn}
                onPress={() => setCreateCircleVisible(true)}
              >
                <Text style={styles.bottomAddBtnText}>+ Create or Join Another Circle</Text>
              </TouchableOpacity>
            )}
          </ScrollView>

          {/* Create / Join Modal */}
          <CreateCircleModal
            visible={createCircleVisible}
            onClose={() => setCreateCircleVisible(false)}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
  },
  container: {
    maxHeight: '88%',
    backgroundColor: colors.BACKGROUND_DARK,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: colors.BORDER_MODAL,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.BORDER_ROW,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.WHITE,
  },
  headerSubtitle: {
    fontSize: 13,
    color: colors.TEXT_MUTED,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },
  sectionHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.TEXT_MUTED,
    letterSpacing: 1,
    marginBottom: 10,
    marginTop: 6,
  },
  sharedSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 10,
  },
  addCircleHeaderBtn: {
    paddingVertical: 2,
    paddingHorizontal: 8,
  },
  addCircleHeaderBtnText: {
    color: '#60A5FA',
    fontSize: 13,
    fontWeight: '600',
  },
  cloudStatusPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 10,
  },
  cloudStatusOk: {
    backgroundColor: 'rgba(74, 222, 128, 0.08)',
    borderColor: 'rgba(74, 222, 128, 0.3)',
  },
  cloudStatusError: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: 'rgba(239, 68, 68, 0.35)',
  },
  cloudStatusText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.WHITE,
  },
  spaceCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderWidth: 1.5,
    borderColor: colors.BORDER_SUBTLE,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
  },
  spaceCardActive: {
    borderColor: '#4ADE80',
    backgroundColor: 'rgba(74, 222, 128, 0.08)',
  },
  spaceCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  spaceIconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  spaceEmoji: {
    fontSize: 22,
  },
  spaceInfo: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  spaceName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.WHITE,
  },
  activePill: {
    backgroundColor: 'rgba(74, 222, 128, 0.2)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#4ADE80',
  },
  activePillText: {
    color: '#4ADE80',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  spaceDesc: {
    fontSize: 13,
    color: colors.TEXT_MUTED,
    marginTop: 3,
  },
  inviteCodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  inviteCodeLabel: {
    fontSize: 12,
    color: colors.TEXT_MUTED,
  },
  inviteCodeValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#60A5FA',
    letterSpacing: 0.5,
  },
  circleActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  circleActionIcon: {
    padding: 6,
  },
  shareEmoji: {
    fontSize: 16,
  },
  deleteEmoji: {
    fontSize: 14,
    color: colors.TEXT_MUTED,
    fontWeight: '700',
  },
  vaultSecurityCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: colors.BORDER_SUBTLE,
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
  },
  vaultSecurityLeft: {
    marginBottom: 10,
  },
  vaultSecurityTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.WHITE,
  },
  vaultSecurityDesc: {
    fontSize: 12,
    color: colors.TEXT_MUTED,
    marginTop: 2,
    lineHeight: 16,
  },
  vaultSecurityBtns: {
    flexDirection: 'row',
    gap: 10,
  },
  smallActionBtn: {
    backgroundColor: colors.CANCEL_BUTTON_BG,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
  },
  smallActionBtnText: {
    color: colors.WHITE,
    fontSize: 12,
    fontWeight: '600',
  },
  lockBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  lockBtnText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '700',
  },
  setupPinBtn: {
    backgroundColor: 'rgba(74, 222, 128, 0.2)',
    borderWidth: 1,
    borderColor: '#4ADE80',
  },
  setupPinBtnText: {
    color: '#4ADE80',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyCirclesCard: {
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.BORDER_SUBTLE,
    marginVertical: 4,
  },
  emptyCirclesEmoji: {
    fontSize: 36,
    marginBottom: 8,
  },
  emptyCirclesTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.WHITE,
    marginBottom: 6,
  },
  emptyCirclesDesc: {
    fontSize: 13,
    color: colors.TEXT_MUTED,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  createFirstBtn: {
    backgroundColor: '#60A5FA',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  createFirstBtnText: {
    color: colors.WHITE,
    fontSize: 14,
    fontWeight: '700',
  },
  bottomAddBtn: {
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 24,
  },
  bottomAddBtnText: {
    color: '#60A5FA',
    fontSize: 14,
    fontWeight: '600',
  },
});

