import { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { colors, gradients, radii, shadows } from "@/theme";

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
    <LinearGradient colors={gradients.card} style={styles.track}>
      <View style={styles.trackInner}>
        <Animated.View style={[styles.fillWrap, { width }]}> 
          <LinearGradient colors={gradients.button} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.fill}>
            <LinearGradient colors={gradients.glassHighlight} style={styles.highlight} pointerEvents="none" />
          </LinearGradient>
        </Animated.View>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  track: {
    height: 14,
    borderRadius: radii.pill,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border
  },
  trackInner: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.04)"
  },
  fillWrap: {
    height: "100%"
  },
  fill: {
    height: "100%",
    borderRadius: radii.pill,
    overflow: "hidden",
    ...shadows.glow
  },
  highlight: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 8
  }
});
