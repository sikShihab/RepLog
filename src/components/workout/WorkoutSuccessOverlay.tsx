import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef } from "react";
import { Animated, Modal, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { AppText } from "@/components/ui/AppText";
import { colors, radii, spacing } from "@/theme";

interface WorkoutSuccessOverlayProps {
  visible: boolean;
}

export const WorkoutSuccessOverlay = ({ visible }: WorkoutSuccessOverlayProps) => {
  const glow = useRef(new Animated.Value(0.84)).current;
  const scale = useRef(new Animated.Value(0.94)).current;
  const sparkle = useRef(new Animated.Value(0)).current;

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
      ),
      Animated.loop(
        Animated.sequence([
          Animated.timing(sparkle, { toValue: 1, duration: 650, useNativeDriver: true }),
          Animated.timing(sparkle, { toValue: 0, duration: 650, useNativeDriver: true })
        ])
      )
    ]);

    animation.start();

    return () => animation.stop();
  }, [glow, scale, sparkle, visible]);

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.overlay}>
        <Animated.View style={[styles.glow, { transform: [{ scale: glow }] }]} />
        <Animated.View
          style={[
            styles.sparkleLeft,
            { opacity: sparkle, transform: [{ translateY: sparkle.interpolate({ inputRange: [0, 1], outputRange: [10, -10] }) }] }
          ]}
        >
          <Ionicons color={colors.warning} name="sparkles" size={22} />
        </Animated.View>
        <Animated.View
          style={[
            styles.sparkleRight,
            { opacity: sparkle, transform: [{ translateY: sparkle.interpolate({ inputRange: [0, 1], outputRange: [14, -8] }) }] }
          ]}
        >
          <Ionicons color={colors.accent} name="sparkles" size={22} />
        </Animated.View>
        <Animated.View style={[styles.card, { transform: [{ scale }] }]}> 
          <LinearGradient
            colors={["rgba(104, 240, 143, 0.16)", "rgba(53, 214, 255, 0.12)"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.iconWrap}
          >
            <Ionicons color={colors.success} name="checkmark" size={36} />
          </LinearGradient>
          <AppText variant="title" weight="bold" style={styles.center}>
            Workout Completed
          </AppText>
          <AppText color={colors.textMuted} style={styles.center}>
            You showed up, logged the work, and moved the streak forward. Consistency wins.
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
    padding: spacing.md
  },
  glow: {
    position: "absolute",
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "rgba(104, 240, 143, 0.16)"
  },
  sparkleLeft: {
    position: "absolute",
    top: "34%",
    left: "24%"
  },
  sparkleRight: {
    position: "absolute",
    top: "32%",
    right: "24%"
  },
  card: {
    width: "100%",
    borderRadius: radii.xl,
    backgroundColor: colors.surfaceTop,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xxl,
    gap: spacing.md,
    alignItems: "center"
  },
  iconWrap: {
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: "center",
    justifyContent: "center"
  },
  center: {
    textAlign: "center"
  }
});


