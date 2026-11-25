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

interface CreateCircleModalProps {
  visible: boolean;
  onClose: () => void;
}

const EMOJI_OPTIONS = ['👨‍👩‍👧', '👥', '✈️', '🏡', '🤝', '❤️', '💡', '🎯', '🍳', '🏖️', '🎒', '💼'];

const COLOR_OPTIONS = [
  '#60A5FA', // Blue
  '#F59E0B', // Amber
  '#4ADE80', // Green
  '#F472B6', // Pink
  '#A78BFA', // Purple
  '#38BDF8', // Cyan
  '#FB923C', // Orange
];

export const CreateCircleModal: React.FC<CreateCircleModalProps> = ({ visible, onClose }) => {
  const insets = useSafeAreaInsets();
  const { createCircle, joinCircleWithCode } = useSpaces();

  const [tab, setTab] = useState<'create' | 'join'>('create');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedEmoji, setSelectedEmoji] = useState('👨‍👩‍👧');
  const [selectedColor, setSelectedColor] = useState(COLOR_OPTIONS[0]);
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);

  const resetForm = () => {
    setName('');
    setDescription('');
    setSelectedEmoji('👨‍👩‍👧');
    setSelectedColor(COLOR_OPTIONS[0]);
    setInviteCode('');
    setLoading(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert('Required', 'Please enter a name for your circle.');
      return;
    }
    setLoading(true);
    try {
      await createCircle({
        name: name.trim(),
        icon: selectedEmoji,
        color: selectedColor,
        description: description.trim() || undefined,
      });
      handleClose();
    } catch {
      Alert.alert('Error', 'Failed to create circle.');
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async () => {
    if (!inviteCode.trim()) {
      Alert.alert('Required', 'Please enter an invite code.');
      return;
    }
    setLoading(true);
    try {
      const circle = await joinCircleWithCode(inviteCode.trim());
      if (circle) {
        Alert.alert('Success', `You joined "${circle.name}"!`);
        handleClose();
      } else {
        Alert.alert('Error', 'Could not find a circle with that invite code.');
      }
    } catch {
      Alert.alert('Error', 'Failed to join circle.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={handleClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View
          style={[
            styles.container,
            { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 },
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

          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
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
                  <Text style={styles.previewLabel}>Choose an icon & color below</Text>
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
                    {loading ? 'Creating...' : 'Create Circle'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.formContainer}>
                <View style={styles.joinHero}>
                  <Text style={styles.joinHeroIcon}>🔑</Text>
                  <Text style={styles.joinHeroTitle}>Join a Shared Circle</Text>
                  <Text style={styles.joinHeroDesc}>
                    Enter the invite code shared by your friend or family member (e.g. FAM-2026 or FRN-7812).
                  </Text>
                </View>

                <Text style={styles.label}>Invite Code</Text>
                <TextInput
                  style={[styles.input, styles.codeInput]}
                  placeholder="e.g. FAM-2026"
                  placeholderTextColor={colors.TEXT_MUTED}
                  value={inviteCode}
                  onChangeText={setInviteCode}
                  autoCapitalize="characters"
                  autoCorrect={false}
                />

                <TouchableOpacity
                  style={[styles.primaryBtn, loading && { opacity: 0.6 }]}
                  onPress={handleJoin}
                  disabled={loading}
                >
                  <Text style={styles.primaryBtnText}>
                    {loading ? 'Joining...' : 'Join Circle'}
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
    borderColor: '#60A5FA',
  },
  tabBtnText: {
    color: colors.TEXT_MUTED,
    fontSize: 14,
    fontWeight: '600',
  },
  tabBtnTextActive: {
    color: '#60A5FA',
    fontWeight: '700',
  },
  scroll: {
    paddingHorizontal: 22,
    paddingTop: 14,
  },
  formContainer: {
    paddingBottom: 32,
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
    color: colors.TEXT_MUTED,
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
    backgroundColor: '#60A5FA',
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
    paddingVertical: 16,
  },
  joinHeroIcon: {
    fontSize: 38,
    marginBottom: 8,
  },
  joinHeroTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.WHITE,
    marginBottom: 6,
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

