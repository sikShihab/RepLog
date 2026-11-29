import { Activity, Dumbbell, Flame, TrendingUp, Trophy } from "lucide-react";

import { ProgressChart } from "@/components/charts/ProgressChart";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Screen } from "@/components/ui/Screen";
import { StatChip } from "@/components/ui/StatChip";
import { useApp } from "@/hooks/useApp";
import { formatLongDate } from "@/utils/date";
import { buildProgressStats, buildWeightProgression, calculateStreak } from "@/utils/progress";

interface ProgressPageProps {
  onGoToWorkout: () => void;
}

export const ProgressPage = ({ onGoToWorkout }: ProgressPageProps) => {
  const { workoutHistory } = useApp();

  if (!workoutHistory.length) {
    return (
      <Screen>
        <EmptyState
          title="Start your first workout to unlock progress"
          body="Log one clean session and SetLog will start tracking your volume, streak, and strength trend."
          actionLabel="Start Workout"
          onAction={onGoToWorkout}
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
      <Card tone="accent">
        <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
            <AppText as="h1" variant="display" weight="bold">
              Progress
            </AppText>
            <AppText color="var(--text-muted)">
              You&apos;re getting stronger. Keep showing up and let the numbers compound.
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
            <TrendingUp size={22} color="var(--accent)" />
          </div>
        </div>
      </Card>

      <div style={{ display: "flex", gap: 16 }}>
        <StatChip
          label="Current Streak"
          value={String(streak)}
          tone="warning"
          icon={<Flame size={20} color="var(--warning)" />}
        />
        <StatChip
          label="Personal Records"
          value={String(stats.personalRecords)}
          tone="success"
          icon={<Trophy size={20} color="var(--success)" />}
        />
      </div>

      <Card tone="accent" glow style={{ gap: 14 }}>
        <div
          className="halo-orb"
          style={{ top: -70, right: -50, width: 220, height: 220 }}
          aria-hidden="true"
        />
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 26,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px solid var(--border)",
              background: "linear-gradient(135deg, rgba(56, 189, 248, 0.22), rgba(59, 130, 246, 0.12))"
            }}
          >
            <Activity size={20} color="var(--accent)" />
          </div>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
            <AppText variant="caption" color="var(--text-muted)">
              Total Volume
            </AppText>
            <AppText variant="display" weight="bold">
              {stats.totalVolume.toFixed(0)} kg
            </AppText>
          </div>
        </div>
        <AppText color="var(--text-muted)">
          Every logged set compounds here. Clean effort turns into visible momentum.
        </AppText>
      </Card>

      <ProgressChart data={chartData} />

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <AppText variant="title" weight="bold">
          Recent Workouts
        </AppText>
        {workoutHistory.map((workout) => (
          <Card
            key={workout.id}
            tone="raised"
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 14
            }}
          >
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
              <AppText variant="section" weight="bold">
                {workout.planType} Day
              </AppText>
              <AppText color="var(--text-muted)">{formatLongDate(workout.date)}</AppText>
            </div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 16px",
                borderRadius: 999,
                border: "1px solid var(--border)",
                background: "linear-gradient(135deg, rgba(56, 189, 248, 0.22), rgba(59, 130, 246, 0.12))"
              }}
            >
              <Dumbbell size={16} color="var(--accent)" />
              <AppText weight="bold" color="var(--accent)">
                {workout.totalVolume.toFixed(0)} kg
              </AppText>
            </div>
          </Card>
        ))}
      </div>
    </Screen>
  );
};
