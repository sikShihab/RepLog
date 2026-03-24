import { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { AppText } from "@/components/ui/AppText";
import { colors, gradients, radii, shadows, spacing } from "@/theme";

interface StatChipProps {
  label: string;
  value: string;
  icon?: ReactNode;
  tone?: "accent" | "warning" | "success";
}

const toneMap = {
  accent: gradients.cardAccent,
  warning: ["rgba(55, 35, 20, 0.92)", "rgba(24, 18, 14, 0.96)"] as const,
  success: ["rgba(19, 39, 28, 0.92)", "rgba(14, 21, 18, 0.96)"] as const
};

export const StatChip = ({ label, value, icon, tone = "accent" }: StatChipProps) => (
  <LinearGradient colors={toneMap[tone]} style={styles.chip}>
    <LinearGradient colors={gradients.glassHighlight} style={styles.sheen} pointerEvents="none" />
    <View style={styles.header}>
      <View style={styles.iconWrap}>{icon}</View>
      <AppText variant="caption" color={colors.textMuted}>
        {label}
      </AppText>
    </View>
    <AppText variant="display" weight="bold">
      {value}
    </AppText>
  </LinearGradient>
);

const styles = StyleSheet.create({
  chip: {
    flex: 1,
    minHeight: 156,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
    overflow: "hidden",
    ...shadows.soft
  },
  sheen: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 80
  },
  header: {
    gap: spacing.sm
  },
  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.08)"
  }
});
