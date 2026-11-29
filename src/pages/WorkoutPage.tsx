import { Check, Dumbbell } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Screen } from "@/components/ui/Screen";
import { RestTimerModal } from "@/components/workout/RestTimerModal";
import { VideoDemoModal } from "@/components/workout/VideoDemoModal";
import { WorkoutSuccessOverlay } from "@/components/workout/WorkoutSuccessOverlay";
import { workoutPlans } from "@/constants/plans";
import { useApp } from "@/hooks/useApp";
import { ExerciseTemplate, WorkoutPlanType } from "@/types";
import { getWorkoutOfTheDay } from "@/utils/date";
import { triggerHaptic } from "@/utils/haptics";
import { getLatestInsight } from "@/utils/progress";

type SetInputMap = Record<string, { weight: string; reps: string }>;

const planOptions: WorkoutPlanType[] = ["Push", "Pull", "Legs", "Full Body"];

const sanitizeDecimal = (value: string) => value.replace(/[^0-9.]/g, "");
const sanitizeInteger = (value: string) => value.replace(/[^0-9]/g, "");

interface WorkoutPageProps {
  onGoToProgress: () => void;
}

export const WorkoutPage = ({ onGoToProgress }: WorkoutPageProps) => {
  const {
    activeWorkout,
    startWorkout,
    updateSet,
    setWorkoutPosition,
    finishWorkout,
    discardWorkout,
    workoutHistory
  } = useApp();

  const [inputs, setInputs] = useState<SetInputMap>({});
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [restVisible, setRestVisible] = useState(false);
  const [restSeconds, setRestSeconds] = useState(0);
  const [upcomingExerciseLabel, setUpcomingExerciseLabel] = useState<string | null>(null);
  const [videoExercise, setVideoExercise] = useState<ExerciseTemplate | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [recentCompletedKey, setRecentCompletedKey] = useState<string | null>(null);
  const [dialog, setDialog] = useState<
    | { type: "validation" }
    | { type: "discard" }
    | { type: "finish"; hasEmptySets: boolean }
    | null
  >(null);

  const setRowRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const weightRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const repsRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const activePlan = activeWorkout
    ? workoutPlans.find((entry) => entry.type === activeWorkout.planType)
    : workoutPlans.find((entry) => entry.type === getWorkoutOfTheDay());

  const insight = getLatestInsight(workoutHistory);

  useEffect(() => {
    if (!activeWorkout) {
      return;
    }

    const nextInputs = activeWorkout.exercises.reduce<SetInputMap>(
      (accumulator, exercise, exerciseIndex) => {
        exercise.sets.forEach((setItem) => {
          const key = `${exerciseIndex}-${setItem.setNumber}`;
          accumulator[key] = {
            weight: setItem.weight ? String(setItem.weight) : "",
            reps: setItem.reps ? String(setItem.reps) : ""
          };
        });
        return accumulator;
      },
      {}
    );

    setInputs(nextInputs);
  }, [activeWorkout]);

  useEffect(() => {
    if (!activeWorkout || restVisible) {
      return;
    }

    const key = `${activeWorkout.currentExerciseIndex}-${activeWorkout.currentSetNumber}`;
    const rowEl = setRowRefs.current[key];
    if (rowEl) {
      rowEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    const currentValues = inputs[key];
    const target = !currentValues?.weight
      ? weightRefs.current[key]
      : !currentValues?.reps
        ? repsRefs.current[key]
        : repsRefs.current[key] ?? weightRefs.current[key];

    const timer = setTimeout(() => target?.focus(), 180);
    return () => clearTimeout(timer);
  }, [
    activeWorkout?.currentExerciseIndex,
    activeWorkout?.currentSetNumber,
    activeWorkout?.id,
    restVisible
  ]);

  useEffect(() => {
    if (!restVisible || restSeconds <= 0) {
      return;
    }

    const timer = setInterval(() => {
      setRestSeconds((current) => {
        if (current <= 1) {
          clearInterval(timer);
          setRestVisible(false);
          setUpcomingExerciseLabel(null);
          triggerHaptic([20, 40, 20]);
          return 0;
        }

        return current - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [restVisible, restSeconds]);

  const animateSetCompletion = (key: string) => {
    setRecentCompletedKey(key);
    setTimeout(() => {
      setRecentCompletedKey((current) => (current === key ? null : current));
    }, 550);
  };

  const handleChoosePlan = async (type: WorkoutPlanType) => {
    await startWorkout(type);
  };

  const handleInputChange = (key: string, field: "weight" | "reps", value: string) => {
    const sanitized = field === "weight" ? sanitizeDecimal(value) : sanitizeInteger(value);

    setInputs((current) => ({
      ...current,
      [key]: {
        weight: field === "weight" ? sanitized : current[key]?.weight ?? "",
        reps: field === "reps" ? sanitized : current[key]?.reps ?? ""
      }
    }));
  };

  const handleCompleteSet = async (exerciseIndex: number, setNumber: number) => {
    if (!activeWorkout) {
      return;
    }

    const key = `${exerciseIndex}-${setNumber}`;
    const values = inputs[key];

    if (!values?.weight || !values?.reps || Number(values.reps) <= 0 || Number(values.weight) <= 0) {
      setDialog({ type: "validation" });
      return;
    }

    const exercise = activeWorkout.exercises[exerciseIndex];
    const isLastSetInExercise = setNumber === exercise.sets.length;
    const isLastExercise = exerciseIndex === activeWorkout.exercises.length - 1;

    await updateSet(exerciseIndex, setNumber, {
      weight: Number(values.weight),
      reps: Number(values.reps)
    });
    animateSetCompletion(key);
    triggerHaptic(18);

    if (isLastSetInExercise && isLastExercise) {
      return;
    }

    const nextExerciseIndex = isLastSetInExercise ? exerciseIndex + 1 : exerciseIndex;
    const nextSetNumber = isLastSetInExercise ? 1 : setNumber + 1;
    const nextExercise = activeWorkout.exercises[nextExerciseIndex];

    await setWorkoutPosition(nextExerciseIndex, nextSetNumber);
    setUpcomingExerciseLabel(
      isLastSetInExercise ? nextExercise?.exerciseName ?? null : exercise.exerciseName
    );
    setRestSeconds(exercise.restSeconds);
    setRestVisible(true);
  };

  const handleConfirmFinish = async () => {
    setDialog(null);
    await finishWorkout();
    triggerHaptic([25, 50, 25]);
    setShowSuccess(true);
    setTimeout(() => {
      setShowSuccess(false);
      onGoToProgress();
    }, 1500);
  };

  if (!activeWorkout || !activePlan) {
    return (
      <Screen>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <AppText as="h1" variant="display" weight="bold">
            Workout
          </AppText>
          <AppText color="var(--text-muted)">
            Start a plan and SetLog drops you straight into your first working set.
          </AppText>
        </div>

        <Card tone="accent" glow style={{ gap: 16 }}>
          <div
            className="halo-orb"
            style={{ top: -80, right: -50, width: 220, height: 220 }}
            aria-hidden="true"
          />
          <AppText variant="caption" weight="bold" color="var(--accent)">
            WORKOUT OF THE DAY
          </AppText>
          <AppText variant="display" weight="bold">
            {getWorkoutOfTheDay()}
          </AppText>
          <AppText color="var(--text-muted)">
            Fast logging, soft focus, and zero guesswork.
          </AppText>
          <Button
            label="Start Workout"
            onPress={() => handleChoosePlan(getWorkoutOfTheDay())}
          />
        </Card>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {planOptions.map((option) => {
            const optionPlan = workoutPlans.find((item) => item.type === option);
            return (
              <Card key={option} tone="raised" style={{ gap: 12 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 16
                  }}
                >
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
                    <AppText variant="section" weight="bold">
                      {option}
                    </AppText>
                    <AppText color="var(--text-muted)">
                      {optionPlan?.durationMinutes} min • {optionPlan?.exercises.length} exercises
                    </AppText>
                  </div>
                  <Button
                    label="Start"
                    onPress={() => handleChoosePlan(option)}
                    variant="secondary"
                    compact
                  />
                </div>
              </Card>
            );
          })}
        </div>

        <EmptyState
          title="No trainer? No problem."
          body="SetLog keeps the structure, pacing, and tracking clean so you can focus on the lift."
        />
      </Screen>
    );
  }

  const totalSets = activeWorkout.exercises.reduce(
    (sum, exercise) => sum + exercise.sets.length,
    0
  );
  const completedSets = activeWorkout.exercises.reduce(
    (sum, exercise) => sum + exercise.sets.filter((setItem) => setItem.reps > 0).length,
    0
  );
  const completedExercises = activeWorkout.exercises.filter((exercise) =>
    exercise.sets.every((setItem) => setItem.reps > 0)
  ).length;
  const progress = totalSets > 0 ? completedSets / totalSets : 0;

  return (
    <Screen scroll={false}>
      <div
        className="halo-orb"
        style={{ top: -160, right: -60, width: 360, height: 360 }}
        aria-hidden="true"
      />

      <Card tone="accent" glow style={{ gap: 16, flexShrink: 0 }}>
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 12
          }}
        >
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
            <AppText as="h1" variant="display" weight="bold">
              {activeWorkout.planType} Day
            </AppText>
            <AppText color="var(--text-muted)">
              {insight.title}. {insight.body}
            </AppText>
          </div>
          <Button
            label="Discard"
            onPress={() => setDialog({ type: "discard" })}
            variant="ghost"
            compact
          />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              alignSelf: "flex-start",
              padding: "10px 16px",
              borderRadius: 999,
              border: "1px solid var(--border)",
              background: "linear-gradient(135deg, rgba(56, 189, 248, 0.22), rgba(59, 130, 246, 0.12))"
            }}
          >
            <Dumbbell size={16} color="var(--accent)" />
            <AppText variant="label" weight="bold" color="var(--accent)">
              {completedExercises} / {activeWorkout.exercises.length} exercises completed
            </AppText>
          </div>
          <AppText variant="caption" color="var(--text-muted)">
            {completedSets} of {totalSets} sets logged
          </AppText>
        </div>

        <ProgressBar progress={progress} />
      </Card>

      <div
        style={{
          flex: 1,
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: 18,
          paddingBottom: 185
        }}
      >
        {activeWorkout.exercises.map((exercise, exerciseIndex) => {
          const template =
            activePlan.exercises.find((item) => item.id === exercise.exerciseId) ?? null;
          const isCurrentExercise = exerciseIndex === activeWorkout.currentExerciseIndex;
          const isExerciseComplete = exercise.sets.every((setItem) => setItem.reps > 0);

          return (
            <Card
              key={exercise.exerciseId}
              tone={isCurrentExercise ? "accent" : "raised"}
              glow={isCurrentExercise}
              style={{
                gap: 18,
                opacity: isExerciseComplete ? 0.78 : 1
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 14
                }}
              >
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
                  <AppText variant="title" weight="bold">
                    {exercise.exerciseName}
                  </AppText>
                  <AppText color="var(--text-muted)">
                    {exercise.sets.length} sets • {exercise.sets[0]?.targetReps ?? "Custom reps"} • Rest{" "}
                    {exercise.restSeconds}s
                  </AppText>
                </div>
                {template ? (
                  <Button
                    label="Video"
                    onPress={() => setVideoExercise(template)}
                    variant="secondary"
                    compact
                  />
                ) : null}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {exercise.sets.map((setItem) => {
                  const key = `${exerciseIndex}-${setItem.setNumber}`;
                  const isActiveSet =
                    activeWorkout.currentExerciseIndex === exerciseIndex &&
                    activeWorkout.currentSetNumber === setItem.setNumber;
                  const isCompleted = setItem.reps > 0;
                  const isRecentlyCompleted = recentCompletedKey === key;

                  return (
                    <div
                      key={key}
                      ref={(el) => {
                        setRowRefs.current[key] = el;
                      }}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 12,
                        borderRadius: 20,
                        padding: 16,
                        border: `1px solid ${isActiveSet ? "var(--accent)" : "var(--border)"}`,
                        boxShadow: isActiveSet
                          ? "0 18px 30px rgba(0, 0, 0, 0.28), 0 0 22px rgba(59, 130, 246, 0.24)"
                          : "0 18px 30px rgba(0, 0, 0, 0.28)",
                        opacity: isCompleted ? 0.92 : 1,
                        background: isActiveSet
                          ? "linear-gradient(180deg, rgba(31, 35, 49, 0.98), rgba(20, 23, 34, 0.96))"
                          : isCompleted
                            ? "linear-gradient(180deg, rgba(17, 24, 20, 0.94), rgba(14, 18, 16, 0.96))"
                            : "linear-gradient(180deg, rgba(26, 27, 36, 0.96), rgba(20, 20, 26, 0.94))"
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 12
                        }}
                      >
                        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                          <AppText variant="label" weight="bold">
                            Set {setItem.setNumber}
                          </AppText>
                          <AppText variant="caption" color="var(--text-muted)">
                            Target {setItem.targetReps}
                          </AppText>
                        </div>

                        {isCompleted ? (
                          <div
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 6,
                              padding: "7px 14px",
                              borderRadius: 999,
                              border: "1px solid var(--border)",
                              background:
                                "linear-gradient(135deg, rgba(104, 240, 143, 0.20), rgba(104, 240, 143, 0.08))"
                            }}
                          >
                            <Check size={14} color="var(--success)" />
                            <AppText variant="caption" weight="bold" color="var(--success)">
                              Logged
                            </AppText>
                          </div>
                        ) : isActiveSet ? (
                          <div
                            style={{
                              padding: "7px 14px",
                              borderRadius: 999,
                              border: "1px solid var(--border)",
                              background:
                                "linear-gradient(135deg, rgba(56, 189, 248, 0.22), rgba(59, 130, 246, 0.12))"
                            }}
                          >
                            <AppText variant="caption" weight="bold" color="var(--accent)">
                              Active
                            </AppText>
                          </div>
                        ) : null}
                      </div>

                      <div style={{ display: "flex", alignItems: "stretch", gap: 12 }}>
                        <div
                          style={{
                            flex: 1,
                            minHeight: 74,
                            borderRadius: 20,
                            padding: "10px 14px",
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "space-between",
                            border: `1px solid ${focusedField === `${key}-weight` ? "var(--accent)" : "var(--border)"}`,
                            boxShadow:
                              focusedField === `${key}-weight`
                                ? "0 0 22px rgba(59, 130, 246, 0.24)"
                                : "none",
                            background:
                              focusedField === `${key}-weight`
                                ? "linear-gradient(180deg, rgba(31, 35, 49, 0.98), rgba(20, 23, 34, 0.96))"
                                : "linear-gradient(180deg, rgba(26, 27, 36, 0.96), rgba(20, 20, 26, 0.94))"
                          }}
                        >
                          <AppText variant="caption" color="var(--text-muted)">
                            Weight
                          </AppText>
                          <input
                            ref={(el) => {
                              weightRefs.current[key] = el;
                            }}
                            type="text"
                            inputMode="decimal"
                            value={inputs[key]?.weight ?? ""}
                            onChange={(e) => handleInputChange(key, "weight", e.target.value)}
                            placeholder="kg"
                            onFocus={() => setFocusedField(`${key}-weight`)}
                            onBlur={() =>
                              setFocusedField((c) => (c === `${key}-weight` ? null : c))
                            }
                            style={{
                              width: "100%",
                              background: "transparent",
                              border: "none",
                              outline: "none",
                              color: "var(--text)",
                              fontSize: 18,
                              fontWeight: 700
                            }}
                          />
                        </div>

                        <div
                          style={{
                            flex: 1,
                            minHeight: 74,
                            borderRadius: 20,
                            padding: "10px 14px",
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "space-between",
                            border: `1px solid ${focusedField === `${key}-reps` ? "var(--accent)" : "var(--border)"}`,
                            boxShadow:
                              focusedField === `${key}-reps`
                                ? "0 0 22px rgba(59, 130, 246, 0.24)"
                                : "none",
                            background:
                              focusedField === `${key}-reps`
                                ? "linear-gradient(180deg, rgba(31, 35, 49, 0.98), rgba(20, 23, 34, 0.96))"
                                : "linear-gradient(180deg, rgba(26, 27, 36, 0.96), rgba(20, 20, 26, 0.94))"
                          }}
                        >
                          <AppText variant="caption" color="var(--text-muted)">
                            Reps
                          </AppText>
                          <input
                            ref={(el) => {
                              repsRefs.current[key] = el;
                            }}
                            type="text"
                            inputMode="numeric"
                            value={inputs[key]?.reps ?? ""}
                            onChange={(e) => handleInputChange(key, "reps", e.target.value)}
                            placeholder="reps"
                            onFocus={() => setFocusedField(`${key}-reps`)}
                            onBlur={() =>
                              setFocusedField((c) => (c === `${key}-reps` ? null : c))
                            }
                            style={{
                              width: "100%",
                              background: "transparent",
                              border: "none",
                              outline: "none",
                              color: "var(--text)",
                              fontSize: 18,
                              fontWeight: 700
                            }}
                          />
                        </div>

                        <button
                          type="button"
                          disabled={isCompleted}
                          onClick={() => handleCompleteSet(exerciseIndex, setItem.setNumber)}
                          aria-label={`Complete Set ${setItem.setNumber}`}
                          className={isRecentlyCompleted ? "anim-check-pop" : ""}
                          style={{
                            width: 72,
                            minHeight: 74,
                            borderRadius: 20,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            border: isCompleted ? "1px solid var(--border)" : "none",
                            background: isCompleted
                              ? "linear-gradient(135deg, rgba(104, 240, 143, 0.24), rgba(104, 240, 143, 0.08))"
                              : "linear-gradient(135deg, var(--accent), var(--accent-strong))",
                            boxShadow: isCompleted ? "none" : "0 0 22px rgba(59, 130, 246, 0.28)",
                            cursor: isCompleted ? "default" : "pointer"
                          }}
                        >
                          <Check
                            size={18}
                            color={isCompleted ? "var(--success)" : "var(--bg)"}
                          />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          );
        })}
      </div>

      <div
        style={{
          position: "absolute",
          left: 20,
          right: 20,
          bottom: 102,
          zIndex: 20
        }}
      >
        <Button
          label="Finish Workout"
          onPress={() => {
            const hasEmptySets = activeWorkout.exercises.some((exercise) =>
              exercise.sets.some((setItem) => setItem.reps <= 0 || setItem.weight <= 0)
            );
            setDialog({ type: "finish", hasEmptySets });
          }}
        />
      </div>

      <RestTimerModal
        visible={restVisible}
        seconds={restSeconds}
        nextExerciseLabel={upcomingExerciseLabel}
        onSkip={() => {
          setRestVisible(false);
          setUpcomingExerciseLabel(null);
        }}
        onAddTime={() => setRestSeconds((current) => current + 10)}
      />

      <VideoDemoModal
        visible={Boolean(videoExercise)}
        exercise={videoExercise}
        onClose={() => setVideoExercise(null)}
      />

      <WorkoutSuccessOverlay visible={showSuccess} />

      <ConfirmDialog
        visible={dialog?.type === "validation"}
        title="Finish the set details"
        message="Enter both weight and reps before marking the set complete."
        confirmLabel="OK"
        onConfirm={() => setDialog(null)}
      />

      <ConfirmDialog
        visible={dialog?.type === "discard"}
        title="Discard workout?"
        message="Your in-progress session will be removed."
        confirmLabel="Discard"
        cancelLabel="Cancel"
        destructive
        onConfirm={async () => {
          setDialog(null);
          await discardWorkout();
        }}
        onCancel={() => setDialog(null)}
      />

      <ConfirmDialog
        visible={dialog?.type === "finish"}
        title={
          dialog?.type === "finish" && dialog.hasEmptySets
            ? "Finish workout with incomplete sets?"
            : "Finish workout?"
        }
        message={
          dialog?.type === "finish" && dialog.hasEmptySets
            ? "Some sets are still empty. You can still save the workout, but the data will be incomplete."
            : "Your workout will be saved and your streak will update."
        }
        confirmLabel="Finish"
        cancelLabel="Cancel"
        onConfirm={handleConfirmFinish}
        onCancel={() => setDialog(null)}
      />
    </Screen>
  );
};
