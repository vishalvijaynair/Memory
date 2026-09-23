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
  accentColor: string;
  count?: number;
  onBack: () => void;
  onAdd: () => void;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  icon,
  accentColor,
  count,
  onBack,
  onAdd,
}) => {
  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.actionBtn, commonStyles.bellShadow]}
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
        {count !== undefined && (
          <View style={[styles.countBadge, { backgroundColor: accentColor + '30', borderColor: accentColor + '60' }]}>
            <Text style={[styles.countText, { color: accentColor }]}>{count}</Text>
          </View>
        )}
      </View>

      <TouchableOpacity
        style={[styles.actionBtn, { backgroundColor: accentColor, borderColor: accentColor }, commonStyles.bellShadow]}
        onPress={onAdd}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={`Add ${title}`}
      >
        <PlusIcon size={22} color={colors.WHITE} strokeWidth={3.5} />
      </TouchableOpacity>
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
    borderWidth: 1,
    borderColor: colors.BELL_BORDER,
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
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    borderWidth: 1,
  },
  countText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
