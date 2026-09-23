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
  const insertBullet = () => {
    if (!text || text.trim().length === 0) {
      onChangeText('• ');
      return;
    }
    const endsWithNewline = text.endsWith('\n');
    const newText = endsWithNewline ? `${text}• ` : `${text}\n• `;
    onChangeText(newText);
  };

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

  const insertChecklist = () => {
    if (!text || text.trim().length === 0) {
      onChangeText('- [ ] ');
      return;
    }
    const endsWithNewline = text.endsWith('\n');
    const newText = endsWithNewline ? `${text}- [ ] ` : `${text}\n- [ ] `;
    onChangeText(newText);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Format list:</Text>
      <View style={styles.btnRow}>
        <TouchableOpacity
          style={[styles.formatBtn, { borderColor: accentColor + '40' }]}
          onPress={insertBullet}
          activeOpacity={0.7}
        >
          <Text style={[styles.btnText, { color: accentColor }]}>• Bullet</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.formatBtn, { borderColor: accentColor + '40' }]}
          onPress={insertNumbered}
          activeOpacity={0.7}
        >
          <Text style={[styles.btnText, { color: accentColor }]}>1. Number</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.formatBtn, { borderColor: accentColor + '40' }]}
          onPress={insertChecklist}
          activeOpacity={0.7}
        >
          <Text style={[styles.btnText, { color: accentColor }]}>✓ Checkbox</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    marginTop: 4,
    marginBottom: 6,
  },
  label: {
    fontSize: 12,
    color: colors.TEXT_MUTED,
    fontWeight: '600',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 6,
  },
  formatBtn: {
    backgroundColor: colors.CANCEL_BUTTON_BG,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: METRICS.radiusSm,
    borderWidth: 1,
  },
  btnText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
