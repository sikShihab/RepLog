import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { colors, radii, spacing } from "@/theme";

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
        duration: 260,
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
      <View style={styles.card}>
        <View style={styles.header}>
          <View style={styles.iconWrap}>
            <Ionicons color={colors.warning} name="flame" size={18} />
          </View>
          <AppText variant="caption" color={colors.textMuted}>
            STREAK
          </AppText>
        </View>

        <View style={styles.valueBlock}>
          <AppText style={styles.value} weight="bold">
            {streak}
          </AppText>
          <AppText variant="label" color={colors.textMuted}>
            Day Streak
          </AppText>
        </View>

        <AppText color={colors.textMuted}>{message}</AppText>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.22,
    shadowRadius: 20,
    elevation: 8
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 184, 77, 0.16)"
  },
  valueBlock: {
    gap: 6
  },
  value: {
    fontSize: 52,
    lineHeight: 56,
    color: colors.text
  }
});
