import { useState } from "react";
import { StyleSheet, TextInput, TextInputProps, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { colors, radii, shadows, spacing } from "@/theme";

interface InputProps extends TextInputProps {
  label: string;
}

export const Input = ({ label, style, onBlur, onFocus, ...rest }: InputProps) => {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.wrapper}>
      <AppText variant="caption" weight="medium" color={colors.textMuted}>
        {label}
      </AppText>
      <TextInput
        {...rest}
        placeholderTextColor={colors.textFaint}
        style={[styles.input, focused && styles.inputFocused, style]}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.sm
  },
  input: {
    minHeight: 58,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardAlt,
    color: colors.text,
    paddingHorizontal: spacing.md,
    fontFamily: "Manrope_500Medium"
  },
  inputFocused: {
    borderColor: colors.accent,
    backgroundColor: colors.cardMuted,
    ...shadows.glow
  }
});
