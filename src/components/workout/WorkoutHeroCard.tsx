import { Dumbbell } from "lucide-react";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { WorkoutPlanType } from "@/types";

interface WorkoutHeroCardProps {
  title: WorkoutPlanType;
  duration: number;
  exercises: number;
  subtitle: string;
  buttonLabel: string;
  onPress: () => void;
}

export const WorkoutHeroCard = ({
  title,
  duration,
  exercises,
  subtitle,
  buttonLabel,
  onPress
}: WorkoutHeroCardProps) => (
  <Card tone="accent" glow style={{ gap: 20 }}>
    <div
      className="halo-orb"
      style={{ top: -60, right: -40, width: 220, height: 220 }}
      aria-hidden="true"
    />

    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <div
        style={{
          padding: "10px 16px",
          borderRadius: 999,
          backgroundColor: "rgba(255, 255, 255, 0.04)"
        }}
      >
        <AppText variant="caption" weight="bold" color="var(--accent)">
          TODAY&apos;S WORKOUT
        </AppText>
      </div>
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: 22,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, rgba(56, 189, 248, 0.22), rgba(59, 130, 246, 0.12))",
          border: "1px solid var(--border)"
        }}
      >
        <Dumbbell size={18} color="var(--accent)" />
      </div>
    </div>

    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <AppText variant="display" weight="bold">
        {title} Day
      </AppText>
      <AppText color="var(--text-muted)">{subtitle}</AppText>
    </div>

    <div style={{ display: "flex", gap: 16 }}>
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          gap: 10,
          padding: 16,
          borderRadius: 20,
          border: "1px solid var(--border)",
          background: "linear-gradient(180deg, rgba(31, 35, 49, 0.98), rgba(20, 23, 34, 0.96))"
        }}
      >
        <AppText variant="caption" color="var(--text-muted)">
          Duration
        </AppText>
        <AppText variant="title" weight="bold">
          {duration} min
        </AppText>
      </div>
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          gap: 10,
          padding: 16,
          borderRadius: 20,
          border: "1px solid var(--border)",
          background: "linear-gradient(180deg, rgba(31, 35, 49, 0.98), rgba(20, 23, 34, 0.96))"
        }}
      >
        <AppText variant="caption" color="var(--text-muted)">
          Exercises
        </AppText>
        <AppText variant="title" weight="bold">
          {exercises}
        </AppText>
      </div>
    </div>

    <Button label={buttonLabel} onPress={onPress} />
  </Card>
);
