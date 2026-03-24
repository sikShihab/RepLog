import { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { colors, radii, spacing } from "@/theme";

interface StatChipProps {
  label: string;
  value: string;
  icon?: ReactNode;
  tone?: "accent" | "warning" | "success";
}

const toneMap = {
  accent: colors.accentSoft,
  warning: "rgba(255, 184, 77, 0.18)",
  success: "rgba(104, 240, 143, 0.18)"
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
    minHeight: 136,
    borderRadius: radii.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 18,
    elevation: 8
  },
  header: {
    gap: spacing.md
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center"
  }
});
