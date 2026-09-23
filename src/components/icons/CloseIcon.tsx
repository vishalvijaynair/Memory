import React from 'react';
import Svg, { Path } from 'react-native-svg';
import colors from '../../constants/colors';

interface Props {
  size?: number;
  color?: string;
  strokeWidth?: number;
}

export const CloseIcon: React.FC<Props> = ({
  size = 20,
  color = colors.WHITE,
  strokeWidth = 2.5,
}) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M18 6L6 18M6 6L18 18"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
};
