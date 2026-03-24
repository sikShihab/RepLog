import { StyleSheet, TextInput, TextInputProps, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { colors, radii, spacing } from "@/theme";

interface InputProps extends TextInputProps {
  label: string;
}

export const Input = ({ label, style, ...rest }: InputProps) => (
  <View style={styles.wrapper}>
    <AppText variant="caption" weight="medium" color={colors.textMuted}>
      {label}
    </AppText>
    <TextInput
      {...rest}
      placeholderTextColor={colors.textFaint}
      style={[styles.input, style]}
    />
  </View>
);

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.md
  },
  input: {
    minHeight: 56,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardAlt,
    color: colors.text,
    paddingHorizontal: spacing.md,
    fontFamily: "Manrope_500Medium"
  }
});
