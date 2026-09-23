import React from 'react';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  Circle,
  Path,
  G,
} from 'react-native-svg';
import colors from '../../constants/colors';

interface Props {
  size?: number;
}

export const GoalIcon: React.FC<Props> = ({ size = 76 }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <Defs>
        {/* Soft Drop Shadow under Target */}
        <RadialGradient
          id="targetShadow"
          cx="50%"
          cy="50%"
          rx="50%"
          ry="50%"
          fx="50%"
          fy="50%"
        >
          <Stop offset="0%" stopColor={colors.BLACK} stopOpacity="0.5" />
          <Stop offset="100%" stopColor={colors.BLACK} stopOpacity="0" />
        </RadialGradient>

        {/* Outer Red Ring Gradient */}
        <LinearGradient id="outerRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={colors.GOALS_OUTER_RING_LIGHT} />
          <Stop offset="50%" stopColor={colors.GOALS_OUTER_RING_MID} />
          <Stop offset="100%" stopColor={colors.GOALS_OUTER_RING_DARK} />
        </LinearGradient>

        {/* Inner White/Blush Ring Gradient */}
        <LinearGradient id="innerWhiteGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={colors.GOALS_INNER_RING_LIGHT} />
          <Stop offset="100%" stopColor={colors.GOALS_INNER_RING_BLUSH} />
        </LinearGradient>

        {/* Bullseye Red Gradient */}
        <LinearGradient id="bullseyeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={colors.GOALS_BULLSEYE_LIGHT} />
          <Stop offset="40%" stopColor={colors.GOALS_BULLSEYE_MID} />
          <Stop offset="100%" stopColor={colors.GOALS_BULLSEYE_DARK} />
        </LinearGradient>

        {/* Dart Body Gradient */}
        <LinearGradient id="dartGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={colors.GOALS_DART_WING_LIGHT} />
          <Stop offset="50%" stopColor={colors.GOALS_DART_WING_MID} />
          <Stop offset="100%" stopColor={colors.GOALS_DART_WING_DARK} />
        </LinearGradient>
      </Defs>

      {/* Target Shadow */}
      <Circle cx="48" cy="56" r="38" fill="url(#targetShadow)" />

      {/* Target Outer Red Ring */}
      <Circle cx="48" cy="50" r="36" fill="url(#outerRingGrad)" />

      {/* Middle White/Blush Ring */}
      <Circle cx="48" cy="50" r="26" fill="url(#innerWhiteGrad)" />

      {/* Inner Red Ring */}
      <Circle cx="48" cy="50" r="16" fill="url(#outerRingGrad)" />

      {/* Bullseye Dot */}
      <Circle cx="48" cy="50" r="7" fill="url(#bullseyeGrad)" />

      {/* Dart / Arrow penetrating center from top right */}
      <G>
        {/* Dart Shaft */}
        <Path
          d="M 48 50 L 76 22"
          stroke={colors.GOALS_DART_SHAFT}
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* Dart Flight / Fletching Wings */}
        <Path
          d="M 76 22
             L 86 16
             C 86 16 83 24 81 26
             L 76 22
             Z"
          fill="url(#dartGrad)"
        />
        <Path
          d="M 76 22
             L 81 26
             C 81 26 73 29 70 29
             L 76 22
             Z"
          fill="url(#dartGrad)"
        />
        <Path
          d="M 72 26
             L 82 16
             L 84 18
             L 74 28
             Z"
          fill={colors.GOALS_DART_WING_LIGHT}
        />
      </G>
    </Svg>
  );
};
