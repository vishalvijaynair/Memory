import React from 'react';
import Svg, { Circle, Line } from 'react-native-svg';
import colors from '../../constants/colors';

interface Props {
  size?: number;
  color?: string;
}

export const SearchIcon: React.FC<Props> = ({ size = 22, color = colors.WHITE }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle
        cx="11"
        cy="11"
        r="7"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <Line
        x1="16.5"
        y1="16.5"
        x2="21.5"
        y2="21.5"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </Svg>
  );
};
