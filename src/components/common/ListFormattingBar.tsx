import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import colors from '../../constants/colors';
import { METRICS } from '../../constants/styles';

interface ListFormattingBarProps {
  text: string;
  onChangeText: (newText: string) => void;
  accentColor?: string;
}

export const ListFormattingBar: React.FC<ListFormattingBarProps> = ({
  text,
  onChangeText,
  accentColor = colors.WHITE,
}) => {
  const insertNumbered = () => {
    if (!text || text.trim().length === 0) {
      onChangeText('1. ');
      return;
    }

    // Find the last numbered item in the text if any
    const lines = text.split('\n');
    let nextNum = 1;
    for (let i = lines.length - 1; i >= 0; i--) {
      const match = lines[i].match(/^\s*(\d+)\.\s+/);
      if (match) {
        nextNum = parseInt(match[1], 10) + 1;
        break;
      }
    }

    // If no numbered lines found, count lines with content + 1 or start at 1
    const endsWithNewline = text.endsWith('\n');
    const newText = endsWithNewline
      ? `${text}${nextNum}. `
      : `${text}\n${nextNum}. `;
    onChangeText(newText);
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.formatBtn, { borderColor: accentColor + '40' }]}
        onPress={insertNumbered}
        activeOpacity={0.7}
      >
        <Text style={[styles.btnText, { color: accentColor }]}>1. Add Numbered List</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    marginTop: 4,
    marginBottom: 6,
  },
  formatBtn: {
    backgroundColor: colors.CANCEL_BUTTON_BG,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: METRICS.radiusSm,
    borderWidth: 1,
  },
  btnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
