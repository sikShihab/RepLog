import { router } from "expo-router";
import { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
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
import { colors, spacing } from "@/theme";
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
      duration: 320,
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
        <SkeletonBlock height={112} />
        <SkeletonBlock height={172} />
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
        colors={["rgba(53, 214, 255, 0.08)", "rgba(11,11,15,0)"]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.backgroundGlow}
        pointerEvents="none"
      />

      <Animated.View
        style={[
          styles.content,
          {
            opacity: entry,
            transform: [
              {
                translateY: entry.interpolate({
                  inputRange: [0, 1],
                  outputRange: [12, 0]
                })
              }
            ]
          }
        ]}
      >
        <View style={styles.header}>
          <AppText variant="display" weight="bold">
            {getGreeting()}, {profile.name.split(" ")[0]}
          </AppText>
          <AppText color={colors.textMuted}>
            {activeWorkout ? "Your workout is ready to resume. Pick up right where you left off." : headline}
          </AppText>
        </View>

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
          <Card style={styles.miniStat}>
            <View style={styles.miniIcon}>
              <Ionicons color={colors.accent} name="barbell-outline" size={18} />
            </View>
            <AppText variant="title" weight="bold">
              {stats.totalWorkouts}
            </AppText>
            <AppText variant="caption" color={colors.textMuted}>
              Workouts Logged
            </AppText>
          </Card>
          <Card style={styles.miniStat}>
            <View style={styles.miniIcon}>
              <Ionicons color={colors.warning} name="flash-outline" size={18} />
            </View>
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
  backgroundGlow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 220
  },
  content: {
    gap: spacing.md
  },
  header: {
    gap: spacing.sm,
    paddingTop: spacing.sm
  },
  statsRow: {
    flexDirection: "row",
    gap: spacing.sm
  },
  miniStat: {
    flex: 1,
    gap: spacing.sm
  },
  miniIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.cardAlt,
    alignItems: "center",
    justifyContent: "center"
  }
});
