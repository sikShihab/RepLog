import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { ProgressChart } from "@/components/charts/ProgressChart";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Screen } from "@/components/ui/Screen";
import { StatChip } from "@/components/ui/StatChip";
import { useApp } from "@/hooks/useApp";
import { colors, gradients, radii, spacing } from "@/theme";
import { formatLongDate } from "@/utils/date";
import { buildProgressStats, buildWeightProgression, calculateStreak } from "@/utils/progress";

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
  const streak = calculateStreak(workoutHistory);
  const highlightedExercise = workoutHistory[0]?.exercises[0]?.exerciseName;
  const chartData = buildWeightProgression(workoutHistory, highlightedExercise);

  return (
    <Screen>
      <Card style={styles.headerShell} tone="accent">
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <AppText variant="display" weight="bold">
              Progress
            </AppText>
            <AppText color={colors.textMuted}>
              You&apos;re getting stronger. Keep showing up and let the numbers compound.
            </AppText>
          </View>
          <LinearGradient colors={gradients.buttonSoft} style={styles.headerIcon}>
            <Ionicons color={colors.accent} name="trending-up-outline" size={22} />
          </LinearGradient>
        </View>
      </Card>

      <View style={styles.statsGrid}>
        <StatChip
          label="Current Streak"
          value={String(streak)}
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

      <Card style={styles.volumeCard} tone="accent" glow>
        <LinearGradient colors={gradients.accentHalo} style={styles.volumeGlow} pointerEvents="none" />
        <View style={styles.volumeHeader}>
          <LinearGradient colors={gradients.buttonSoft} style={styles.volumeIconWrap}>
            <Ionicons color={colors.accent} name="pulse-outline" size={20} />
          </LinearGradient>
          <View style={styles.volumeCopy}>
            <AppText variant="caption" color={colors.textMuted}>
              Total Volume
            </AppText>
            <AppText variant="display" weight="bold">
              {stats.totalVolume.toFixed(0)} kg
            </AppText>
          </View>
        </View>
        <AppText color={colors.textMuted}>
          Every logged set compounds here. Clean effort turns into visible momentum.
        </AppText>
      </Card>

      <ProgressChart data={chartData} />

      <View style={styles.historySection}>
        <AppText variant="title" weight="bold">
          Recent Workouts
        </AppText>
        {workoutHistory.map((workout) => (
          <Card key={workout.id} style={styles.historyCard} tone="raised">
            <View style={styles.historyMeta}>
              <AppText variant="section" weight="bold">
                {workout.planType} Day
              </AppText>
              <AppText color={colors.textMuted}>{formatLongDate(workout.date)}</AppText>
            </View>
            <LinearGradient colors={gradients.buttonSoft} style={styles.historyPill}>
              <Ionicons color={colors.accent} name="barbell-outline" size={16} />
              <AppText weight="bold" color={colors.accent}>
                {workout.totalVolume.toFixed(0)} kg
              </AppText>
            </LinearGradient>
          </Card>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerShell: {
    overflow: "hidden"
  },
  header: {
    flexDirection: "row",
    gap: spacing.md,
    alignItems: "flex-start"
  },
  headerCopy: {
    flex: 1,
    gap: spacing.sm
  },
  headerIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border
  },
  statsGrid: {
    flexDirection: "row",
    gap: spacing.sm
  },
  volumeCard: {
    gap: spacing.sm,
    overflow: "hidden"
  },
  volumeGlow: {
    position: "absolute",
    top: -70,
    right: -50,
    width: 220,
    height: 220,
    borderRadius: 110
  },
  volumeHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm
  },
  volumeIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border
  },
  volumeCopy: {
    flex: 1,
    gap: 4
  },
  historySection: {
    gap: spacing.md
  },
  historyCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm
  },
  historyMeta: {
    flex: 1,
    gap: spacing.xs
  },
  historyPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden"
  }
});
