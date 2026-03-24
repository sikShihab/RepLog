import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { Screen } from "@/components/ui/Screen";
import { WorkoutHeroCard } from "@/components/workout/WorkoutHeroCard";
import { StreakCard } from "@/components/workout/StreakCard";
import { motivationalLines, workoutTaglines } from "@/constants/copy";
import { workoutPlans } from "@/constants/plans";
import { useApp } from "@/hooks/useApp";
import { colors, gradients, radii, spacing } from "@/theme";
import { getGreeting, getWorkoutOfTheDay } from "@/utils/date";
import { buildProgressStats, calculateStreak } from "@/utils/progress";

export default function HomeScreen() {
  const { profile, workoutHistory, activeWorkout, startWorkout } = useApp();
  const headline = useRef(
    motivationalLines[Math.floor(Math.random() * motivationalLines.length)]
  ).current;
  const entry = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(entry, {
      toValue: 1,
      duration: 340,
      useNativeDriver: true
    }).start();
  }, [entry]);

  const todayPlanType = activeWorkout?.planType ?? getWorkoutOfTheDay();
  const todayPlan = workoutPlans.find((item) => item.type === todayPlanType) ?? workoutPlans[0];
  const streak = calculateStreak(workoutHistory);
  const stats = buildProgressStats(workoutHistory);

  if (!profile) {
    return (
      <Screen>
        <SkeletonBlock height={128} />
        <SkeletonBlock height={188} />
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
      <LinearGradient colors={gradients.accentHalo} style={styles.heroGlow} pointerEvents="none" />

      <Animated.View
        style={[
          styles.content,
          {
            opacity: entry,
            transform: [
              {
                translateY: entry.interpolate({
                  inputRange: [0, 1],
                  outputRange: [14, 0]
                })
              }
            ]
          }
        ]}
      >
        <Card style={styles.headerShell} tone="accent">
          <View style={styles.header}>
            <View style={styles.headerCopy}>
              <AppText variant="display" weight="bold">
                {getGreeting()}, {profile.name.split(" ")[0]}
              </AppText>
              <AppText color={colors.textMuted}>
                {activeWorkout ? "Your workout is ready to resume. Pick up right where you left off." : headline}
              </AppText>
            </View>
            <LinearGradient colors={gradients.buttonSoft} style={styles.headerIconWrap}>
              <Ionicons color={colors.accent} name="sparkles-outline" size={22} />
            </LinearGradient>
          </View>
        </Card>

        <StreakCard
          streak={streak}
          message={streak > 0 ? "Consistency wins. Keep the streak alive today." : "Start today to build your streak"}
        />

        <WorkoutHeroCard
          title={todayPlan.type}
          duration={todayPlan.durationMinutes}
          exercises={todayPlan.exercises.length}
          subtitle={workoutTaglines[todayPlan.type]}
          buttonLabel={activeWorkout ? "Resume Workout" : "Start Workout"}
          onPress={handleStart}
        />

        <View style={styles.statsRow}>
          <Card style={styles.miniStat} tone="raised">
            <LinearGradient colors={gradients.buttonSoft} style={styles.miniIcon}>
              <Ionicons color={colors.accent} name="barbell-outline" size={18} />
            </LinearGradient>
            <AppText variant="title" weight="bold">
              {stats.totalWorkouts}
            </AppText>
            <AppText variant="caption" color={colors.textMuted}>
              Workouts Logged
            </AppText>
          </Card>
          <Card style={styles.miniStat} tone="raised">
            <LinearGradient colors={["rgba(255,184,77,0.24)", "rgba(255,184,77,0.08)"]} style={styles.miniIcon}>
              <Ionicons color={colors.warning} name="flash-outline" size={18} />
            </LinearGradient>
            <AppText variant="title" weight="bold">
              {Math.round(stats.totalVolume)}
            </AppText>
            <AppText variant="caption" color={colors.textMuted}>
              Total Volume
            </AppText>
          </Card>
        </View>
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroGlow: {
    position: "absolute",
    top: -140,
    right: -80,
    width: 360,
    height: 360,
    borderRadius: 180
  },
  content: {
    gap: spacing.md
  },
  headerShell: {
    paddingTop: spacing.md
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
  headerIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border
  },
  statsRow: {
    flexDirection: "row",
    gap: spacing.sm
  },
  miniStat: {
    flex: 1,
    gap: spacing.sm,
    minHeight: 152
  },
  miniIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border
  }
});
