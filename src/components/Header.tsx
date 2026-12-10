import React from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { BellIcon } from './icons/BellIcon';
import { SettingsIcon } from './icons/SettingsIcon';
import { SearchIcon } from './icons/SearchIcon';
import colors from '../constants/colors';
import emojis from '../constants/emojis';
import { typography } from '../constants/styles';
import { Space } from '../types';

const AppLogo = require('../assets/images/app_logo.png');

interface HeaderProps {
  onPressNotifications?: () => void;
  onPressSettings?: () => void;
  onPressSearch?: () => void;
  onPressSpaceSwitcher?: () => void;
  activeSpace?: Space;
  isPersonalLocked?: boolean;
  hasUnreadNotifications?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onPressNotifications,
  onPressSettings,
  onPressSearch,
  onPressSpaceSwitcher,
  activeSpace,
  isPersonalLocked = false,
  hasUnreadNotifications = true,
}) => {
  const handlePressNotifications = () => {
    if (onPressNotifications) {
      onPressNotifications();
    } else {
      Alert.alert('Notifications', 'You have no new reminders.');
    }
  };

  const isLocal = !activeSpace || activeSpace.type === 'personal';
  const modeRingColor = isLocal
    ? isPersonalLocked
      ? colors.VAULT_DANGER_RED
      : colors.SPACE_PERSONAL_GREEN
    : activeSpace?.color || colors.SPACE_CLOUD_BLUE;

  const modeGlyph = isLocal ? emojis.LOCK : activeSpace?.type === 'shared' ? emojis.GROUP : emojis.CLOUD;

  return (
    <View style={styles.container}>
      <View style={styles.brandContainer}>
        <Image
          source={AppLogo}
          style={styles.logoImage}
          resizeMode="contain"
          accessibilityRole="image"
          accessibilityLabel="Memory App Logo"
        />
        <Text
          style={typography.headerTitle}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          Memory
        </Text>
      </View>

      <View style={styles.actionsContainer}>
        {onPressSpaceSwitcher && (
          <TouchableOpacity
            style={[
              styles.headerButton,
              {
                borderColor: modeRingColor + '85',
                backgroundColor: modeRingColor + '16',
              },
            ]}
            onPress={onPressSpaceSwitcher}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Open Memory Spaces and Account Hub"
          >
            <Text style={styles.modeButtonIcon}>{modeGlyph}</Text>
          </TouchableOpacity>
        )}

        {onPressSearch && (
          <TouchableOpacity
            style={styles.headerButton}
            onPress={onPressSearch}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Search memories"
          >
            <SearchIcon size={20} color={colors.WHITE} />
          </TouchableOpacity>
        )}

        {onPressSettings && (
          <TouchableOpacity
            style={styles.headerButton}
            onPress={onPressSettings}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Settings"
          >
            <SettingsIcon size={20} color={colors.WHITE} />
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.headerButton}
          onPress={handlePressNotifications}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Notifications"
        >
          <BellIcon size={20} color={colors.WHITE} />
          {hasUnreadNotifications && <View style={styles.notificationDot} />}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingTop: 8,
    paddingBottom: 10,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    flexShrink: 1,
    marginRight: 10,
    gap: 10,
  },
  logoImage: {
    width: 42,
    height: 42,
    flexShrink: 0,
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: 8,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.BELL_BG,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    borderWidth: 1,
    borderColor: colors.BORDER_MODAL,
  },
  modeButtonIcon: {
    fontSize: 17,
  },
  notificationDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.NOTIFICATION_RED,
    borderWidth: 1.5,
    borderColor: colors.BELL_BG,
  },
});
