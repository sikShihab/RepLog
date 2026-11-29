import { Dumbbell, Sparkles, Zap } from "lucide-react";
import { useState } from "react";

import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { StreakCard } from "@/components/workout/StreakCard";
import { WorkoutHeroCard } from "@/components/workout/WorkoutHeroCard";
import { motivationalLines, workoutTaglines } from "@/constants/copy";
import { workoutPlans } from "@/constants/plans";
import { useApp } from "@/hooks/useApp";
import { getGreeting, getWorkoutOfTheDay } from "@/utils/date";
import { buildProgressStats, calculateStreak } from "@/utils/progress";

interface HomePageProps {
  onGoToWorkout: () => void;
}

export const HomePage = ({ onGoToWorkout }: HomePageProps) => {
  const { profile, workoutHistory, activeWorkout, startWorkout } = useApp();
  const [headline] = useState(
    () => motivationalLines[Math.floor(Math.random() * motivationalLines.length)]
  );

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
    onGoToWorkout();
  };

  return (
    <Screen>
      <div
        className="halo-orb"
        style={{ top: -140, right: -80, width: 360, height: 360 }}
        aria-hidden="true"
      />

      <div className="anim-entry" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <Card tone="accent" style={{ paddingTop: 22 }}>
          <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
              <AppText as="h1" variant="display" weight="bold">
                {getGreeting()}, {profile.name.split(" ")[0]}
              </AppText>
              <AppText color="var(--text-muted)">
                {activeWorkout
                  ? "Your workout is ready to resume. Pick up right where you left off."
                  : headline}
              </AppText>
            </div>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: 26,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid var(--border)",
                flexShrink: 0,
                background: "linear-gradient(135deg, rgba(56, 189, 248, 0.22), rgba(59, 130, 246, 0.12))"
              }}
            >
              <Sparkles size={22} color="var(--accent)" />
            </div>
          </div>
        </Card>

        <StreakCard
          streak={streak}
          message={
            streak > 0
              ? "Consistency wins. Keep the streak alive today."
              : "Start today to build your streak"
          }
        />

        <WorkoutHeroCard
          title={todayPlan.type}
          duration={todayPlan.durationMinutes}
          exercises={todayPlan.exercises.length}
          subtitle={workoutTaglines[todayPlan.type]}
          buttonLabel={activeWorkout ? "Resume Workout" : "Start Workout"}
          onPress={handleStart}
        />

        <div style={{ display: "flex", gap: 16 }}>
          <Card tone="raised" style={{ flex: 1, gap: 12, minHeight: 152 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid var(--border)",
                background: "linear-gradient(135deg, rgba(56, 189, 248, 0.22), rgba(59, 130, 246, 0.12))"
              }}
            >
              <Dumbbell size={18} color="var(--accent)" />
            </div>
            <AppText variant="title" weight="bold">
              {stats.totalWorkouts}
            </AppText>
            <AppText variant="caption" color="var(--text-muted)">
              Workouts Logged
            </AppText>
          </Card>

          <Card tone="raised" style={{ flex: 1, gap: 12, minHeight: 152 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid var(--border)",
                background: "linear-gradient(135deg, rgba(255,184,77,0.24), rgba(255,184,77,0.08))"
              }}
            >
              <Zap size={18} color="var(--warning)" />
            </div>
            <AppText variant="title" weight="bold">
              {Math.round(stats.totalVolume)}
            </AppText>
            <AppText variant="caption" color="var(--text-muted)">
              Total Volume
            </AppText>
          </Card>
        </div>
      </div>
    </Screen>
  );
};
