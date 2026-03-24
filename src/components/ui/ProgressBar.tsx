import { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { colors, radii, shadows } from "@/theme";

interface ProgressBarProps {
  progress: number;
}

export const ProgressBar = ({ progress }: ProgressBarProps) => {
  const animatedProgress = useRef(new Animated.Value(0)).current;
  const clamped = Math.max(0, Math.min(progress, 1));

  useEffect(() => {
    Animated.timing(animatedProgress, {
      toValue: clamped,
      duration: 360,
      useNativeDriver: false
    }).start();
  }, [animatedProgress, clamped]);

  const width = animatedProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"]
  });

  return (
    <View style={styles.track}>
      <Animated.View style={[styles.fillWrap, { width }]}> 
        <LinearGradient
          colors={[colors.accent, colors.accentStrong]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.fill}
        />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    height: 12,
    borderRadius: radii.pill,
    backgroundColor: colors.cardAlt,
    overflow: "hidden"
  },
  fillWrap: {
    height: "100%"
  },
  fill: {
    height: "100%",
    borderRadius: radii.pill,
    ...shadows.glow
  }
});
