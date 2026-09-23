import { StyleSheet } from 'react-native';
import colors from './colors';

export const METRICS = {
  radiusSm: 12,
  radiusMd: 20,
  radiusLg: 34,
  radiusFull: 9999,
  paddingHorizontal: 20,
  cardGap: 16,
};

export const typography = StyleSheet.create({
  headerTitle: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.WHITE,
    letterSpacing: -0.5,
  },
  cardTitle: {
    fontSize: 23,
    fontWeight: '700',
    color: colors.WHITE,
    letterSpacing: -0.3,
    marginTop: 6,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.WHITE,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 14,
    color: colors.TEXT_MUTED,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 20,
  },
  optionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.WHITE,
  },
  optionDesc: {
    fontSize: 13,
    color: colors.TEXT_MUTED,
    marginTop: 2,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.WHITE,
  },
});

export const commonStyles = StyleSheet.create({
  flex1: {
    flex: 1,
  },
  screenContainer: {
    flex: 1,
    backgroundColor: colors.BACKGROUND_DARK,
  },
  rowCenter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardShadow: {
    shadowColor: colors.BLACK,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 18,
    elevation: 8,
  },
  fabShadow: {
    shadowColor: colors.FAB_GLOW,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.55,
    shadowRadius: 16,
    elevation: 10,
  },
  bellShadow: {
    shadowColor: colors.BLACK,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
});

export default {
  typography,
  commonStyles,
  METRICS,
};
