import { ReactNode, useRef } from "react";
import { Animated, Pressable, StyleProp, StyleSheet, ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { AppText } from "@/components/ui/AppText";
import { colors, radii, shadows, spacing } from "@/theme";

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

  const animateTo = (value: number) => {
    Animated.spring(scale, {
      toValue: value,
      useNativeDriver: true,
      speed: 28,
      bounciness: 5
    }).start();
  };

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => animateTo(0.97)}
      onPressOut={() => animateTo(1)}
      style={style}
    >
      <Animated.View style={[styles.wrapper, { transform: [{ scale }] }, disabled && styles.disabled]}>
        {variant === "primary" ? (
          <LinearGradient
            colors={[colors.accent, colors.accentStrong]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.primary}
          >
            {icon}
            <AppText variant="label" weight="bold" color={colors.background}>
              {label}
            </AppText>
          </LinearGradient>
        ) : (
          <Animated.View style={[styles.secondary, variant === "ghost" && styles.ghost]}>
            {icon}
            <AppText
              variant="label"
              weight="bold"
              color={variant === "ghost" ? colors.textMuted : colors.text}
            >
              {label}
            </AppText>
          </Animated.View>
        )}
      </Animated.View>
    </Pressable>
  );
};

const base = {
  minHeight: 58,
  borderRadius: radii.md,
  alignItems: "center" as const,
  justifyContent: "center" as const,
  flexDirection: "row" as const,
  gap: spacing.sm,
  paddingHorizontal: spacing.md
};

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: radii.md,
    overflow: "hidden"
  },
  primary: {
    ...base,
    ...shadows.glow
  },
  secondary: {
    ...base,
    backgroundColor: colors.cardAlt,
    borderWidth: 1,
    borderColor: colors.border
  },
  ghost: {
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderColor: "rgba(255, 255, 255, 0.04)"
  },
  disabled: {
    opacity: 0.48
  }
});
