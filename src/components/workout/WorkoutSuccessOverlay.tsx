import { useEffect, useRef } from "react";
import { Animated, Modal, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { AppText } from "@/components/ui/AppText";
import { colors, spacing } from "@/theme";

interface WorkoutSuccessOverlayProps {
  visible: boolean;
}

export const WorkoutSuccessOverlay = ({ visible }: WorkoutSuccessOverlayProps) => {
  const glow = useRef(new Animated.Value(0.8)).current;
  const scale = useRef(new Animated.Value(0.94)).current;

  useEffect(() => {
    if (!visible) {
      return;
    }

    const animation = Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: true,
        speed: 18,
        bounciness: 7
      }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(glow, { toValue: 1.08, duration: 700, useNativeDriver: true }),
          Animated.timing(glow, { toValue: 0.9, duration: 700, useNativeDriver: true })
        ])
      )
    ]);

    animation.start();

    return () => animation.stop();
  }, [glow, scale, visible]);

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <Animated.View style={[styles.glow, { transform: [{ scale: glow }] }]} />
        <Animated.View style={[styles.card, { transform: [{ scale }] }]}> 
          <View style={styles.iconWrap}>
            <Ionicons color={colors.success} name="checkmark" size={34} />
          </View>
          <AppText variant="title" weight="bold" style={styles.center}>
            Workout Completed
          </AppText>
          <AppText color={colors.textMuted} style={styles.center}>
            You're getting stronger. Your session is saved and your streak is moving.
          </AppText>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg
  },
  glow: {
    position: "absolute",
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: "rgba(104, 240, 143, 0.16)"
  },
  card: {
    width: "100%",
    borderRadius: 24,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xxl,
    gap: spacing.lg,
    alignItems: "center"
  },
  iconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(104, 240, 143, 0.18)",
    alignItems: "center",
    justifyContent: "center"
  },
  center: {
    textAlign: "center"
  }
});
