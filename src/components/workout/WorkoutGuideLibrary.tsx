import { BookOpen, ChevronRight, PlayCircle } from "lucide-react";
import { useState } from "react";

import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { workoutPlans } from "@/constants/plans";
import { ExerciseTemplate, WorkoutPlanType } from "@/types";

interface WorkoutGuideLibraryProps {
  onSelectExercise: (exercise: ExerciseTemplate) => void;
}

const splits: WorkoutPlanType[] = ["Push", "Pull", "Legs", "Full Body"];

export const WorkoutGuideLibrary = ({ onSelectExercise }: WorkoutGuideLibraryProps) => {
  const [selectedSplit, setSelectedSplit] = useState<WorkoutPlanType>("Push");
  const plan = workoutPlans.find((p) => p.type === selectedSplit) ?? workoutPlans[0];

  return (
    <Card style={{ padding: 22, gap: 16 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              backgroundColor: "var(--lavender-soft)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            <BookOpen size={18} color="var(--lavender)" />
          </div>
          <div>
            <AppText variant="title" weight="bold">
              Workout Video &amp; Form Guide
            </AppText>
            <AppText variant="caption" color="var(--text-muted)">
              Tap any movement for animated biomechanics, step-by-step setup cues, and video demo.
            </AppText>
          </div>
        </div>

        <div className="sl-filter-row" role="tablist" aria-label="Filter exercise guide by split">
          {splits.map((split) => (
            <button
              key={split}
              type="button"
              role="tab"
              aria-selected={selectedSplit === split}
              onClick={() => setSelectedSplit(split)}
              className={`sl-filter-chip ${selectedSplit === split ? "sl-filter-chip--active" : ""}`}
            >
              {split}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column" }}>
        {plan.exercises.map((exercise) => (
          <button
            key={exercise.id}
            type="button"
            onClick={() => onSelectExercise(exercise)}
            className="sl-divider-row"
            style={{
              width: "100%",
              minHeight: 56,
              padding: "12px 4px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              textAlign: "left"
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
              <AppText variant="label" weight="bold">
                {exercise.name}
              </AppText>
              <AppText variant="caption" color="var(--text-muted)" className="tabular">
                {exercise.primaryMuscle} · {exercise.sets} sets × {exercise.reps} reps ·{" "}
                {exercise.tips[0]}
              </AppText>
            </div>

            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                flexShrink: 0,
                color: "var(--accent)",
                fontSize: 13,
                fontWeight: 700
              }}
            >
              <PlayCircle size={16} />
              <span>Video &amp; Guide</span>
              <ChevronRight size={15} />
            </div>
          </button>
        ))}
      </div>
    </Card>
  );
};
