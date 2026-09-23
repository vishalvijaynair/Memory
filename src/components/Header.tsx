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
import colors from '../constants/colors';
import { typography, commonStyles } from '../constants/styles';

const AppLogo = require('../assets/images/app_logo.png');

interface HeaderProps {
  onPressNotifications?: () => void;
  hasUnreadNotifications?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onPressNotifications,
  hasUnreadNotifications = true,
}) => {
  const handlePress = () => {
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
        <Text style={typography.headerTitle}>Memory</Text>
      </View>
      
      <TouchableOpacity
        style={[styles.bellButton, commonStyles.bellShadow]}
        onPress={handlePress}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="Notifications"
      >
        <BellIcon size={22} color={colors.WHITE} />
        {hasUnreadNotifications && <View style={styles.notificationDot} />}
      </TouchableOpacity>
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
    gap: 12,
  },
  logoImage: {
    width: 48,
    height: 48,
  },
  bellButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.BELL_BG,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.BELL_BORDER,
    position: 'relative',
  },
  notificationDot: {
    position: 'absolute',
    top: 10,
    right: 12,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.NOTIFICATION_RED,
    borderWidth: 1.5,
    borderColor: colors.BELL_BG,
  },
});
