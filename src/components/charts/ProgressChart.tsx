import { Dimensions, StyleSheet, View } from "react-native";
import { LineChart } from "react-native-gifted-charts";

import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProgressPoint } from "@/types";
import { colors, spacing } from "@/theme";

interface ProgressChartProps {
  data: ProgressPoint[];
}

const chartWidth = Dimensions.get("window").width - spacing.md * 2 - 40;

export const ProgressChart = ({ data }: ProgressChartProps) => {
  if (!data.length) {
    return (
      <Card>
        <EmptyState
          title="Start your first workout to unlock progress"
          body="Your strength trend will appear here once you log a session."
        />
      </Card>
    );
  }

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <AppText variant="title" weight="bold">
          Weight Progression
        </AppText>
        <AppText variant="caption" color={colors.textMuted}>
          Smooth, simple, and focused on your top set trend.
        </AppText>
      </View>
      <LineChart
        areaChart
        curved
        color={colors.accent}
        startFillColor="rgba(53, 214, 255, 0.18)"
        endFillColor="rgba(53, 214, 255, 0.01)"
        data={data}
        width={chartWidth}
        thickness={3}
        noOfSections={3}
        maxValue={Math.max(...data.map((entry) => entry.value), 10) + 5}
        hideRules
        yAxisColor="transparent"
        xAxisColor={colors.border}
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
    gap: spacing.md
  },
  header: {
    gap: spacing.sm
  }
});
