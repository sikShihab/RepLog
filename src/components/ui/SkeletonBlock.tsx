import { useEffect, useRef } from "react";
import { Animated, StyleProp, StyleSheet, ViewStyle } from "react-native";

import { colors, radii } from "@/theme";

interface SkeletonBlockProps {
  height: number;
  style?: StyleProp<ViewStyle>;
}

export const SkeletonBlock = ({ height, style }: SkeletonBlockProps) => {
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.85, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 700, useNativeDriver: true })
      ])
    ).start();
  }, [opacity]);

  return <Animated.View style={[styles.block, { height, opacity }, style]} />;
};

const styles = StyleSheet.create({
  block: {
    borderRadius: radii.md,
    backgroundColor: colors.surfaceRaisedTop
  }
});

