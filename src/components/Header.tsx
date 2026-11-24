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
import { typography, commonStyles } from '../constants/styles';

const AppLogo = require('../assets/images/app_logo.png');

interface HeaderProps {
  onPressNotifications?: () => void;
  onPressSettings?: () => void;
  onPressSearch?: () => void;
  hasUnreadNotifications?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onPressNotifications,
  onPressSettings,
  onPressSearch,
  hasUnreadNotifications = true,
}) => {
  const handlePressNotifications = () => {
    if (onPressNotifications) {
      onPressNotifications();
    } else {
      Alert.alert('Notifications', 'You have no new reminders.');
    }
  };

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
        {onPressSearch && (
          <TouchableOpacity
            style={styles.headerButton}
            onPress={onPressSearch}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Search memories"
          >
            <SearchIcon size={21} color={colors.WHITE} />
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
            <SettingsIcon size={21} color={colors.WHITE} />
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.headerButton}
          onPress={handlePressNotifications}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Notifications"
        >
          <BellIcon size={21} color={colors.WHITE} />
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
    paddingBottom: 16,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    flexShrink: 1,
    marginRight: 12,
    gap: 12,
  },
  logoImage: {
    width: 44,
    height: 44,
    flexShrink: 0,
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: 10,
  },
  headerButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.BELL_BG,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    borderWidth: 1,
    borderColor: colors.BORDER_MODAL,
  },
  notificationDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.NOTIFICATION_RED,
    borderWidth: 1.5,
    borderColor: colors.BELL_BG,
  },
});
