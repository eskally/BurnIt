import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { COLORS, SIZES, FONTS } from '../styles/theme';

const CustomButton = ({ title, onPress, loading, disabled, style, textStyle }) => {
  const buttonStyles = [
    styles.button,
    disabled || loading ? styles.buttonDisabled : {},
    style,
  ];

  return (
    <TouchableOpacity
      style={buttonStyles}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.7}
    >
      {loading ? (
        <ActivityIndicator color={COLORS.white} />
      ) : (
        <Text style={[styles.buttonText, textStyle]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 25, // Zaobljeni robovi
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: SIZES.margin / 2,
    minWidth: 150,
    shadowColor: COLORS.black, // Dodaj senco za globino
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  buttonDisabled: {
    backgroundColor: COLORS.disabled,
  },
  buttonText: {
    ...FONTS.h3,
    color: COLORS.white,
  },
});

export default CustomButton;