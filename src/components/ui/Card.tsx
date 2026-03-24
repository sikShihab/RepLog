import { PropsWithChildren } from "react";
import { StyleProp, StyleSheet, ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { colors, gradients, radii, shadows, spacing } from "@/theme";

type CardTone = "default" | "raised" | "accent";

interface CardProps extends PropsWithChildren {
  style?: StyleProp<ViewStyle>;
  tone?: CardTone;
  glow?: boolean;
}

const toneMap = {
  default: gradients.card,
  raised: gradients.cardRaised,
  accent: gradients.cardAccent
} as const;

export const Card = ({ children, style, tone = "default", glow = false }: CardProps) => (
  <LinearGradient colors={toneMap[tone]} style={[styles.card, glow && styles.glow, style]}>
    <LinearGradient colors={gradients.glassHighlight} style={styles.sheen} pointerEvents="none" />
    {children}
  </LinearGradient>
);

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    ...shadows.soft
  },
  glow: {
    borderColor: colors.borderStrong,
    ...shadows.glow
  },
  sheen: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 88
  }
});
