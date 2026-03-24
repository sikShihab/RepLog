import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef } from "react";
import { Animated, Modal, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { colors, radii, spacing } from "@/theme";

interface RestTimerModalProps {
  visible: boolean;
  seconds: number;
  nextExerciseLabel?: string | null;
  onSkip: () => void;
  onAddTime: () => void;
}

export const RestTimerModal = ({
  visible,
  seconds,
  nextExerciseLabel,
  onSkip,
  onAddTime
}: RestTimerModalProps) => {
  const scale = useRef(new Animated.Value(1)).current;
  const glow = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    if (!visible) {
      return;
    }

    const animation = Animated.parallel([
      Animated.loop(
        Animated.sequence([
          Animated.timing(scale, {
            toValue: 1.05,
            duration: 900,
            useNativeDriver: true
          }),
          Animated.timing(scale, {
            toValue: 1,
            duration: 900,
            useNativeDriver: true
          })
        ])
      ),
      Animated.loop(
        Animated.sequence([
          Animated.timing(glow, {
            toValue: 1,
            duration: 900,
            useNativeDriver: true
          }),
          Animated.timing(glow, {
            toValue: 0.8,
            duration: 900,
            useNativeDriver: true
          })
        ])
      )
    ]);

    animation.start();

    return () => animation.stop();
  }, [glow, scale, visible]);

  return (
    <Modal animationType="fade" transparent visible={visible} statusBarTranslucent>
      <View style={styles.overlay}>
        <LinearGradient
          colors={["rgba(17, 19, 27, 0.98)", "rgba(11, 11, 15, 0.98)"]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={styles.card}
        >
          <View style={styles.top}>
            <View style={styles.iconWrap}>
              <Ionicons color={colors.accent} name="timer-outline" size={30} />
            </View>
            <AppText variant="display" weight="bold" style={styles.center}>
              Rest
            </AppText>
            <AppText color={colors.textMuted} style={styles.center}>
              Reset, breathe, and get ready for the next clean set.
            </AppText>
            {nextExerciseLabel ? (
              <View style={styles.nextPill}>
                <AppText variant="caption" weight="bold" color={colors.accent}>
                  NEXT UP
                </AppText>
                <AppText weight="bold">{nextExerciseLabel}</AppText>
              </View>
            ) : null}
          </View>

          <View style={styles.countdownZone}>
            <Animated.View style={[styles.glow, { transform: [{ scale: glow }] }]} />
            <Animated.View style={[styles.countdownWrap, { transform: [{ scale }] }]}> 
              <AppText variant="display" weight="bold" style={styles.countdown}>
                {seconds}
              </AppText>
              <AppText variant="label" color={colors.textMuted}>
                seconds
              </AppText>
            </Animated.View>
          </View>

          <View style={styles.actions}>
            <Button label="+10 Seconds" onPress={onAddTime} variant="secondary" />
            <Button label="Skip Rest" onPress={onSkip} variant="ghost" />
          </View>
        </LinearGradient>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    padding: spacing.md
  },
  card: {
    flex: 1,
    borderRadius: radii.xl,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xxl,
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: colors.border
  },
  top: {
    alignItems: "center",
    gap: spacing.md
  },
  iconWrap: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.accentSoft
  },
  nextPill: {
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.lg,
    backgroundColor: "rgba(255, 255, 255, 0.04)"
  },
  countdownZone: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  glow: {
    position: "absolute",
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: colors.accentSoft
  },
  countdownWrap: {
    width: 232,
    height: 232,
    borderRadius: 116,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: colors.accentGlow,
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.22,
    shadowRadius: 36,
    elevation: 14
  },
  countdown: {
    fontSize: 82,
    lineHeight: 88
  },
  actions: {
    width: "100%",
    gap: spacing.sm
  },
  center: {
    textAlign: "center"
  }
});
