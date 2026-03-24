import { ReactNode, useRef } from "react";
import { Animated, Pressable, StyleProp, StyleSheet, ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { AppText } from "@/components/ui/AppText";
import { colors, gradients, radii, shadows, spacing } from "@/theme";

type Variant = "primary" | "secondary" | "ghost";

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}

export const Button = ({
  label,
  onPress,
  variant = "primary",
  icon,
  style,
  disabled = false
}: ButtonProps) => {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  const animateTo = (nextScale: number, nextOpacity: number) => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: nextScale,
        useNativeDriver: true,
        speed: 28,
        bounciness: 5
      }),
      Animated.timing(opacity, {
        toValue: nextOpacity,
        duration: 140,
        useNativeDriver: true
      })
    ]).start();
  };

  const content = (
    <Animated.View style={[styles.wrapper, { transform: [{ scale }], opacity }, disabled && styles.disabled]}>
      {variant === "primary" ? (
        <LinearGradient colors={gradients.button} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.primary}>
          <LinearGradient colors={gradients.glassHighlight} style={styles.highlight} pointerEvents="none" />
          {icon}
          <AppText variant="label" weight="bold" color={colors.background}>
            {label}
          </AppText>
        </LinearGradient>
      ) : (
        <LinearGradient
          colors={variant === "secondary" ? gradients.cardRaised : gradients.buttonSoft}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.secondary, variant === "ghost" && styles.ghost]}
        >
          {icon}
          <AppText variant="label" weight="bold" color={variant === "ghost" ? colors.textMuted : colors.text}>
            {label}
          </AppText>
        </LinearGradient>
      )}
    </Animated.View>
  );

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => animateTo(0.97, 0.92)}
      onPressOut={() => animateTo(1, 1)}
      style={style}
    >
      {content}
    </Pressable>
  );
};

const base = {
  minHeight: 60,
  borderRadius: radii.md,
  alignItems: "center" as const,
  justifyContent: "center" as const,
  flexDirection: "row" as const,
  gap: spacing.sm,
  paddingHorizontal: spacing.md,
  overflow: "hidden" as const
};

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: radii.md
  },
  primary: {
    ...base,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    ...shadows.glow
  },
  secondary: {
    ...base,
    borderWidth: 1,
    borderColor: colors.border
  },
  ghost: {
    backgroundColor: "transparent"
  },
  highlight: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 34
  },
  disabled: {
    opacity: 0.48
  }
});
