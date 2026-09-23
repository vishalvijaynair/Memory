import React from 'react';
import Svg, { Path } from 'react-native-svg';
import colors from '../../constants/colors';

interface Props {
  size?: number;
  color?: string;
}

export const BackIcon: React.FC<Props> = ({ size = 24, color = colors.WHITE }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M15 19L8 12L15 5"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
};
