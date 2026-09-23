import React from 'react';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  Circle,
  Path,
} from 'react-native-svg';
import colors from '../../constants/colors';

interface Props {
  size?: number;
}

export const TaskIcon: React.FC<Props> = ({ size = 76 }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <Defs>
        {/* Soft Drop Shadow under circle */}
        <RadialGradient
          id="taskShadow"
          cx="50%"
          cy="50%"
          rx="50%"
          ry="50%"
          fx="50%"
          fy="50%"
        >
          <Stop offset="0%" stopColor={colors.BLACK} stopOpacity="0.45" />
          <Stop offset="100%" stopColor={colors.BLACK} stopOpacity="0" />
        </RadialGradient>

        {/* 3D Sphere Green Gradient */}
        <LinearGradient id="taskGrad" x1="20%" y1="0%" x2="80%" y2="100%">
          <Stop offset="0%" stopColor={colors.TASKS_SPHERE_LIGHT} />
          <Stop offset="35%" stopColor={colors.TASKS_SPHERE_MID} />
          <Stop offset="80%" stopColor={colors.TASKS_SPHERE_BASE} />
          <Stop offset="100%" stopColor={colors.TASKS_SPHERE_DARK} />
        </LinearGradient>

        {/* Top-light Highlight */}
        <RadialGradient
          id="taskHighlight"
          cx="45%"
          cy="25%"
          rx="40%"
          ry="30%"
        >
          <Stop offset="0%" stopColor={colors.WHITE} stopOpacity="0.4" />
          <Stop offset="100%" stopColor={colors.WHITE} stopOpacity="0" />
        </RadialGradient>
      </Defs>

      {/* Shadow */}
      <Circle cx="50" cy="56" r="38" fill="url(#taskShadow)" />

      {/* 3D Circular Base */}
      <Circle cx="50" cy="50" r="38" fill="url(#taskGrad)" />

      {/* Gloss Highlight */}
      <Circle cx="50" cy="50" r="38" fill="url(#taskHighlight)" />

      {/* Bold Checkmark */}
      <Path
        d="M 36 50
           L 46 60
           L 64 38"
        stroke={colors.TASKS_CHECKMARK}
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
};
