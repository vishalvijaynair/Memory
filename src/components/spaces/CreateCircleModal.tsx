import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSpaces } from '../../context/SpacesContext';
import { CloseIcon } from '../icons/CloseIcon';
import colors from '../../constants/colors';
import emojis from '../../constants/emojis';

interface CreateCircleModalProps {
  visible: boolean;
  onClose: () => void;
}

const EMOJI_OPTIONS = emojis.CIRCLE_OPTIONS;

const COLOR_OPTIONS = [
  colors.SPACE_CLOUD_BLUE,
  colors.NOTES_GLOW,
  colors.SPACE_PERSONAL_GREEN,
  colors.CIRCLE_PINK,
  colors.EVENTS_HIGHLIGHT,
  colors.FAB_GRAD_TOP,
  colors.CIRCLE_ORANGE,
];

export const CreateCircleModal: React.FC<CreateCircleModalProps> = ({ visible, onClose }) => {
  const insets = useSafeAreaInsets();
  const { isSignedIn, createCircle, joinCircleWithCode } = useSpaces();

  const [tab, setTab] = useState<'create' | 'join'>('create');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  const [showCreatePass, setShowCreatePass] = useState(false);
  const [selectedEmoji, setSelectedEmoji] = useState<string>(emojis.FAMILY);
  const [selectedColor, setSelectedColor] = useState<string>(COLOR_OPTIONS[0]);

  const [inviteCode, setInviteCode] = useState('');
  const [joinPassword, setJoinPassword] = useState('');
  const [showJoinPass, setShowJoinPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const resetForm = () => {
    setName('');
    setDescription('');
    setCreatePassword('');
    setShowCreatePass(false);
    setSelectedEmoji(emojis.FAMILY);
    setSelectedColor(COLOR_OPTIONS[0]);
    setInviteCode('');
    setJoinPassword('');
    setShowJoinPass(false);
    setLoading(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleCreate = async () => {
    if (!isSignedIn) {
      Alert.alert('Sign In Required', 'Please sign in with an email account first to create a Shared Circle.');
      return;
    }
    if (!name.trim()) {
      Alert.alert('Required', 'Please enter a name for your circle.');
      return;
    }
    if (createPassword.trim().length < 6) {
      Alert.alert(
        'Weak Password',
        'Please set a Circle Password of at least 6 characters. It encrypts all circle memories end-to-end.'
      );
      return;
    }

    setLoading(true);
    try {
      const created = await createCircle({
        name: name.trim(),
        icon: selectedEmoji,
        color: selectedColor,
        description: description.trim() || undefined,
        password: createPassword,
      });
      Alert.alert(
        `Encrypted Circle Created ${emojis.ENCRYPTED}`,
        `Invite Code: ${created.inviteCode}\n\nShare BOTH this Invite Code and your Circle Password privately with friends or family to let them join.`
      );
      handleClose();
    } catch (error: any) {
      Alert.alert('Creation Failed', error?.message || 'Failed to create circle.');
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async () => {
    if (!isSignedIn) {
      Alert.alert('Sign In Required', 'Please sign in with an email account first to join a Shared Circle.');
      return;
    }
    if (!inviteCode.trim()) {
      Alert.alert('Required', 'Please enter the invite code.');
      return;
    }
    if (!joinPassword) {
      Alert.alert('Required', 'Please enter the circle password.');
      return;
    }
    setLoading(true);
    try {
      const circle = await joinCircleWithCode(inviteCode.trim(), joinPassword);
      Alert.alert(`Joined Circle ${emojis.UNLOCK}`, `You unlocked and joined "${circle.name}"!`);
      handleClose();
    } catch (error: any) {
      Alert.alert('Could Not Join', error?.message || 'Failed to join circle.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      statusBarTranslucent
      onRequestClose={handleClose}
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
            <Text style={styles.headerTitle}>Shared Circles</Text>
            <TouchableOpacity style={styles.closeBtn} onPress={handleClose}>
              <CloseIcon size={18} color={colors.TEXT_MUTED} />
            </TouchableOpacity>
          </View>

          {/* Mode Switcher Tabs */}
          <View style={styles.tabsRow}>
            <TouchableOpacity
              style={[styles.tabBtn, tab === 'create' && styles.tabBtnActive]}
              onPress={() => setTab('create')}
            >
              <Text style={[styles.tabBtnText, tab === 'create' && styles.tabBtnTextActive]}>
                Create Circle
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tabBtn, tab === 'join' && styles.tabBtnActive]}
              onPress={() => setTab('join')}
            >
              <Text style={[styles.tabBtnText, tab === 'join' && styles.tabBtnTextActive]}>
                Join with Code
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {tab === 'create' ? (
              <View style={styles.formContainer}>
                {/* Circle Icon Preview */}
                <View style={styles.previewContainer}>
                  <View
                    style={[
                      styles.previewBadge,
                      {
                        backgroundColor: selectedColor + '20',
                        borderColor: selectedColor,
                      },
                    ]}
                  >
                    <Text style={styles.previewEmoji}>{selectedEmoji}</Text>
                  </View>
                  <Text style={styles.previewLabel}>End-to-End Encrypted Shared Space</Text>
                </View>

                {/* Name */}
                <Text style={styles.label}>Circle Name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Family, Partner, Euro Trip 2026"
                  placeholderTextColor={colors.TEXT_MUTED}
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                />

                {/* Circle Password */}
                <Text style={styles.label}>Circle Password * (min 6 chars)</Text>
                <View style={styles.passwordRow}>
                  <TextInput
                    style={[styles.input, styles.passwordInput]}
                    placeholder="Password required for members to join & decrypt"
                    placeholderTextColor={colors.TEXT_MUTED}
                    value={createPassword}
                    onChangeText={setCreatePassword}
                    secureTextEntry={!showCreatePass}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <TouchableOpacity
                    style={styles.eyeBtn}
                    onPress={() => setShowCreatePass((v) => !v)}
                  >
                    <Text style={styles.eyeText}>{showCreatePass ? 'Hide' : 'Show'}</Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.hintText}>
                  {`${emojis.ENCRYPTED} Data is encrypted on your device with this password before syncing. Even the database owner cannot read it in plain text.`}
                </Text>

                {/* Description */}
                <Text style={styles.label}>Purpose / Description (Optional)</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Shared goals, travel plans, and collective memories"
                  placeholderTextColor={colors.TEXT_MUTED}
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  numberOfLines={2}
                />

                {/* Emoji Selector */}
                <Text style={styles.label}>Select Emoji Icon</Text>
                <View style={styles.emojiGrid}>
                  {EMOJI_OPTIONS.map((emoji) => (
                    <TouchableOpacity
                      key={emoji}
                      style={[
                        styles.emojiItem,
                        selectedEmoji === emoji && styles.emojiItemSelected,
                      ]}
                      onPress={() => setSelectedEmoji(emoji)}
                    >
                      <Text style={styles.emojiText}>{emoji}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Color Selector */}
                <Text style={styles.label}>Select Accent Color</Text>
                <View style={styles.colorRow}>
                  {COLOR_OPTIONS.map((c) => (
                    <TouchableOpacity
                      key={c}
                      style={[
                        styles.colorCircle,
                        { backgroundColor: c },
                        selectedColor === c && styles.colorCircleSelected,
                      ]}
                      onPress={() => setSelectedColor(c)}
                    />
                  ))}
                </View>

                {/* Submit Button */}
                <TouchableOpacity
                  style={[
                    styles.primaryBtn,
                    { backgroundColor: selectedColor },
                    loading && { opacity: 0.6 },
                  ]}
                  onPress={handleCreate}
                  disabled={loading}
                >
                  <Text style={styles.primaryBtnText}>
                    {loading ? 'Encrypting & Creating...' : 'Create Encrypted Circle'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.formContainer}>
                <View style={styles.joinHero}>
                  <Text style={styles.joinHeroIcon}>{emojis.ENCRYPTED}</Text>
                  <Text style={styles.joinHeroTitle}>Join a Shared Circle</Text>
                  <Text style={styles.joinHeroDesc}>
                    Enter both the Invite Code and Circle Password shared by the creator to unlock and decrypt shared memories.
                  </Text>
                </View>

                <Text style={styles.label}>Invite Code *</Text>
                <TextInput
                  style={[styles.input, styles.codeInput]}
                  placeholder="XXXX-XXXX"
                  placeholderTextColor={colors.TEXT_MUTED}
                  value={inviteCode}
                  onChangeText={setInviteCode}
                  autoCapitalize="characters"
                  autoCorrect={false}
                />

                <Text style={styles.label}>Circle Password *</Text>
                <View style={styles.passwordRow}>
                  <TextInput
                    style={[styles.input, styles.passwordInput]}
                    placeholder="Enter circle password"
                    placeholderTextColor={colors.TEXT_MUTED}
                    value={joinPassword}
                    onChangeText={setJoinPassword}
                    secureTextEntry={!showJoinPass}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <TouchableOpacity
                    style={styles.eyeBtn}
                    onPress={() => setShowJoinPass((v) => !v)}
                  >
                    <Text style={styles.eyeText}>{showJoinPass ? 'Hide' : 'Show'}</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={[styles.primaryBtn, loading && { opacity: 0.6 }]}
                  onPress={handleJoin}
                  disabled={loading}
                >
                  <Text style={styles.primaryBtnText}>
                    {loading ? 'Verifying & Unlocking...' : 'Verify & Join Circle'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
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
    fontSize: 20,
    fontWeight: '700',
    color: colors.WHITE,
  },
  closeBtn: {
    padding: 6,
  },
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 22,
    paddingTop: 14,
    gap: 12,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.CANCEL_BUTTON_BG,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: 'rgba(96, 165, 250, 0.2)',
    borderWidth: 1,
    borderColor: colors.SPACE_CLOUD_BLUE,
  },
  tabBtnText: {
    color: colors.TEXT_MUTED,
    fontSize: 14,
    fontWeight: '600',
  },
  tabBtnTextActive: {
    color: colors.SPACE_CLOUD_BLUE,
    fontWeight: '700',
  },
  scroll: {
    flexShrink: 1,
    paddingHorizontal: 22,
    paddingTop: 10,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  formContainer: {
    paddingBottom: 16,
  },
  previewContainer: {
    alignItems: 'center',
    marginVertical: 10,
  },
  previewBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  previewEmoji: {
    fontSize: 30,
  },
  previewLabel: {
    fontSize: 12,
    color: colors.SPACE_PERSONAL_GREEN,
    fontWeight: '600',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.WHITE,
    marginTop: 14,
    marginBottom: 8,
  },
  input: {
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderWidth: 1,
    borderColor: colors.BORDER_SUBTLE,
    borderRadius: 12,
    color: colors.WHITE,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  passwordInput: {
    flex: 1,
  },
  eyeBtn: {
    backgroundColor: colors.CANCEL_BUTTON_BG,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.BORDER_SUBTLE,
  },
  eyeText: {
    color: colors.TEXT_MUTED,
    fontSize: 13,
    fontWeight: '600',
  },
  hintText: {
    fontSize: 11,
    color: colors.TEXT_MUTED,
    marginTop: 6,
    lineHeight: 16,
  },
  textArea: {
    minHeight: 56,
    textAlignVertical: 'top',
  },
  emojiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  emojiItem: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderWidth: 1,
    borderColor: colors.BORDER_SUBTLE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiItemSelected: {
    borderColor: colors.WHITE,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  emojiText: {
    fontSize: 22,
  },
  colorRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  colorCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  colorCircleSelected: {
    borderWidth: 3,
    borderColor: colors.WHITE,
  },
  primaryBtn: {
    backgroundColor: colors.SPACE_CLOUD_BLUE,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 24,
  },
  primaryBtnText: {
    color: colors.WHITE,
    fontSize: 16,
    fontWeight: '700',
  },
  joinHero: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  joinHeroIcon: {
    fontSize: 28,
    marginBottom: 4,
  },
  joinHeroTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.WHITE,
    marginBottom: 4,
  },
  joinHeroDesc: {
    fontSize: 13,
    color: colors.TEXT_MUTED,
    textAlign: 'center',
    paddingHorizontal: 16,
    lineHeight: 18,
  },
  codeInput: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 2,
  },
});
