import React from 'react';
import Svg, { Path } from 'react-native-svg';
import colors from '../../constants/colors';

interface Props {
  size?: number;
  color?: string;
  strokeWidth?: number;
}

export const PlusIcon: React.FC<Props> = ({
  size = 28,
  color = colors.WHITE,
  strokeWidth = 3.5,
}) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 5V19M5 12H19"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
};
