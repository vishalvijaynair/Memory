import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import colors from '../constants/colors';
import { typography, commonStyles, METRICS } from '../constants/styles';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  buttonLabel: string;
  accentColor: string;
  onAction: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  buttonLabel,
  accentColor,
  onAction,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.iconBox}>{icon}</View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.desc}>{description}</Text>

      <TouchableOpacity
        style={[styles.actionBtn, { backgroundColor: accentColor }]}
        onPress={onAction}
        activeOpacity={0.8}
      >
        <Text style={styles.btnText}>{buttonLabel}</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 36,
    paddingBottom: 60,
  },
  iconBox: {
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.WHITE,
    textAlign: 'center',
    marginBottom: 8,
  },
  desc: {
    fontSize: 15,
    color: colors.TEXT_MUTED,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 28,
  },
  actionBtn: {
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: METRICS.radiusMd,
    shadowColor: colors.BLACK,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  btnText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.WHITE,
  },
});
