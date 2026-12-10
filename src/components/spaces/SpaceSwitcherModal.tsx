import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Share,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSpaces } from '../../context/SpacesContext';
import { CreateCircleModal } from './CreateCircleModal';
import { CloseIcon } from '../icons/CloseIcon';
import { GoogleIcon } from '../icons/GoogleIcon';
import colors from '../../constants/colors';
import emojis from '../../constants/emojis';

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
    isCloudUnlocked,
    hasCloudBackup,
    isVaultUnlocked,
    vaultSettings,
    switchSpace,
    lockVault,
    openPinSetup,
    openPinChange,
    deleteCircle,
    signInEmail,
    signUpEmail,
    signInGoogle,
    signOutAccount,
    unlockCloudVault,
    retryFirebaseAuth,
  } = useSpaces();

  const [createCircleVisible, setCreateCircleVisible] = useState(false);

  // Account auth form state
  const [showAuthForm, setShowAuthForm] = useState(false);
  const [authMode, setAuthMode] = useState<'signup' | 'signin'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Cloud Personal & Keyring Passphrase state
  const [passphrase, setPassphrase] = useState('');
  const [unlockLoading, setUnlockLoading] = useState(false);

  const personalSpace = spaces.find((s) => s.id === 'personal');
  const cloudSpace = spaces.find((s) => s.id === 'cloud_personal');
  const sharedCircles = spaces.filter((s) => s.type === 'shared');

  const handleSelectSpace = async (spaceId: string) => {
    if (spaceId === 'cloud_personal' && !isCloudUnlocked) {
      if (firebaseStatus.isAnonymous) {
        setShowAuthForm(true);
        Alert.alert(
          'Sign In Required',
          'Create an account or log in first so your Cloud Notes and Shared Circles are saved across devices.'
        );
      } else {
        Alert.alert(
          'Unlock Cloud Notes',
          'Enter your password below to unlock Cloud Notes.'
        );
      }
      return;
    }
    onClose();
    await switchSpace(spaceId);
  };

  const handleLockNow = () => {
    lockVault();
    onClose();
    Alert.alert('Vault Locked', 'Your offline Local Note space has been locked.');
  };

  const handleShareInviteCode = (circleName: string, code: string) => {
    Share.share({
      message: `Join my encrypted "${circleName}" circle on Memory!\nInvite Code: ${code}\n(Ask me for the Circle Password separately to unlock.)`,
    });
  };

  const handleDeleteCircleConfirm = (id: string, name: string) => {
    Alert.alert('Leave Circle?', `Are you sure you want to leave or delete "${name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: () => deleteCircle(id) },
    ]);
  };

  const openCircleModal = () => {
    if (firebaseStatus.isAnonymous) {
      setShowAuthForm(true);
      Alert.alert(
        'Sign In Required',
        'Sign in or create an account with your name to create or join Shared Circles.'
      );
      return;
    }
    setCreateCircleVisible(true);
  };

  const handleAuthSubmit = async () => {
    if (authMode === 'signup' && !displayName.trim()) {
      Alert.alert(
        'Your Name Required',
        'Please enter your name so circle members know who created or edited items.'
      );
      return;
    }
    if (!email.trim() || password.length < 6) {
      Alert.alert('Invalid Input', 'Enter a valid email and a password of at least 6 characters.');
      return;
    }
    setAuthLoading(true);
    try {
      if (authMode === 'signup') {
        await signUpEmail(email.trim(), password, displayName.trim() || undefined);
        Alert.alert(
          `Account Saved ${emojis.CHECK_GREEN}`,
          'Your Cloud Notes and Shared Circles are now encrypted and backed up to your account.'
        );
      } else {
        const res = await signInEmail(email.trim(), password);
        if (res.cloudUnlocked) {
          Alert.alert(
            `Welcome Back ${emojis.CHECK_GREEN}`,
            res.restoredCirclesCount > 0
              ? `Cloud Notes unlocked and ${res.restoredCirclesCount} shared circle(s) restored.`
              : 'Your Cloud Notes and account data are ready.'
          );
        } else {
          Alert.alert(
            `Signed In ${emojis.CHECK_GREEN}`,
            'Enter your previous sync password below Cloud Notes to unlock your encrypted backup.'
          );
        }
      }
      setShowAuthForm(false);
      setEmail('');
      setPassword('');
      setDisplayName('');
    } catch (err: any) {
      Alert.alert('Account Error', err?.message || 'Could not authenticate.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    try {
      const res = await signInGoogle();
      if (!res) return;
      setShowAuthForm(false);
      if (res.hasBackup) {
        Alert.alert(
          `Signed In with Google ${emojis.CHECK_GREEN}`,
          'Enter your Cloud Sync Password below Cloud Notes to unlock your encrypted backup & shared circle keys.'
        );
      } else {
        Alert.alert(
          `Signed In with Google ${emojis.CHECK_GREEN}`,
          'You can now create or join Shared Circles. Set a Cloud Sync Password below Cloud Notes to back up Cloud Notes & circle keys.'
        );
      }
    } catch (err: any) {
      Alert.alert('Google Sign-In Error', err?.message || 'Could not sign in with Google.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleUnlockOrInitCloud = async () => {
    if (passphrase.length < 6) {
      Alert.alert('Password Too Short', 'Enter at least 6 characters.');
      return;
    }
    setUnlockLoading(true);
    try {
      const res = await unlockCloudVault(passphrase);
      setPassphrase('');
      Alert.alert(
        res.initialized
          ? `Cloud Backup Enabled ${emojis.ENCRYPTED}`
          : `Cloud Notes Restored ${emojis.UNLOCK}`,
        res.initialized
          ? 'Your Cloud Notes and Shared Circle keys are now backed up.'
          : `Cloud Notes unlocked and ${res.restoredCirclesCount} shared circle(s) restored.`
      );
    } catch (err: any) {
      Alert.alert('Unlock Failed', err?.message || 'Incorrect password.');
    } finally {
      setUnlockLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <View
          style={[
            styles.container,
            { paddingTop: 18, paddingBottom: Math.max(insets.bottom, 12) },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.headerTitle}>Memory Spaces</Text>
              <Text style={styles.headerSubtitle}>
                Active: {activeSpace.icon} {activeSpace.name}
              </Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <CloseIcon size={18} color={colors.TEXT_MUTED} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* SECTION 1: PRIVATE (DEVICE ONLY) */}
            <Text style={styles.sectionHeading}>PRIVATE (DEVICE ONLY)</Text>
            {personalSpace && (
              <View
                style={[
                  styles.privateSectionCard,
                  activeSpaceId === 'personal' && styles.privateCardActive,
                ]}
              >
                <TouchableOpacity
                  style={styles.spaceCardRow}
                  activeOpacity={0.75}
                  onPress={() => handleSelectSpace('personal')}
                >
                  <View style={[styles.spaceIconCircle, styles.privateIconCircle]}>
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
                      100% offline • No server • {vaultSettings.isPinSet ? (isVaultUnlocked ? 'PIN Unlocked' : 'PIN Locked') : 'No PIN set'}
                    </Text>
                  </View>
                </TouchableOpacity>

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
                      <Text style={styles.setupPinBtnText}>Set Local PIN</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}

            {/* SECTION 2: PUBLIC (CLOUD SYNCED) */}
            <Text style={[styles.sectionHeading, { marginTop: 18 }]}>PUBLIC (CLOUD SYNCED)</Text>

            {/* Account & Recovery Card */}
            <View style={styles.accountCard}>
              <View style={styles.accountHeaderRow}>
                <View style={styles.accountTextCol}>
                  <Text style={styles.accountTitle}>
                    {!firebaseStatus.configured
                      ? `${emojis.STATUS_OFFLINE} Cloud Not Configured`
                      : firebaseStatus.error
                      ? `${emojis.STATUS_ERROR} Sync Connection Error`
                      : firebaseStatus.isAnonymous
                      ? `${emojis.CLOUD} Cloud Backup & Login`
                      : `${emojis.CHECK_GREEN} ${firebaseStatus.displayName ? `${firebaseStatus.displayName} • ` : ''}${firebaseStatus.email}`}
                  </Text>
                  <Text style={styles.accountSub}>
                    {firebaseStatus.error
                      ? firebaseStatus.error
                      : firebaseStatus.isAnonymous
                      ? sharedCircles.length > 0
                        ? `Save your email to back up Cloud Notes & your ${sharedCircles.length} circle(s) across reinstalls`
                        : 'Log in or create an account so your Cloud Notes & circles restore if you remove the app'
                      : 'Cloud Notes & Shared Circles are backed up to this account'}
                  </Text>
                </View>

                {firebaseStatus.error ? (
                  <TouchableOpacity style={styles.smallActionBtn} onPress={retryFirebaseAuth}>
                    <Text style={styles.smallActionBtnText}>Retry</Text>
                  </TouchableOpacity>
                ) : firebaseStatus.isAnonymous ? (
                  <TouchableOpacity
                    style={[styles.smallActionBtn, styles.blueBtn]}
                    onPress={() => setShowAuthForm((v) => !v)}
                  >
                    <Text style={styles.blueBtnText}>{showAuthForm ? 'Close' : 'Sign In'}</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity style={styles.smallActionBtn} onPress={signOutAccount}>
                    <Text style={styles.smallActionBtnText}>Sign Out</Text>
                  </TouchableOpacity>
                )}
              </View>

              {showAuthForm && (
                <View style={styles.inlineForm}>
                  <TouchableOpacity
                    style={[styles.googleBtn, (googleLoading || authLoading) && { opacity: 0.6 }]}
                    onPress={handleGoogleSignIn}
                    disabled={googleLoading || authLoading}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel="Continue with Google"
                  >
                    <GoogleIcon size={19} />
                    <Text style={styles.googleBtnText}>
                      {googleLoading ? 'Connecting to Google...' : 'Continue with Google'}
                    </Text>
                  </TouchableOpacity>

                  <View style={styles.orDividerRow}>
                    <View style={styles.orDividerLine} />
                    <Text style={styles.orDividerText}>or use email & password</Text>
                    <View style={styles.orDividerLine} />
                  </View>

                  <View style={styles.authModeRow}>
                    <TouchableOpacity
                      style={[styles.authModeTab, authMode === 'signup' && styles.authModeTabActive]}
                      onPress={() => setAuthMode('signup')}
                    >
                      <Text style={styles.authModeText}>Create Account</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.authModeTab, authMode === 'signin' && styles.authModeTabActive]}
                      onPress={() => setAuthMode('signin')}
                    >
                      <Text style={styles.authModeText}>Log In</Text>
                    </TouchableOpacity>
                  </View>

                  {authMode === 'signup' && (
                    <TextInput
                      style={styles.input}
                      placeholder="Your Name (shown to circle members)"
                      placeholderTextColor={colors.TEXT_MUTED}
                      value={displayName}
                      onChangeText={setDisplayName}
                    />
                  )}
                  <TextInput
                    style={styles.input}
                    placeholder="Email address"
                    placeholderTextColor={colors.TEXT_MUTED}
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Password (min 6 chars)"
                    placeholderTextColor={colors.TEXT_MUTED}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                  />
                  <TouchableOpacity
                    style={[styles.primaryActionBtn, authLoading && { opacity: 0.6 }]}
                    onPress={handleAuthSubmit}
                    disabled={authLoading}
                  >
                    <Text style={styles.primaryActionText}>
                      {authLoading
                        ? 'Please wait...'
                        : authMode === 'signup'
                        ? 'Create Account & Save Data'
                        : 'Log In & Restore Data'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* Cloud Notes Space */}
            {cloudSpace && (
              <View
                style={[
                  styles.spaceCard,
                  activeSpaceId === 'cloud_personal' && styles.cloudCardActive,
                ]}
              >
                <TouchableOpacity
                  style={styles.spaceCardRow}
                  activeOpacity={0.75}
                  onPress={() => handleSelectSpace('cloud_personal')}
                >
                  <View style={[styles.spaceIconCircle, styles.cloudIconCircle]}>
                    <Text style={styles.spaceEmoji}>{cloudSpace.icon}</Text>
                  </View>
                  <View style={styles.spaceInfo}>
                    <View style={styles.titleRow}>
                      <Text style={styles.spaceName}>{cloudSpace.name}</Text>
                      {activeSpaceId === 'cloud_personal' && (
                        <View style={styles.cloudActivePill}>
                          <Text style={styles.cloudActivePillText}>ACTIVE</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.spaceDesc}>
                      {isCloudUnlocked
                        ? `${emojis.ENCRYPTED} Synced & backed up to your account`
                        : firebaseStatus.isAnonymous
                        ? 'Sign in above to save personal notes across devices & reinstalls'
                        : hasCloudBackup
                        ? `${emojis.KEY} Enter your Cloud Sync Password below to unlock & restore backup`
                        : 'Set a Cloud Sync Password below to encrypt & back up Cloud Notes + circle keys'}
                    </Text>
                  </View>
                </TouchableOpacity>

                {!firebaseStatus.isAnonymous && !isCloudUnlocked && (
                  <View style={styles.passphraseRow}>
                    <TextInput
                      style={[styles.input, { flex: 1, marginTop: 0 }]}
                      placeholder={hasCloudBackup ? 'Enter Cloud Sync Password' : 'Set Cloud Sync Password (6+ chars)'}
                      placeholderTextColor={colors.TEXT_MUTED}
                      value={passphrase}
                      onChangeText={setPassphrase}
                      secureTextEntry
                    />
                    <TouchableOpacity
                      style={[styles.unlockBtn, unlockLoading && { opacity: 0.6 }]}
                      onPress={handleUnlockOrInitCloud}
                      disabled={unlockLoading}
                    >
                      <Text style={styles.unlockBtnText}>
                        {unlockLoading ? '...' : hasCloudBackup ? 'Unlock' : 'Enable'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            {/* Shared Circles List */}
            <View style={styles.sharedSectionHeader}>
              <Text style={styles.sectionHeading}>SHARED CIRCLES (E2EE GROUPS)</Text>
              {!firebaseStatus.isAnonymous && (
                <TouchableOpacity style={styles.addCircleHeaderBtn} onPress={openCircleModal}>
                  <Text style={styles.addCircleHeaderBtnText}>+ New Circle</Text>
                </TouchableOpacity>
              )}
            </View>

            {firebaseStatus.isAnonymous ? (
              <View style={styles.emptyCirclesCard}>
                <Text style={styles.emptyCirclesEmoji}>{emojis.LOCK}</Text>
                <Text style={styles.emptyCirclesTitle}>Sign in to use Shared Circles</Text>
                <Text style={styles.emptyCirclesDesc}>
                  Create an account or log in with your name so everyone in the group knows who created and updated each item.
                </Text>
                <TouchableOpacity
                  style={styles.createFirstBtn}
                  onPress={() => setShowAuthForm(true)}
                >
                  <Text style={styles.createFirstBtnText}>Sign In / Create Account</Text>
                </TouchableOpacity>
              </View>
            ) : sharedCircles.length === 0 ? (
              <View style={styles.emptyCirclesCard}>
                <Text style={styles.emptyCirclesEmoji}>{emojis.FAMILY}</Text>
                <Text style={styles.emptyCirclesTitle}>No shared circles yet</Text>
                <Text style={styles.emptyCirclesDesc}>
                  Create an encrypted circle for family or friends, or join with an invite code + password.
                </Text>
                <TouchableOpacity style={styles.createFirstBtn} onPress={openCircleModal}>
                  <Text style={styles.createFirstBtnText}>+ Create or Join Circle</Text>
                </TouchableOpacity>
              </View>
            ) : (
              sharedCircles.map((circle) => {
                const isActive = activeSpaceId === circle.id;
                return (
                  <TouchableOpacity
                    key={circle.id}
                    style={[styles.spaceCard, styles.spaceCardRow, isActive && styles.cloudCardActive]}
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
                            <View style={styles.cloudActivePill}>
                              <Text style={styles.cloudActivePillText}>ACTIVE</Text>
                            </View>
                          )}
                        </View>
                        <Text style={styles.spaceDesc}>
                          {circle.description || `${circle.members?.length || 1} member(s)`}
                        </Text>
                        {circle.inviteCode && (
                          <Text style={styles.inviteCodeText}>Code: {circle.inviteCode}</Text>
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
                          <Text style={styles.shareEmoji}>{emojis.LINK}</Text>
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity
                        style={styles.circleActionIcon}
                        onPress={() => handleDeleteCircleConfirm(circle.id, circle.name)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Text style={styles.deleteEmoji}>{emojis.CLOSE_X}</Text>
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}

            {!firebaseStatus.isAnonymous && sharedCircles.length > 0 && (
              <TouchableOpacity style={styles.bottomAddBtn} onPress={openCircleModal}>
                <Text style={styles.bottomAddBtnText}>+ Create or Join Circle</Text>
              </TouchableOpacity>
            )}
          </ScrollView>

          <CreateCircleModal
            visible={createCircleVisible}
            onClose={() => setCreateCircleVisible(false)}
          />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'flex-end',
  },
  container: {
    maxHeight: '90%',
    flexShrink: 1,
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
    fontSize: 21,
    fontWeight: '800',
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
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.TEXT_MUTED,
    letterSpacing: 1,
    marginBottom: 8,
    marginTop: 4,
  },
  privateSectionCard: {
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderWidth: 1.5,
    borderColor: colors.BORDER_SUBTLE,
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },
  privateCardActive: {
    borderColor: colors.SPACE_PERSONAL_GREEN,
    backgroundColor: 'rgba(74, 222, 128, 0.07)',
  },
  spaceCard: {
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderWidth: 1.5,
    borderColor: colors.BORDER_SUBTLE,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    gap: 10,
  },
  cloudCardActive: {
    borderColor: colors.SPACE_CLOUD_BLUE,
    backgroundColor: 'rgba(96, 165, 250, 0.08)',
  },
  spaceCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  spaceCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  spaceIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  privateIconCircle: {
    backgroundColor: 'rgba(74, 222, 128, 0.16)',
    borderColor: colors.SPACE_PERSONAL_GREEN,
  },
  cloudIconCircle: {
    backgroundColor: 'rgba(96, 165, 250, 0.16)',
    borderColor: colors.SPACE_CLOUD_BLUE,
  },
  spaceEmoji: {
    fontSize: 20,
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
    borderColor: colors.SPACE_PERSONAL_GREEN,
  },
  activePillText: {
    color: colors.SPACE_PERSONAL_GREEN,
    fontSize: 9,
    fontWeight: '800',
  },
  cloudActivePill: {
    backgroundColor: 'rgba(96, 165, 250, 0.2)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.SPACE_CLOUD_BLUE,
  },
  cloudActivePillText: {
    color: colors.SPACE_CLOUD_BLUE,
    fontSize: 9,
    fontWeight: '800',
  },
  spaceDesc: {
    fontSize: 12,
    color: colors.TEXT_MUTED,
    marginTop: 2,
  },
  inviteCodeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.SPACE_CLOUD_BLUE,
    marginTop: 4,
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
    borderColor: colors.VAULT_DANGER_RED,
  },
  lockBtnText: {
    color: colors.VAULT_DANGER_RED,
    fontSize: 12,
    fontWeight: '700',
  },
  setupPinBtn: {
    backgroundColor: 'rgba(74, 222, 128, 0.2)',
    borderWidth: 1,
    borderColor: colors.SPACE_PERSONAL_GREEN,
  },
  setupPinBtnText: {
    color: colors.SPACE_PERSONAL_GREEN,
    fontSize: 12,
    fontWeight: '700',
  },
  blueBtn: {
    backgroundColor: 'rgba(96, 165, 250, 0.2)',
    borderWidth: 1,
    borderColor: colors.SPACE_CLOUD_BLUE,
  },
  blueBtnText: {
    color: colors.SPACE_CLOUD_BLUE,
    fontSize: 12,
    fontWeight: '700',
  },
  accountCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: colors.BORDER_SUBTLE,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },
  accountHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  accountTextCol: {
    flex: 1,
  },
  accountTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.WHITE,
  },
  accountSub: {
    fontSize: 11,
    color: colors.TEXT_MUTED,
    marginTop: 2,
  },
  inlineForm: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.BORDER_ROW,
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.WHITE,
    borderWidth: 1,
    borderColor: colors.GOOGLE_BTN_BORDER,
    borderRadius: 22,
    height: 44,
    paddingHorizontal: 16,
    gap: 10,
    shadowColor: colors.BLACK,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 2,
    elevation: 2,
  },
  googleBtnText: {
    color: colors.GOOGLE_BTN_TEXT,
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.15,
  },
  orDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 10,
  },
  orDividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.BORDER_ROW,
  },
  orDividerText: {
    color: colors.TEXT_MUTED,
    fontSize: 11,
    fontWeight: '600',
  },
  authModeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  authModeTab: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: colors.CANCEL_BUTTON_BG,
    alignItems: 'center',
  },
  authModeTabActive: {
    backgroundColor: 'rgba(96, 165, 250, 0.25)',
    borderWidth: 1,
    borderColor: colors.SPACE_CLOUD_BLUE,
  },
  authModeText: {
    color: colors.WHITE,
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    backgroundColor: colors.BACKGROUND_DARK,
    borderWidth: 1,
    borderColor: colors.BORDER_SUBTLE,
    borderRadius: 10,
    color: colors.WHITE,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    marginTop: 8,
  },
  primaryActionBtn: {
    backgroundColor: colors.CLOUD_ACTION_BLUE,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 10,
  },
  primaryActionText: {
    color: colors.WHITE,
    fontSize: 13,
    fontWeight: '700',
  },
  passphraseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  unlockBtn: {
    backgroundColor: colors.CLOUD_ACTION_BLUE,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  unlockBtnText: {
    color: colors.WHITE,
    fontSize: 12,
    fontWeight: '700',
  },
  sharedSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 8,
  },
  addCircleHeaderBtn: {
    paddingVertical: 2,
    paddingHorizontal: 8,
  },
  addCircleHeaderBtnText: {
    color: colors.SPACE_CLOUD_BLUE,
    fontSize: 13,
    fontWeight: '600',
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
  emptyCirclesCard: {
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.BORDER_SUBTLE,
    marginBottom: 24,
  },
  emptyCirclesEmoji: {
    fontSize: 32,
    marginBottom: 6,
  },
  emptyCirclesTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.WHITE,
    marginBottom: 4,
  },
  emptyCirclesDesc: {
    fontSize: 12,
    color: colors.TEXT_MUTED,
    textAlign: 'center',
    lineHeight: 17,
    marginBottom: 14,
  },
  createFirstBtn: {
    backgroundColor: colors.CLOUD_ACTION_BLUE,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  createFirstBtnText: {
    color: colors.WHITE,
    fontSize: 13,
    fontWeight: '700',
  },
  bottomAddBtn: {
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 28,
  },
  bottomAddBtnText: {
    color: colors.SPACE_CLOUD_BLUE,
    fontSize: 14,
    fontWeight: '600',
  },
});
