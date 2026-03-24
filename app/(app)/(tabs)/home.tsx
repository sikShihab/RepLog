import { router } from "expo-router";
import { useRef } from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { AppText } from "@/components/ui/AppText";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { Screen } from "@/components/ui/Screen";
import { WorkoutHeroCard } from "@/components/workout/WorkoutHeroCard";
import { StreakCard } from "@/components/workout/StreakCard";
import { motivationalLines, workoutTaglines } from "@/constants/copy";
import { workoutPlans } from "@/constants/plans";
import { useApp } from "@/hooks/useApp";
import { colors, spacing } from "@/theme";
import { getGreeting, getWorkoutOfTheDay } from "@/utils/date";
import { calculateStreak } from "@/utils/progress";

export default function HomeScreen() {
  const { profile, workoutHistory, activeWorkout, startWorkout } = useApp();
  const headline = useRef(
    motivationalLines[Math.floor(Math.random() * motivationalLines.length)]
  ).current;

  const todayPlanType = activeWorkout?.planType ?? getWorkoutOfTheDay();
  const todayPlan = workoutPlans.find((item) => item.type === todayPlanType) ?? workoutPlans[0];
  const streak = calculateStreak(workoutHistory);

  if (!profile) {
    return (
      <Screen>
        <SkeletonBlock height={120} />
        <SkeletonBlock height={180} />
        <SkeletonBlock height={240} />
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
      <LinearGradient
        colors={["rgba(255,255,255,0.03)", "rgba(11,11,15,0)"]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.backgroundGlow}
        pointerEvents="none"
      />

      <View style={styles.header}>
        <AppText variant="display" weight="bold">
          {getGreeting()}, {profile.name.split(" ")[0]}
        </AppText>
        <AppText color={colors.textMuted}>{headline}</AppText>
      </View>

      <StreakCard streak={streak} message="Start today to build your streak" />

      <WorkoutHeroCard
        title={todayPlan.type}
        duration={todayPlan.durationMinutes}
        exercises={todayPlan.exercises.length}
        subtitle={workoutTaglines[todayPlan.type]}
        buttonLabel={activeWorkout ? "Resume Workout" : "Start Workout"}
        onPress={handleStart}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  backgroundGlow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 220
  },
  header: {
    gap: spacing.md,
    paddingTop: spacing.md
  }
});
