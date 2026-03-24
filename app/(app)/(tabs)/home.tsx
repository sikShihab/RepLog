import { router } from "expo-router";
import { useRef } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { Screen } from "@/components/ui/Screen";
import { WorkoutHeroCard } from "@/components/workout/WorkoutHeroCard";
import { StreakCard } from "@/components/workout/StreakCard";
import { motivationalLines, workoutTaglines } from "@/constants/copy";
import { workoutPlans } from "@/constants/plans";
import { useApp } from "@/hooks/useApp";
import { colors, spacing } from "@/theme";
import { getGreeting, getWorkoutOfTheDay } from "@/utils/date";
import { calculateStreak, getLatestInsight } from "@/utils/progress";

export default function HomeScreen() {
  const { profile, workoutHistory, activeWorkout, startWorkout } = useApp();
  const headline = useRef(
    motivationalLines[Math.floor(Math.random() * motivationalLines.length)]
  ).current;

  const todayPlanType = activeWorkout?.planType ?? getWorkoutOfTheDay();
  const todayPlan = workoutPlans.find((item) => item.type === todayPlanType) ?? workoutPlans[0];
  const insight = getLatestInsight(workoutHistory);
  const streak = calculateStreak(workoutHistory);

  if (!profile) {
    return (
      <Screen>
        <SkeletonBlock height={180} />
        <SkeletonBlock height={220} />
        <SkeletonBlock height={140} />
      </Screen>
    );
  }

  const handleStart = async () => {
    if (!activeWorkout) {
      await startWorkout(todayPlan.type);
    }

    router.push("/(app)/(tabs)/workout");
  };

  return (
    <Screen>
      <View style={styles.header}>
        <AppText variant="display" weight="bold">
          {getGreeting()}, {profile.name.split(" ")[0]}
        </AppText>
        <AppText color={colors.textMuted}>{headline}</AppText>
      </View>

      <StreakCard
        streak={streak}
        message="Consistency wins. Every logged day keeps your momentum alive."
      />

      <WorkoutHeroCard
        title={todayPlan.type}
        duration={todayPlan.durationMinutes}
        exercises={todayPlan.exercises.length}
        subtitle={workoutTaglines[todayPlan.type]}
        buttonLabel={activeWorkout ? "Resume Workout" : "Start Workout"}
        onPress={handleStart}
      />

      <Card style={styles.insightCard}>
        <View style={styles.kicker}>
          <AppText variant="caption" weight="bold" color={colors.accent}>
            TODAY'S COACHING
          </AppText>
          <AppText weight="bold" color={insight.tone === "positive" ? colors.success : colors.warning}>
            {insight.title}
          </AppText>
        </View>
        <AppText color={colors.textMuted}>{insight.body}</AppText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.md
  },
  insightCard: {
    gap: spacing.md
  },
  kicker: {
    gap: spacing.md
  }
});
