import React, { useRef } from 'react';
import {
  Text,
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
  Rect,
} from 'react-native-svg';
import colors from '../constants/colors';
import { typography, commonStyles, METRICS } from '../constants/styles';

export type CardType = 'notes' | 'tasks' | 'events' | 'goals';

interface CardGradientConfig {
  id: string;
  top: string;
  middle: string;
  bottom: string;
  highlight: string;
  borderGlow: string;
}

const GRADIENTS: Record<CardType, CardGradientConfig> = {
  notes: {
    id: 'notesCardGrad',
    top: colors.NOTES_BG_TOP,
    middle: colors.NOTES_BG_MIDDLE,
    bottom: colors.NOTES_BG_BOTTOM,
    highlight: colors.NOTES_HIGHLIGHT,
    borderGlow: colors.NOTES_BORDER_GLOW,
  },
  tasks: {
    id: 'tasksCardGrad',
    top: colors.TASKS_BG_TOP,
    middle: colors.TASKS_BG_MIDDLE,
    bottom: colors.TASKS_BG_BOTTOM,
    highlight: colors.TASKS_HIGHLIGHT,
    borderGlow: colors.TASKS_BORDER_GLOW,
  },
  events: {
    id: 'eventsCardGrad',
    top: colors.EVENTS_BG_TOP,
    middle: colors.EVENTS_BG_MIDDLE,
    bottom: colors.EVENTS_BG_BOTTOM,
    highlight: colors.EVENTS_HIGHLIGHT,
    borderGlow: colors.EVENTS_BORDER_GLOW,
  },
  goals: {
    id: 'goalsCardGrad',
    top: colors.GOALS_BG_TOP,
    middle: colors.GOALS_BG_MIDDLE,
    bottom: colors.GOALS_BG_BOTTOM,
    highlight: colors.GOALS_HIGHLIGHT,
    borderGlow: colors.GOALS_BORDER_GLOW,
  },
};

interface MemoryCardProps {
  type: CardType;
  title: string;
  icon: React.ReactNode;
  onPress: () => void;
  width: number;
  height: number;
}

export const MemoryCard: React.FC<MemoryCardProps> = ({
  type,
  title,
  icon,
  onPress,
  width,
  height,
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const config = GRADIENTS[type];

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.94,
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
      bounciness: 6,
    }).start();
  };

  const borderRadius = METRICS.radiusLg;

  return (
    <Animated.View style={[{ transform: [{ scale: scaleAnim }] }, commonStyles.cardShadow]}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[styles.cardContainer, { width, height, borderRadius }]}
        accessibilityRole="button"
        accessibilityLabel={title}
      >
        {/* Background SVG with 3D Depth Gradients */}
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          <Defs>
            {/* Main Surface Linear Gradient */}
            <LinearGradient
              id={config.id}
              x1="50%"
              y1="0%"
              x2="50%"
              y2="100%"
            >
              <Stop offset="0%" stopColor={config.top} />
              <Stop offset="50%" stopColor={config.middle} />
              <Stop offset="100%" stopColor={config.bottom} />
            </LinearGradient>

            {/* Radial Inset Center Lighting */}
            <RadialGradient
              id={`${config.id}_light`}
              cx="50%"
              cy="35%"
              rx="70%"
              ry="55%"
            >
              <Stop offset="0%" stopColor={config.highlight} stopOpacity="0.3" />
              <Stop offset="60%" stopColor={config.top} stopOpacity="0.08" />
              <Stop offset="100%" stopColor={config.bottom} stopOpacity="0" />
            </RadialGradient>
          </Defs>

          {/* Card Body */}
          <Rect
            x="0"
            y="0"
            width={width}
            height={height}
            rx={borderRadius}
            fill={`url(#${config.id})`}
          />

          {/* Lighting Glow */}
          <Rect
            x="0"
            y="0"
            width={width}
            height={height}
            rx={borderRadius}
            fill={`url(#${config.id}_light)`}
          />
        </Svg>

        {/* Card Content (Icon + Title) */}
        <View style={styles.contentContainer}>
          <View style={styles.iconWrapper}>{icon}</View>
          <Text
            style={typography.cardTitle}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
          >
            {title}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.BORDER_SUBTLE,
  },
  contentContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 22,
    paddingBottom: 20,
    paddingHorizontal: 12,
  },
  iconWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
