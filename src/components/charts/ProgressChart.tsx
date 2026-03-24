import { Dimensions, StyleSheet, View } from "react-native";
import { LineChart } from "react-native-gifted-charts";
import { LinearGradient } from "expo-linear-gradient";

import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProgressPoint } from "@/types";
import { colors, radii, spacing } from "@/theme";

interface ProgressChartProps {
  data: ProgressPoint[];
}

const chartWidth = Dimensions.get("window").width - spacing.md * 2 - 40;

export const ProgressChart = ({ data }: ProgressChartProps) => {
  if (!data.length) {
    return (
      <Card tone="raised">
        <EmptyState
          title="Start your first workout to unlock progress"
          body="Your strength trend will appear here once you log a session."
        />
      </Card>
    );
  }

  return (
    <Card style={styles.card} tone="raised">
      <LinearGradient colors={["rgba(56, 189, 248, 0.16)", "rgba(59, 130, 246, 0.03)"]} style={styles.glow} pointerEvents="none" />
      <View style={styles.header}>
        <AppText variant="title" weight="bold">
          Weight Progression
        </AppText>
        <AppText variant="caption" color={colors.textMuted}>
          Smooth, minimal, and focused on strength trend.
        </AppText>
      </View>
      <LineChart
        areaChart
        curved
        color={colors.accent}
        startFillColor="rgba(56, 189, 248, 0.20)"
        endFillColor="rgba(59, 130, 246, 0.02)"
        data={data}
        width={chartWidth}
        thickness={3}
        noOfSections={3}
        maxValue={Math.max(...data.map((entry) => entry.value), 10) + 5}
        hideRules
        yAxisColor="transparent"
        xAxisColor="rgba(255,255,255,0.08)"
        yAxisTextStyle={{ color: colors.textFaint, fontFamily: "Manrope_500Medium" }}
        xAxisLabelTextStyle={{ color: colors.textMuted, fontFamily: "Manrope_500Medium" }}
        hideDataPoints
        isAnimated
        animationDuration={700}
        initialSpacing={0}
        endSpacing={0}
      />
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    overflow: "hidden"
  },
  glow: {
    position: "absolute",
    top: -60,
    right: -30,
    width: 200,
    height: 200,
    borderRadius: 100
  },
  header: {
    gap: spacing.sm
  }
});
