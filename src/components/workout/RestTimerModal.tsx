import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef } from "react";
import { Animated, Modal, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { colors, spacing } from "@/theme";

interface RestTimerModalProps {
  visible: boolean;
  seconds: number;
  onSkip: () => void;
  onAddTime: () => void;
}

export const RestTimerModal = ({
  visible,
  seconds,
  onSkip,
  onAddTime
}: RestTimerModalProps) => {
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!visible) {
      return;
    }

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.06,
          duration: 900,
          useNativeDriver: true
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true
        })
      ])
    );

    animation.start();

    return () => animation.stop();
  }, [scale, visible]);

  return (
    <Modal animationType="fade" transparent visible={visible}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.top}>
            <View style={styles.iconWrap}>
              <Ionicons color={colors.accent} name="timer-outline" size={28} />
            </View>
            <AppText variant="title" weight="bold" style={styles.center}>
              Rest Timer
            </AppText>
            <AppText color={colors.textMuted} style={styles.center}>
              Reset, breathe, and get ready for the next clean set.
            </AppText>
          </View>

          <Animated.View style={[styles.countdownWrap, { transform: [{ scale }] }]}>
            <AppText variant="display" weight="bold" style={styles.countdown}>
              {seconds}
            </AppText>
            <AppText variant="label" color={colors.textMuted}>
              seconds
            </AppText>
          </Animated.View>

          <View style={styles.actions}>
            <Button label="+10 Seconds" onPress={onAddTime} variant="secondary" />
            <Button label="Skip Rest" onPress={onSkip} variant="ghost" />
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: "center",
    padding: spacing.lg
  },
  card: {
    flex: 1,
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.xxl
  },
  top: {
    alignItems: "center",
    gap: spacing.lg
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.accentSoft
  },
  countdownWrap: {
    width: 220,
    height: 220,
    borderRadius: 110,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(53, 214, 255, 0.28)",
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.26,
    shadowRadius: 36,
    elevation: 14
  },
  countdown: {
    fontSize: 72,
    lineHeight: 78
  },
  actions: {
    width: "100%",
    gap: spacing.md
  },
  center: {
    textAlign: "center"
  }
});
