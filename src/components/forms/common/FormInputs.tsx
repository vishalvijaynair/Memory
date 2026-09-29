import React from 'react';
import { View, Text, TextInput, StyleSheet, TextInputProps } from 'react-native';
import colors from '../../../constants/colors';
import { METRICS } from '../../../constants/styles';
import { ListFormattingBar } from '../../common/ListFormattingBar';

interface FormTitleInputProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  maxLength?: number;
  returnKeyType?: TextInputProps['returnKeyType'];
}

export const FormTitleInput: React.FC<FormTitleInputProps> = ({
  label,
  value,
  onChangeText,
  placeholder,
  maxLength,
  returnKeyType,
}) => {
  return (
    <View>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        style={styles.titleInput}
        placeholder={placeholder}
        placeholderTextColor={colors.TEXT_MUTED}
        value={value}
        onChangeText={onChangeText}
        maxLength={maxLength}
        returnKeyType={returnKeyType}
      />
    </View>
  );
};

interface FormDescriptionInputProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  accentColor: string;
}

export const FormDescriptionInput: React.FC<FormDescriptionInputProps> = ({
  label,
  value,
  onChangeText,
  placeholder,
  accentColor,
}) => {
  const handleTextChange = (newText: string) => {
    // Only handle auto-numbering if typing at the end of the input
    if (newText.length > value.length && newText.endsWith('\n')) {
      const lines = newText.split('\n');
      if (lines.length >= 2) {
        const prevLine = lines[lines.length - 2];
        const match = prevLine.match(/^(\s*)(\d+)\.\s+(.*)/);

        if (match) {
          const indent = match[1];
          const number = parseInt(match[2], 10);
          const content = match[3];

          if (content.trim() === '') {
            // Hit enter on an empty numbered line: remove the number to exit list
            const withoutEmpty = lines.slice(0, lines.length - 2).join('\n');
            onChangeText(withoutEmpty + (withoutEmpty ? '\n' : '') + '\n');
            return;
          } else {
            // Auto-insert next number
            const nextNum = number + 1;
            onChangeText(newText + indent + nextNum + '. ');
            return;
          }
        }
      }
    }
    onChangeText(newText);
  };

  return (
    <View>
      <Text style={styles.inputLabel}>{label}</Text>
      <ListFormattingBar
        text={value}
        onChangeText={onChangeText}
        accentColor={accentColor}
      />
      <TextInput
        style={styles.descInput}
        placeholder={placeholder}
        placeholderTextColor={colors.TEXT_MUTED}
        value={value}
        onChangeText={handleTextChange}
        multiline
        textAlignVertical="top"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.TEXT_MUTED,
    marginBottom: 6,
    marginTop: 10,
  },
  titleInput: {
    backgroundColor: colors.MODAL_ROW_BG,
    borderRadius: METRICS.radiusMd,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: colors.WHITE,
    fontSize: 16,
    fontWeight: '600',
    includeFontPadding: false,
  },
  descInput: {
    backgroundColor: colors.MODAL_ROW_BG,
    borderRadius: METRICS.radiusMd,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: colors.WHITE,
    fontSize: 15,
    minHeight: 90,
    maxHeight: 180,
    includeFontPadding: false,
  },
});
