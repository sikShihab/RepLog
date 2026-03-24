import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { AppText } from "@/components/ui/AppText";
import { colors, gradients, radii, shadows, spacing } from "@/theme";

interface StreakCardProps {
  streak: number;
  message?: string;
}

export const StreakCard = ({
  streak,
  message = "Start today to build your streak"
}: StreakCardProps) => {
  const scale = useRef(new Animated.Value(0.97)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 280,
        useNativeDriver: true
      }),
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: true,
        speed: 18,
        bounciness: 7
      })
    ]).start();
  }, [opacity, scale]);

  return (
    <Animated.View style={{ opacity, transform: [{ scale }] }}>
      <LinearGradient colors={["rgba(34, 26, 17, 0.94)", "rgba(19, 18, 24, 0.96)"]} style={styles.card}>
        <LinearGradient colors={gradients.glassHighlight} style={styles.sheen} pointerEvents="none" />
        <View style={styles.header}>
          <LinearGradient colors={["#FFB84D", "#FF7A18"]} style={styles.iconWrap}>
            <Ionicons color={colors.text} name="flame" size={20} />
          </LinearGradient>
          <AppText variant="caption" color={colors.textMuted}>
            STREAK
          </AppText>
        </View>

        <View style={styles.valueRow}>
          <View style={styles.valueBlock}>
            <AppText style={styles.value} weight="bold">
              {streak}
            </AppText>
            <AppText variant="label" color={colors.textMuted}>
              Day Streak
            </AppText>
          </View>
          <View style={styles.glowOrb} />
        </View>

        <AppText color={colors.textMuted}>{message}</AppText>
      </LinearGradient>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.xl,
    padding: spacing.md,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    ...shadows.soft
  },
  sheen: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 76
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center"
  },
  valueRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  valueBlock: {
    gap: 4
  },
  value: {
    fontSize: 56,
    lineHeight: 60,
    color: colors.text
  },
  glowOrb: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: "rgba(255, 184, 77, 0.12)"
  }
});
