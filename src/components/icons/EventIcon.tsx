import React from 'react';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  Rect,
  Circle,
  Text,
} from 'react-native-svg';
import colors from '../../constants/colors';

interface Props {
  size?: number;
  day?: number | string;
}

export const EventIcon: React.FC<Props> = ({ size = 76, day = 17 }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <Defs>
        {/* Soft Drop Shadow under calendar */}
        <RadialGradient
          id="eventShadow"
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

        {/* Purple Top Header Gradient */}
        <LinearGradient id="calHeaderGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor={colors.EVENTS_HEADER_TOP} />
          <Stop offset="100%" stopColor={colors.EVENTS_HEADER_BOTTOM} />
        </LinearGradient>

        {/* Page Body Soft Lavender Gradient */}
        <LinearGradient id="calBodyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor={colors.EVENTS_BODY_TOP} />
          <Stop offset="100%" stopColor={colors.EVENTS_BODY_BOTTOM} />
        </LinearGradient>

        {/* Ring Binding Gradient */}
        <LinearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor={colors.EVENTS_RING_LIGHT} />
          <Stop offset="50%" stopColor={colors.WHITE} />
          <Stop offset="100%" stopColor={colors.EVENTS_RING_PURPLE} />
        </LinearGradient>
      </Defs>

      {/* Shadow */}
      <Rect
        x="18"
        y="24"
        width="64"
        height="64"
        rx="18"
        fill="url(#eventShadow)"
      />

      {/* Main White/Lavender Page Base */}
      <Rect
        x="20"
        y="26"
        width="60"
        height="56"
        rx="16"
        fill="url(#calBodyGrad)"
      />

      {/* Purple Top Header */}
      <Rect
        x="20"
        y="26"
        width="60"
        height="22"
        rx="16"
        fill="url(#calHeaderGrad)"
      />
      <Rect
        x="20"
        y="36"
        width="60"
        height="12"
        fill="url(#calHeaderGrad)"
      />

      {/* Ring / Binder loops */}
      <Rect x="32" y="16" width="6" height="18" rx="3" fill="url(#ringGrad)" />
      <Rect x="62" y="16" width="6" height="18" rx="3" fill="url(#ringGrad)" />

      {/* Binder Holes */}
      <Circle cx="35" cy="32" r="3.5" fill={colors.EVENTS_BINDER_HOLE} opacity={0.6} />
      <Circle cx="65" cy="32" r="3.5" fill={colors.EVENTS_BINDER_HOLE} opacity={0.6} />

      {/* Date Number */}
      <Text
        x="50"
        y="70"
        fontSize="24"
        fontWeight="800"
        fill={colors.EVENTS_DATE_TEXT}
        textAnchor="middle"
        letterSpacing="-1"
      >
        {String(day)}
      </Text>
    </Svg>
  );
};
