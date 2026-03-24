import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef } from "react";
import { Animated, Modal, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { colors, gradients, radii, spacing } from "@/theme";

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
        <LinearGradient colors={gradients.background} style={styles.card}>
          <LinearGradient colors={gradients.accentHalo} style={styles.orb} pointerEvents="none" />
          <View style={styles.top}>
            <LinearGradient colors={gradients.buttonSoft} style={styles.iconWrap}>
              <Ionicons color={colors.accent} name="timer-outline" size={30} />
            </LinearGradient>
            <AppText variant="display" weight="bold" style={styles.center}>
              Rest
            </AppText>
            <AppText color={colors.textMuted} style={styles.center}>
              Reset, breathe, and get ready for the next clean set.
            </AppText>
            {nextExerciseLabel ? (
              <LinearGradient colors={gradients.cardRaised} style={styles.nextPill}>
                <AppText variant="caption" weight="bold" color={colors.accent}>
                  NEXT UP
                </AppText>
                <AppText weight="bold">{nextExerciseLabel}</AppText>
              </LinearGradient>
            ) : null}
          </View>

          <View style={styles.countdownZone}>
            <Animated.View style={[styles.glow, { transform: [{ scale: glow }] }]} />
            <Animated.View style={[styles.countdownWrap, { transform: [{ scale }] }]}> 
              <LinearGradient colors={gradients.cardRaised} style={styles.countdownShell}>
                <AppText variant="display" weight="bold" style={styles.countdown}>
                  {seconds}
                </AppText>
                <AppText variant="label" color={colors.textMuted}>
                  seconds
                </AppText>
              </LinearGradient>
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
    borderColor: colors.border,
    overflow: "hidden"
  },
  orb: {
    position: "absolute",
    top: -120,
    left: -40,
    width: 320,
    height: 320,
    borderRadius: 160
  },
  top: {
    alignItems: "center",
    gap: spacing.md
  },
  iconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border
  },
  nextPill: {
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden"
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
    width: 236,
    height: 236,
    borderRadius: 118,
    padding: 1,
    backgroundColor: colors.accentGlow
  },
  countdownShell: {
    flex: 1,
    borderRadius: 117,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden"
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
