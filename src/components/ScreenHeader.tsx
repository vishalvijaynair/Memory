import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { BackIcon } from './icons/BackIcon';
import { PlusIcon } from './icons/PlusIcon';
import colors from '../constants/colors';
import { commonStyles, METRICS } from '../constants/styles';

interface ScreenHeaderProps {
  title: string;
  icon?: React.ReactNode;
  accentColor?: string;
  onBack: () => void;
  onAdd?: () => void;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  icon,
  onBack,
  onAdd,
}) => {
  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.actionBtn}
        onPress={onBack}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="Go back"
      >
        <BackIcon size={22} color={colors.WHITE} />
      </TouchableOpacity>

      <View style={styles.titleRow}>
        {icon && <View style={styles.iconContainer}>{icon}</View>}
        <Text style={styles.titleText}>{title}</Text>
      </View>

      {onAdd ? (
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={onAdd}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Add item"
        >
          <PlusIcon size={22} color={colors.WHITE} />
        </TouchableOpacity>
      ) : (
        <View style={styles.placeholderBtn} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
  actionBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.BELL_BG,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderBtn: {
    width: 44,
    height: 44,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconContainer: {
    marginRight: 2,
  },
  titleText: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.WHITE,
    letterSpacing: -0.4,
  },
});
