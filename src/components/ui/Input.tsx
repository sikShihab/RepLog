import { useState } from "react";
import { StyleSheet, TextInput, TextInputProps, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { AppText } from "@/components/ui/AppText";
import { colors, gradients, radii, shadows, spacing } from "@/theme";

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
      <LinearGradient
        colors={focused ? gradients.cardRaised : gradients.card}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.shell, focused && styles.shellFocused]}
      >
        <TextInput
          {...rest}
          placeholderTextColor={colors.textFaint}
          style={[styles.input, style]}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
        />
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.sm
  },
  shell: {
    minHeight: 60,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: "center",
    overflow: "hidden"
  },
  shellFocused: {
    borderColor: colors.accent,
    ...shadows.glow
  },
  input: {
    minHeight: 60,
    color: colors.text,
    paddingHorizontal: spacing.md,
    fontFamily: "Manrope_500Medium",
    backgroundColor: colors.surfaceInteractive
  }
});
