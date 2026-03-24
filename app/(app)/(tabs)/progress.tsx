import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";

import { ProgressChart } from "@/components/charts/ProgressChart";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Screen } from "@/components/ui/Screen";
import { StatChip } from "@/components/ui/StatChip";
import { useApp } from "@/hooks/useApp";
import { colors, spacing } from "@/theme";
import { formatLongDate } from "@/utils/date";
import { buildProgressStats, buildWeightProgression } from "@/utils/progress";

export default function ProgressScreen() {
  const { workoutHistory } = useApp();

  if (!workoutHistory.length) {
    return (
      <Screen>
        <EmptyState
          title="Start your first workout to unlock progress"
          body="Log one clean session and SetLog will start tracking your volume, streak, and strength trend."
          actionLabel="Start Workout"
          onAction={() => router.push("/(app)/(tabs)/workout")}
        />
      </Screen>
    );
  }

  const stats = buildProgressStats(workoutHistory);
  const highlightedExercise = workoutHistory[0]?.exercises[0]?.exerciseName;
  const chartData = buildWeightProgression(workoutHistory, highlightedExercise);

  return (
    <Screen>
      <View style={styles.header}>
        <AppText variant="display" weight="bold">
          Progress
        </AppText>
        <AppText color={colors.textMuted}>
          You're getting stronger. Keep showing up and let the numbers compound.
        </AppText>
      </View>

      <View style={styles.statsRow}>
        <StatChip
          label="Total Workouts"
          value={String(stats.totalWorkouts)}
          tone="warning"
          icon={<Ionicons color={colors.warning} name="flame" size={20} />}
        />
        <StatChip
          label="Personal Records"
          value={String(stats.personalRecords)}
          tone="success"
          icon={<Ionicons color={colors.success} name="trophy" size={20} />}
        />
      </View>
      <StatChip
        label="Total Volume"
        value={`${stats.totalVolume.toFixed(0)} kg`}
        tone="accent"
        icon={<Ionicons color={colors.accent} name="barbell" size={20} />}
      />

      <ProgressChart data={chartData} />

      <View style={styles.historySection}>
        <AppText variant="title" weight="bold">
          Recent Workouts
        </AppText>
        {workoutHistory.map((workout) => (
          <Card key={workout.id} style={styles.historyCard}>
            <View style={styles.historyMeta}>
              <AppText weight="bold">{workout.planType} Day</AppText>
              <AppText color={colors.textMuted}>{formatLongDate(workout.date)}</AppText>
            </View>
            <View style={styles.historyPill}>
              <Ionicons color={colors.accent} name="trending-up" size={16} />
              <AppText weight="bold" color={colors.accent}>
                {workout.totalVolume.toFixed(0)} kg
              </AppText>
            </View>
          </Card>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.md
  },
  statsRow: {
    flexDirection: "row",
    gap: spacing.md
  },
  historySection: {
    gap: spacing.lg
  },
  historyCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  historyMeta: {
    flex: 1,
    gap: spacing.md
  },
  historyPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: 999,
    backgroundColor: colors.cardAlt
  }
});
