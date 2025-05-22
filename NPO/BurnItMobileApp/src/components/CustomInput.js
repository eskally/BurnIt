import React from 'react';
import { TextInput, StyleSheet, View, Text } from 'react-native';
import { COLORS, SIZES, FONTS } from '../styles/theme';

const CustomInput = ({ label, value, onChangeText, placeholder, secureTextEntry, error, keyboardType, style, ...props }) => {
  return (
    <View style={[styles.container, style]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <TextInput
        style={[styles.input, error ? styles.inputError : {}]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.textLight}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize="none"
        {...props}
      />
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginBottom: SIZES.margin,
  },
  label: {
    ...FONTS.body,
    color: COLORS.text,
    marginBottom: SIZES.base / 2,
    marginLeft: SIZES.base,
  },
  input: {
    backgroundColor: COLORS.inputBackground,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: SIZES.base,
    paddingHorizontal: SIZES.padding / 1.5,
    paddingVertical: SIZES.padding / 2,
    ...FONTS.body,
    color: COLORS.text,
  },
  inputError: {
    borderColor: COLORS.error,
  },
  errorText: {
    color: COLORS.error,
    fontSize: SIZES.font * 0.85,
    marginTop: SIZES.base / 2,
    marginLeft: SIZES.base,
  },
});

export default CustomInput;