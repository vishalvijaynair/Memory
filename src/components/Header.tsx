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
        <View style={styles.brandTextColumn}>
          <Text
            style={typography.headerTitle}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
          >
            Memory
          </Text>
          {onPressSpaceSwitcher && activeSpace && (
            <TouchableOpacity
              style={[
                styles.spacePill,
                {
                  borderColor:
                    activeSpace.type === 'shared'
                      ? (activeSpace.color || '#60A5FA') + '50'
                      : isPersonalLocked
                      ? 'rgba(239, 68, 68, 0.4)'
                      : 'rgba(255, 255, 255, 0.12)',
                  backgroundColor:
                    activeSpace.type === 'shared'
                      ? (activeSpace.color || '#60A5FA') + '15'
                      : isPersonalLocked
                      ? 'rgba(239, 68, 68, 0.12)'
                      : 'rgba(255, 255, 255, 0.06)',
                },
              ]}
              onPress={onPressSpaceSwitcher}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={`Current space: ${activeSpace.name}. Tap to switch space.`}
            >
              <Text style={styles.spacePillIcon}>
                {activeSpace.type === 'personal'
                  ? isPersonalLocked
                    ? '🔒'
                    : '👤'
                  : activeSpace.icon}
              </Text>
              <Text
                style={[
                  styles.spacePillText,
                  {
                    color:
                      activeSpace.type === 'shared'
                        ? activeSpace.color || colors.WHITE
                        : isPersonalLocked
                        ? '#EF4444'
                        : colors.WHITE,
                  },
                ]}
                numberOfLines={1}
              >
                {activeSpace.name}
              </Text>
              <Text style={styles.spacePillArrow}>▾</Text>
            </TouchableOpacity>
          )}
        </View>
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
    gap: 10,
  },
  logoImage: {
    width: 44,
    height: 44,
    flexShrink: 0,
  },
  brandTextColumn: {
    justifyContent: 'center',
    flexShrink: 1,
  },
  spacePill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 2,
    marginTop: 2,
    alignSelf: 'flex-start',
    gap: 4,
  },
  spacePillIcon: {
    fontSize: 11,
  },
  spacePillText: {
    fontSize: 11,
    fontWeight: '700',
    maxWidth: 120,
  },
  spacePillArrow: {
    fontSize: 10,
    color: colors.TEXT_MUTED,
    marginLeft: 1,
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
