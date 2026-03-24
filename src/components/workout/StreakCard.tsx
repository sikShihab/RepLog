import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { AppText } from "@/components/ui/AppText";
import { colors, radii, shadows, spacing } from "@/theme";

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
      <LinearGradient
        colors={["rgba(255, 184, 77, 0.15)", "rgba(255, 184, 77, 0.03)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        <View style={styles.header}>
          <View style={styles.iconWrap}>
            <Ionicons color={colors.warning} name="flame" size={20} />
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
      </LinearGradient>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.soft
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.warningSoft
  },
  valueBlock: {
    gap: 4
  },
  value: {
    fontSize: 56,
    lineHeight: 60,
    color: colors.text
  }
});
