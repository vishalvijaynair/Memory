import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSpaces } from '../../context/SpacesContext';
import colors from '../../constants/colors';
import emojis from '../../constants/emojis';

interface SpaceQuickPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onOpenCreateCircle: () => void;
  onOpenHub: () => void;
}

export const SpaceQuickPickerModal: React.FC<SpaceQuickPickerModalProps> = ({
  visible,
  onClose,
  onOpenCreateCircle,
  onOpenHub,
}) => {
  const insets = useSafeAreaInsets();
  const { spaces, activeSpaceId, isSignedIn, isCloudUnlocked, switchSpace } = useSpaces();

  const handleSelect = async (spaceId: string) => {
    onClose();
    if (spaceId !== 'personal' && (!isSignedIn || (spaceId === 'cloud_personal' && !isCloudUnlocked))) {
      onOpenHub();
      return;
    }
    await switchSpace(spaceId);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback>
            <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom + 12, 20) }]}>
              <View style={styles.handle} />
              <Text style={styles.title}>Switch Active Space</Text>

              <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
                {spaces.map((space) => {
                  const isActive = space.id === activeSpaceId;
                  const accent = space.color || colors.SPACE_CLOUD_BLUE;
                  const tagText =
                    space.type === 'personal'
                      ? 'Offline'
                      : space.type === 'cloud_personal'
                      ? isCloudUnlocked
                        ? 'Synced'
                        : 'Sign in required'
                      : `${space.members?.length || 1} members`;

                  return (
                    <TouchableOpacity
                      key={space.id}
                      style={[
                        styles.row,
                        isActive && {
                          borderColor: accent,
                          backgroundColor: accent + '14',
                        },
                      ]}
                      activeOpacity={0.75}
                      onPress={() => handleSelect(space.id)}
                    >
                      <View style={[styles.iconBox, { backgroundColor: accent + '20' }]}>
                        <Text style={styles.iconEmoji}>{space.icon}</Text>
                      </View>
                      <View style={styles.info}>
                        <Text style={styles.name} numberOfLines={1}>
                          {space.name}
                        </Text>
                        <Text style={styles.sub} numberOfLines={1}>
                          {tagText}
                        </Text>
                      </View>
                      {isActive && <Text style={[styles.check, { color: accent }]}>{emojis.CHECK_MARK}</Text>}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <View style={styles.footerRow}>
                <TouchableOpacity
                  style={styles.footerBtn}
                  onPress={() => {
                    onClose();
                    if (isSignedIn) onOpenCreateCircle();
                    else onOpenHub();
                  }}
                >
                  <Text style={styles.footerBtnText}>+ Create / Join Circle</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.footerBtn, styles.hubBtn]}
                  onPress={() => {
                    onClose();
                    onOpenHub();
                  }}
                >
                  <Text style={styles.hubBtnText}>Account & Cloud</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.BACKGROUND_DARK,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: colors.BORDER_MODAL,
    paddingHorizontal: 18,
    paddingTop: 10,
    maxHeight: '72%',
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignSelf: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.WHITE,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  list: {
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderWidth: 1,
    borderColor: colors.BORDER_SUBTLE,
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  iconEmoji: {
    fontSize: 18,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.WHITE,
  },
  sub: {
    fontSize: 12,
    color: colors.TEXT_MUTED,
    marginTop: 1,
  },
  check: {
    fontSize: 18,
    fontWeight: '800',
    marginLeft: 8,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 4,
  },
  footerBtn: {
    flex: 1,
    backgroundColor: colors.CANCEL_BUTTON_BG,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
  },
  footerBtnText: {
    color: colors.SPACE_CLOUD_BLUE,
    fontSize: 13,
    fontWeight: '700',
  },
  hubBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  hubBtnText: {
    color: colors.WHITE,
    fontSize: 13,
    fontWeight: '600',
  },
});
