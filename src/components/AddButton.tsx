import React, { useRef } from 'react';
import {
  StyleSheet,
  Animated,
  Pressable,
  View,
} from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  Circle,
} from 'react-native-svg';
import { PlusIcon } from './icons/PlusIcon';
import colors from '../constants/colors';
import { commonStyles } from '../constants/styles';

interface AddButtonProps {
  onPress: () => void;
  size?: number;
}

export const AddButton: React.FC<AddButtonProps> = ({
  onPress,
  size = 76,
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.9,
      useNativeDriver: true,
      speed: 35,
      bounciness: 4,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 25,
      bounciness: 8,
    }).start();
  };

  const radius = size / 2;

  return (
    <Animated.View style={[{ transform: [{ scale: scaleAnim }] }, commonStyles.fabShadow]}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[styles.buttonContainer, { width: size, height: size, borderRadius: radius }]}
        accessibilityRole="button"
        accessibilityLabel="Add item"
      >
        <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
          <Defs>
            {/* Linear Gradient for Azure Glow */}
            <LinearGradient id="fabGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={colors.FAB_GRAD_TOP} />
              <Stop offset="30%" stopColor={colors.FAB_GRAD_MID} />
              <Stop offset="100%" stopColor={colors.FAB_GRAD_BOTTOM} />
            </LinearGradient>

            {/* Top Gloss Light */}
            <RadialGradient
              id="fabHighlight"
              cx="50%"
              cy="25%"
              rx="45%"
              ry="35%"
            >
              <Stop offset="0%" stopColor={colors.WHITE} stopOpacity="0.45" />
              <Stop offset="100%" stopColor={colors.WHITE} stopOpacity="0" />
            </RadialGradient>
          </Defs>

          <Circle cx={radius} cy={radius} r={radius} fill="url(#fabGrad)" />
          <Circle cx={radius} cy={radius} r={radius} fill="url(#fabHighlight)" />
        </Svg>

        <View style={styles.iconContainer}>
          <PlusIcon size={32} color={colors.WHITE} strokeWidth={3.8} />
        </View>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  buttonContainer: {
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.BORDER_FAB,
  },
  iconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
