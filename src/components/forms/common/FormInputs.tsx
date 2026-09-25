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
        onChangeText={onChangeText}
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
