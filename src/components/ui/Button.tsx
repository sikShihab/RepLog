import { ReactNode, useRef } from "react";
import { Animated, Pressable, StyleProp, StyleSheet, ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { colors, radii, spacing } from "@/theme";
import { AppText } from "@/components/ui/AppText";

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
      bounciness: 6
    }).start();
  };

  const content = (
    <Animated.View
      style={[styles.wrapper, { transform: [{ scale }] }, style, disabled && styles.disabled]}
    >
      {variant === "primary" ? (
        <LinearGradient
          colors={["#35D6FF", "#1492FF"]}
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
  );

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => animateTo(0.97)}
      onPressOut={() => animateTo(1)}
    >
      {content}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: radii.md,
    overflow: "hidden"
  },
  primary: {
    minHeight: 56,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: spacing.md,
    paddingHorizontal: spacing.lg
  },
  secondary: {
    minHeight: 56,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.cardAlt,
    borderWidth: 1,
    borderColor: colors.border
  },
  ghost: {
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderColor: colors.border
  },
  disabled: {
    opacity: 0.45
  }
});
