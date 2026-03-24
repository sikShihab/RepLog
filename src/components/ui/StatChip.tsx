import { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { colors, radii, shadows, spacing } from "@/theme";

interface StatChipProps {
  label: string;
  value: string;
  icon?: ReactNode;
  tone?: "accent" | "warning" | "success";
}

const toneMap = {
  accent: colors.accentSoft,
  warning: colors.warningSoft,
  success: colors.successSoft
};

export const StatChip = ({ label, value, icon, tone = "accent" }: StatChipProps) => (
  <View style={styles.chip}>
    <View style={styles.header}>
      <View style={[styles.iconWrap, { backgroundColor: toneMap[tone] }]}>{icon}</View>
      <AppText variant="caption" color={colors.textMuted}>
        {label}
      </AppText>
    </View>
    <AppText variant="display" weight="bold">
      {value}
    </AppText>
  </View>
);

const styles = StyleSheet.create({
  chip: {
    flex: 1,
    minHeight: 148,
    borderRadius: radii.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
    ...shadows.soft
  },
  header: {
    gap: spacing.sm
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center"
  }
});
