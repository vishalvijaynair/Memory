import React from 'react';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  Rect,
  Path,
  G,
} from 'react-native-svg';
import colors from '../../constants/colors';

interface Props {
  size?: number;
}

export const NoteIcon: React.FC<Props> = ({ size = 76 }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <Defs>
        {/* Soft Drop Shadow under paper */}
        <RadialGradient
          id="paperShadow"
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

        {/* Paper Main Gradient */}
        <LinearGradient id="paperGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor={colors.NOTES_PAPER_LIGHT} />
          <Stop offset="30%" stopColor={colors.NOTES_PAPER_MID} />
          <Stop offset="100%" stopColor={colors.NOTES_PAPER_AMBER} />
        </LinearGradient>

        {/* Folded Corner Gradient */}
        <LinearGradient id="foldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={colors.NOTES_FOLD_TOP} />
          <Stop offset="100%" stopColor={colors.NOTES_FOLD_BOTTOM} />
        </LinearGradient>
      </Defs>

      {/* Shadow */}
      <Rect
        x="18"
        y="18"
        width="64"
        height="74"
        rx="16"
        fill="url(#paperShadow)"
      />

      {/* Main Paper Body with folded top-right corner */}
      <Path
        d="M 24 16
           H 62
           L 78 32
           V 80
           C 78 86.6 72.6 92 66 92
           H 36
           C 29.4 92 24 86.6 24 80
           Z"
        fill="url(#paperGrad)"
      />

      {/* Folded Corner Triangle */}
      <Path
        d="M 62 16
           V 28
           C 62 30.2 63.8 32 66 32
           H 78
           Z"
        fill="url(#foldGrad)"
      />

      {/* Note Text Lines */}
      <G fill={colors.NOTES_TEXT_LINE} opacity={0.85}>
        <Rect x="36" y="44" width="28" height="6" rx="3" />
        <Rect x="36" y="56" width="36" height="6" rx="3" />
        <Rect x="36" y="68" width="22" height="6" rx="3" />
      </G>
    </Svg>
  );
};
