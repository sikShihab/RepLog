import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { AppText } from "@/components/ui/AppText";
import { colors, radii, spacing } from "@/theme";

interface StreakCardProps {
  streak: number;
  message?: string;
}

export const StreakCard = ({
  streak,
  message = "Consistency wins. Keep the chain alive."
}: StreakCardProps) => {
  const scale = useRef(new Animated.Value(0.96)).current;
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
        bounciness: 8
      })
    ]).start();
  }, [opacity, scale]);

  return (
    <Animated.View style={{ opacity, transform: [{ scale }] }}>
      <LinearGradient colors={["#18253C", "#112033"]} style={styles.card}>
        <View style={styles.row}>
          <View style={styles.iconWrap}>
            <Ionicons color={colors.warning} name="flame" size={20} />
          </View>
          <AppText variant="caption" color={colors.textMuted}>
            Current streak
          </AppText>
        </View>
        <AppText variant="display" weight="bold">
          {streak} Day Streak
        </AppText>
        <AppText color={colors.textMuted}>{message}</AppText>
      </LinearGradient>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.lg,
    borderWidth: 1,
    borderColor: "rgba(53, 214, 255, 0.18)",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 8
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 184, 77, 0.18)"
  }
});
