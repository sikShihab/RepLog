import { Camera, Check, Navigation, Pause, Play, Plus, ShieldAlert, SkipForward, Timer, Video } from "lucide-react";
import { KeyboardEvent, PointerEvent, useEffect, useMemo, useRef, useState } from "react";

import { LiveRunTrackerCard } from "@/components/maps/LiveRunTrackerCard";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Screen } from "@/components/ui/Screen";
import { AiFormCameraModal } from "@/components/workout/AiFormCameraModal";
import { AudioDuckingDock } from "@/components/workout/AudioDuckingDock";
import { RestTimerModal } from "@/components/workout/RestTimerModal";
import { VideoDemoModal } from "@/components/workout/VideoDemoModal";
import { WorkoutGuideLibrary } from "@/components/workout/WorkoutGuideLibrary";
import { WorkoutSuccessOverlay } from "@/components/workout/WorkoutSuccessOverlay";
import { splitStudioMedia } from "@/constants/media";
import { workoutPlans } from "@/constants/plans";
import { useApp } from "@/hooks/useApp";
import { ExerciseTemplate, WorkoutPlanType } from "@/types";
import { audioCoach } from "@/utils/audioCoach";
import { getWorkoutOfTheDay } from "@/utils/date";
import { hapticPresets } from "@/utils/haptics";
import { getLastExercisePerformance, getLatestInsight } from "@/utils/progress";
import { playRestCompleteChime } from "@/utils/sound";

type SetInputMap = Record<string, { weight: string; reps: string }>;

const planOptions: WorkoutPlanType[] = ["Push", "Pull", "Legs", "Full Body"];

const sanitizeDecimal = (value: string) => value.replace(/[^0-9.]/g, "");
const sanitizeInteger = (value: string) => value.replace(/[^0-9]/g, "");

const formatDurationSec = (totalSeconds: number) => {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

interface WorkoutPageProps {
  initialMode?: "strength" | "run";
  onGoToProgress: () => void;
}

export const WorkoutPage = ({ initialMode = "strength", onGoToProgress }: WorkoutPageProps) => {
  const {
    activeWorkout,
    adaptiveStatus,
    forceFullIntensity,
    setForceFullIntensity,
    startWorkout,
    updateSet,
    addSetToExercise,
    setWorkoutPosition,
    finishWorkout,
    discardWorkout,
    workoutHistory
  } = useApp();

  const [studioMode, setStudioMode] = useState<"strength" | "run">(initialMode);

  useEffect(() => {
    setStudioMode(initialMode);
  }, [initialMode]);

  const [inputs, setInputs] = useState<SetInputMap>({});
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [restVisible, setRestVisible] = useState(false);
  const [restSeconds, setRestSeconds] = useState(0);
  const [restTotalSeconds, setRestTotalSeconds] = useState(60);
  const [timerMuted, setTimerMuted] = useState(false);
  const [timerPaused, setTimerPaused] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [workoutTimerSeconds, setWorkoutTimerSeconds] = useState<number | null>(null);
  const [workoutTimerDoneNotice, setWorkoutTimerDoneNotice] = useState(false);
  const [upcomingExerciseLabel, setUpcomingExerciseLabel] = useState<string | null>(null);
  const [videoExercise, setVideoExercise] = useState<ExerciseTemplate | null>(null);
  const [formCamTarget, setFormCamTarget] = useState<{
    exerciseIndex: number;
    setNumber: number;
    exerciseName: string;
    targetReps: string;
    alreadyCompleted: boolean;
  } | null>(null);
  const [swipeState, setSwipeState] = useState<{ key: string; dx: number } | null>(null);
  const swipeStartRef = useRef<{ key: string; startX: number; pointerId: number } | null>(null);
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

  const insight = useMemo(() => getLatestInsight(workoutHistory), [workoutHistory]);

  useEffect(() => {
    if (!activeWorkout) {
      setElapsedSeconds(0);
      setWorkoutTimerSeconds(null);
      setWorkoutTimerDoneNotice(false);
      setTimerPaused(false);
      return;
    }

    const baseSec = Math.max(
      0,
      Math.floor((Date.now() - new Date(activeWorkout.startedAt).getTime()) / 1000)
    );
    setElapsedSeconds(baseSec);
    setWorkoutTimerSeconds((prev) =>
      prev === null ? Math.max(60, activeWorkout.durationMinutes * 60 - baseSec) : prev
    );
  }, [activeWorkout?.id, activeWorkout?.startedAt, activeWorkout?.durationMinutes]);

  useEffect(() => {
    if (!activeWorkout || timerPaused) {
      return;
    }

    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      setWorkoutTimerSeconds((prev) => {
        if (prev === null || prev <= 0) return prev;
        if (prev === 1) {
          hapticPresets.timerDone();
          setWorkoutTimerDoneNotice(true);
          if (!timerMuted) {
            playRestCompleteChime();
            audioCoach.speakCoach("Full workout timer complete. Finish strong.");
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [activeWorkout?.id, timerPaused, timerMuted]);

  useEffect(() => {
    if (!activeWorkout) {
      return;
    }

    setInputs((prev) => {
      const nextInputs: SetInputMap = {};
      activeWorkout.exercises.forEach((exercise, exerciseIndex) => {
        exercise.sets.forEach((setItem) => {
          const key = `${exerciseIndex}-${setItem.setNumber}`;
          const existing = prev[key];
          nextInputs[key] = {
            weight: setItem.weight ? String(setItem.weight) : existing?.weight ?? "",
            reps: setItem.reps ? String(setItem.reps) : existing?.reps ?? ""
          };
        });
      });
      return nextInputs;
    });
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

    const timer = setTimeout(() => target?.focus(), 160);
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
          hapticPresets.timerDone();
          if (!timerMuted) {
            playRestCompleteChime();
            audioCoach.speakCoach("Rest complete. Step up for your next set.");
          }
          return 0;
        }

        return current - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [restVisible, restSeconds, timerMuted]);

  const animateSetCompletion = (key: string) => {
    setRecentCompletedKey(key);
    setTimeout(() => {
      setRecentCompletedKey((current) => (current === key ? null : current));
    }, 500);
  };

  const handleChoosePlan = async (type: WorkoutPlanType) => {
    setInputs({});
    setTimerPaused(false);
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

  const stepWeight = (key: string, delta: number) => {
    setInputs((current) => {
      const currentNum = Number(current[key]?.weight || "0");
      const nextNum = Math.max(0, Math.round((currentNum + delta) * 2) / 2);
      return {
        ...current,
        [key]: {
          weight: nextNum > 0 ? String(nextNum) : "",
          reps: current[key]?.reps ?? ""
        }
      };
    });
  };

  const handlePrefillExercise = (exerciseIndex: number, exerciseName: string) => {
    if (!activeWorkout) return;
    const prev = getLastExercisePerformance(workoutHistory, exerciseName);
    if (!prev) return;

    const exercise = activeWorkout.exercises[exerciseIndex];
    setInputs((current) => {
      const updated = { ...current };
      exercise.sets.forEach((setItem, idx) => {
        const key = `${exerciseIndex}-${setItem.setNumber}`;
        if (setItem.reps > 0) return;
        const prevSet = prev.sets[idx] ?? prev.sets[prev.sets.length - 1];
        if (prevSet) {
          updated[key] = {
            weight: String(prevSet.weight),
            reps: String(prevSet.reps)
          };
        }
      });
      return updated;
    });
  };

  const handleCompleteSet = async (
    exerciseIndex: number,
    setNumber: number,
    alreadyCompleted: boolean,
    viaSwipe = false
  ) => {
    if (!activeWorkout) {
      return;
    }

    const key = `${exerciseIndex}-${setNumber}`;
    const values = inputs[key];

    if (
      !values?.weight ||
      !values?.reps ||
      Number(values.reps) <= 0 ||
      Number(values.weight) <= 0
    ) {
      setDialog({ type: "validation" });
      return;
    }

    // Immediate crisp Vibration API haptic feedback on Finish Set click/swipe
    if (viaSwipe) {
      hapticPresets.swipeComplete();
    } else {
      hapticPresets.finishSet();
    }

    const exercise = activeWorkout.exercises[exerciseIndex];
    const isLastSetInExercise = setNumber === exercise.sets.length;
    const isLastExercise = exerciseIndex === activeWorkout.exercises.length - 1;

    await updateSet(exerciseIndex, setNumber, {
      weight: Number(values.weight),
      reps: Number(values.reps)
    });
    animateSetCompletion(key);

    if (alreadyCompleted || (isLastSetInExercise && isLastExercise)) {
      return;
    }

    const nextExerciseIndex = isLastSetInExercise ? exerciseIndex + 1 : exerciseIndex;
    const nextSetNumber = isLastSetInExercise ? 1 : setNumber + 1;
    const nextExercise = activeWorkout.exercises[nextExerciseIndex];

    await setWorkoutPosition(nextExerciseIndex, nextSetNumber);
    setUpcomingExerciseLabel(
      isLastSetInExercise ? nextExercise?.exerciseName ?? null : exercise.exerciseName
    );
    setRestTotalSeconds(exercise.restSeconds);
    setRestSeconds(exercise.restSeconds);
    setRestVisible(true);
  };

  const handleSkipToNextExercise = async () => {
    if (!activeWorkout) return;
    const nextIdx = Math.min(
      activeWorkout.exercises.length - 1,
      activeWorkout.currentExerciseIndex + 1
    );
    await setWorkoutPosition(nextIdx, 1);
  };

  const handleKeyDownWeight = (e: KeyboardEvent<HTMLInputElement>, key: string) => {
    if (e.key === "Enter") {
      e.preventDefault();
      repsRefs.current[key]?.focus();
    }
  };

  const handleKeyDownReps = (
    e: KeyboardEvent<HTMLInputElement>,
    exerciseIndex: number,
    setNumber: number,
    alreadyCompleted: boolean
  ) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleCompleteSet(exerciseIndex, setNumber, alreadyCompleted);
    }
  };

  const handleConfirmFinish = async () => {
    setDialog(null);
    await finishWorkout();
    hapticPresets.workoutComplete();
    setShowSuccess(true);
    setTimeout(() => {
      setShowSuccess(false);
      onGoToProgress();
    }, 1500);
  };

  if (!activeWorkout || !activePlan) {
    const wotd = getWorkoutOfTheDay();
    const wotdPlan = workoutPlans.find((item) => item.type === wotd) ?? workoutPlans[0];

    return (
      <Screen className="anim-entry">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            gap: 14,
            flexWrap: "wrap"
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <AppText as="h1" variant="display" weight="bold">
              Workout Studio
            </AppText>
            <AppText color="var(--text-muted)">
              {studioMode === "run"
                ? "Start a live GPS running session on Google Maps and save your route like Strava."
                : "Select a training split to launch your session with guided sets, AI form check, and rest timers."}
            </AppText>
          </div>

          <div className="sl-segmented">
            <button
              type="button"
              onClick={() => setStudioMode("strength")}
              className={`sl-segmented-btn ${studioMode === "strength" ? "sl-segmented-btn--active" : ""}`}
            >
              Strength Splits
            </button>
            <button
              type="button"
              onClick={() => setStudioMode("run")}
              className={`sl-segmented-btn ${studioMode === "run" ? "sl-segmented-btn--active" : ""}`}
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <Navigation size={14} />
              <span>Run Session (Map)</span>
            </button>
          </div>
        </div>

        {studioMode === "run" ? (
          <>
            <LiveRunTrackerCard onSavedRoute={() => onGoToProgress()} />
            <AudioDuckingDock />
          </>
        ) : (
          <>
            {adaptiveStatus.mode !== "standard" || forceFullIntensity ? (
              <Card
                style={{
                  padding: "14px 18px",
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  flexWrap: "wrap",
                  borderColor:
                    adaptiveStatus.mode === "recovery"
                      ? "rgba(251, 191, 36, 0.4)"
                      : "rgba(216, 242, 85, 0.35)"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 200 }}>
                  <ShieldAlert
                    size={18}
                    color={adaptiveStatus.mode === "recovery" ? "var(--warning)" : "var(--accent)"}
                  />
                  <div>
                    <AppText
                      variant="label"
                      weight="bold"
                      color={adaptiveStatus.mode === "recovery" ? "var(--warning)" : "var(--accent)"}
                    >
                      {adaptiveStatus.headline}
                    </AppText>
                    <AppText variant="caption" color="var(--text-muted)">
                      {adaptiveStatus.reason}
                    </AppText>
                  </div>
                </div>
                {(adaptiveStatus.mode === "recovery" || forceFullIntensity) ? (
                  <Button
                    label={forceFullIntensity ? "Restore Auto-Adapt" : "Override 100%"}
                    onPress={() => setForceFullIntensity(!forceFullIntensity)}
                    variant="ghost"
                    compact
                  />
                ) : null}
              </Card>
            ) : null}

        {/* Dark Studio Poster Hero Card (inspired by reference 2) */}
        <div
          className="sl-studio-hero"
          style={{
            padding: 26,
            display: "flex",
            flexDirection: "column",
            gap: 20,
            minHeight: 330
          }}
        >
          <img
            src={splitStudioMedia[wotd]}
            alt={`${wotd} workout studio`}
            referrerPolicy="no-referrer"
            className="sl-studio-hero-img"
          />
          <div className="sl-studio-hero-scrim" />

          <div
            style={{
              position: "relative",
              zIndex: 2,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: 16,
              flexWrap: "wrap"
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span
                style={{
                  alignSelf: "flex-start",
                  padding: "4px 12px",
                  borderRadius: 999,
                  backgroundColor: "var(--accent)",
                  color: "var(--ink-dark)",
                  fontSize: 11,
                  fontWeight: 800,
                  letterSpacing: "0.06em"
                }}
              >
                TODAY&apos;S WORKOUT
              </span>
              <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 4 }}>
                <span
                  className="poster-num"
                  style={{ fontSize: 78, lineHeight: "68px", color: "#FFFFFF" }}
                >
                  {wotdPlan.durationMinutes}
                </span>
                <span className="poster-num" style={{ fontSize: 28, color: "var(--accent)" }}>
                  MIN
                </span>
              </div>
              <AppText variant="title" weight="bold">
                {wotd} Split
              </AppText>
            </div>
          </div>

          <div
            style={{
              position: "relative",
              zIndex: 2,
              display: "flex",
              flexDirection: "column",
              gap: 8,
              maxWidth: 520
            }}
          >
            {wotdPlan.exercises.slice(0, 4).map((ex) => (
              <div
                key={ex.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  paddingBottom: 6,
                  borderBottom: "1px solid rgba(255,255,255,0.1)"
                }}
              >
                <AppText variant="label" weight="medium">
                  {ex.name}
                </AppText>
                <AppText variant="caption" weight="bold" color="var(--accent)" className="mono-num">
                  {ex.sets} × {ex.reps}
                </AppText>
              </div>
            ))}
          </div>

          <div style={{ position: "relative", zIndex: 2, maxWidth: 280 }}>
            <Button label={`Start ${wotd}`} onPress={() => handleChoosePlan(wotd)} />
          </div>
        </div>

        {/* All 4 Split Cards */}
        <div className="grid-2">
          {planOptions.map((option, idx) => {
            const optionPlan = workoutPlans.find((item) => item.type === option);
            const isLavender = idx % 2 === 1;
            return (
              <div
                key={option}
                className={`sl-card ${isLavender ? "sl-card--lavender" : ""}`}
                style={{ gap: 16, justifyContent: "space-between", padding: 20 }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <img
                    src={splitStudioMedia[option]}
                    alt={option}
                    referrerPolicy="no-referrer"
                    style={{
                      width: 68,
                      height: 68,
                      borderRadius: 16,
                      objectFit: "cover",
                      border: isLavender
                        ? "2px solid rgba(13,14,18,0.15)"
                        : "1px solid var(--border-strong)"
                    }}
                  />
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8
                      }}
                    >
                      <AppText
                        variant="title"
                        weight="bold"
                        color={isLavender ? "var(--ink-dark)" : "var(--text)"}
                      >
                        {option}
                      </AppText>
                      <AppText
                        variant="caption"
                        weight="bold"
                        color={isLavender ? "rgba(13,14,18,0.75)" : "var(--accent)"}
                        className="mono-num"
                      >
                        {optionPlan?.durationMinutes}m · {optionPlan?.exercises.length} lifts
                      </AppText>
                    </div>
                    <AppText
                      variant="caption"
                      color={isLavender ? "rgba(13,14,18,0.74)" : "var(--text-muted)"}
                    >
                      {optionPlan?.exercises.map((ex) => ex.name).slice(0, 3).join(", ")}
                    </AppText>
                  </div>
                </div>
                <Button
                  label={`Start ${option}`}
                  onPress={() => handleChoosePlan(option)}
                  variant={isLavender ? "secondary" : "primary"}
                />
              </div>
            );
          })}
        </div>

        <WorkoutGuideLibrary onSelectExercise={(ex) => setVideoExercise(ex)} />

        <EmptyState
          title="No trainer? No problem."
          body="SetLog locks in your progression, rest pacing, and cloud history so every set counts."
        />

        <VideoDemoModal
          visible={Boolean(videoExercise)}
          exercise={videoExercise}
          onClose={() => setVideoExercise(null)}
        />
          </>
        )}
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
  const currentExercise = activeWorkout.exercises[activeWorkout.currentExerciseIndex];
  const elapsedLabel = formatDurationSec(elapsedSeconds);
  const estKcal = Math.max(12, Math.round((elapsedSeconds / 60) * 6.8 + completedSets * 9));

  return (
    <Screen variant="workout" className="anim-entry">
      {/* Studio Active Workout Header (matching both reference images) */}
      <div
        className="sl-studio-hero"
        style={{
          padding: 22,
          display: "flex",
          flexDirection: "column",
          gap: 18
        }}
      >
        <img
          src={splitStudioMedia[activeWorkout.planType]}
          alt={activeWorkout.planType}
          referrerPolicy="no-referrer"
          className="sl-studio-hero-img"
        />
        <div className="sl-studio-hero-scrim" />

        {/* Segmented Exercise Bar */}
        <div
          style={{
            position: "relative",
            zIndex: 2,
            display: "grid",
            gridTemplateColumns: `repeat(${activeWorkout.exercises.length}, minmax(0, 1fr))`,
            gap: 6
          }}
        >
          {activeWorkout.exercises.map((ex, idx) => {
            const done = ex.sets.every((s) => s.reps > 0);
            const active = idx === activeWorkout.currentExerciseIndex;
            return (
              <div
                key={ex.exerciseId}
                style={{
                  height: 5,
                  borderRadius: 999,
                  backgroundColor: done
                    ? "var(--accent)"
                    : active
                      ? "var(--lavender)"
                      : "rgba(255,255,255,0.18)"
                }}
              />
            );
          })}
        </div>

        <div
          style={{
            position: "relative",
            zIndex: 2,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 14,
            flexWrap: "wrap"
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <AppText
              variant="caption"
              weight="bold"
              color="var(--accent)"
              style={{ textTransform: "uppercase", letterSpacing: "0.06em" }}
            >
              {activeWorkout.planType} Session
            </AppText>
            <AppText as="h1" variant="display" weight="bold">
              {currentExercise?.exerciseName ?? `${activeWorkout.planType} Day`}
            </AppText>
            <AppText variant="caption" color="var(--text-muted)">
              {insight.title}. {insight.body}
            </AppText>
          </div>

          <div
            style={{
              padding: "8px 14px",
              borderRadius: 14,
              backgroundColor: "rgba(13,14,18,0.75)",
              border: "1px solid var(--border-strong)",
              textAlign: "right"
            }}
          >
            <AppText variant="section" weight="bold" color="var(--accent)" className="mono-num">
              {estKcal}
            </AppText>
            <AppText variant="caption" color="var(--text-faint)" style={{ fontSize: 11 }}>
              Kcal Burned
            </AppText>
          </div>
        </div>

        {/* Giant Timer + Pause/Skip Bar (matching reference 1 & 2) */}
        <div
          style={{
            position: "relative",
            zIndex: 2,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            paddingTop: 14,
            borderTop: "1px solid rgba(255,255,255,0.12)",
            flexWrap: "wrap"
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: 18, flexWrap: "wrap" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <AppText variant="caption" color="var(--text-faint)">
                Elapsed
              </AppText>
              <span
                className="poster-num"
                style={{ fontSize: 52, lineHeight: "48px", color: "var(--accent)" }}
              >
                {elapsedLabel}
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column" }}>
              <AppText variant="caption" color="var(--text-faint)">
                Workout Timer
              </AppText>
              <span
                className="poster-num"
                style={{
                  fontSize: 34,
                  lineHeight: "34px",
                  color: workoutTimerDoneNotice ? "var(--success)" : "var(--lavender)"
                }}
              >
                {workoutTimerSeconds !== null ? formatDurationSec(workoutTimerSeconds) : "--:--"}
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column" }}>
              <AppText variant="caption" color="var(--text-faint)">
                Sets Logged
              </AppText>
              <AppText variant="title" weight="bold" className="mono-num">
                {completedSets}/{totalSets}
              </AppText>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <Button
              label="AI Rep Cam"
              onPress={() => {
                const targetSet =
                  currentExercise?.sets.find((s) => s.setNumber === activeWorkout.currentSetNumber) ??
                  currentExercise?.sets[0];
                if (currentExercise && targetSet) {
                  setFormCamTarget({
                    exerciseIndex: activeWorkout.currentExerciseIndex,
                    setNumber: targetSet.setNumber,
                    exerciseName: currentExercise.exerciseName,
                    targetReps: targetSet.targetReps,
                    alreadyCompleted: targetSet.reps > 0
                  });
                }
              }}
              variant="primary"
              compact
              icon={<Camera size={15} color="var(--ink-dark)" />}
            />
            <Button
              label={timerPaused ? "Resume" : "Pause"}
              onPress={() => setTimerPaused((p) => !p)}
              variant="secondary"
              compact
              icon={
                timerPaused ? (
                  <Play size={15} color="var(--ink-dark)" />
                ) : (
                  <Pause size={15} color="var(--ink-dark)" />
                )
              }
            />
            <Button
              label="Complete Timer"
              onPress={() => {
                setWorkoutTimerSeconds(0);
                setWorkoutTimerDoneNotice(true);
                hapticPresets.timerDone();
                if (!timerMuted) {
                  playRestCompleteChime();
                  audioCoach.speakCoach("Workout timer complete. Strong finish.");
                }
              }}
              variant="ghost"
              compact
              icon={<Timer size={15} color="var(--lavender)" />}
            />
            <Button
              label="Next Lift"
              onPress={handleSkipToNextExercise}
              variant="ghost"
              compact
              icon={<SkipForward size={15} />}
            />
            <Button
              label="Discard"
              onPress={() => setDialog({ type: "discard" })}
              variant="ghost"
              compact
            />
          </div>
        </div>
      </div>

      {workoutTimerDoneNotice ? (
        <Card
          style={{
            padding: "12px 16px",
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            borderColor: "rgba(74, 222, 128, 0.35)"
          }}
        >
          <AppText variant="label" weight="bold" color="var(--success)">
            Workout timer complete — tap Finish Workout below when ready to save your session.
          </AppText>
          <Button
            label="Reset 15m"
            onPress={() => {
              setWorkoutTimerDoneNotice(false);
              setWorkoutTimerSeconds(15 * 60);
            }}
            variant="ghost"
            compact
          />
        </Card>
      ) : null}

      {/* Auto-Adapted Wearable Banner + Smart Music Ducking Dock */}
      {adaptiveStatus.mode !== "standard" ? (
        <Card
          style={{
            padding: "12px 16px",
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            flexWrap: "wrap",
            borderColor:
              adaptiveStatus.mode === "recovery"
                ? "rgba(251, 191, 36, 0.35)"
                : "rgba(216, 242, 85, 0.3)"
          }}
        >
          <AppText
            variant="caption"
            weight="bold"
            color={adaptiveStatus.mode === "recovery" ? "var(--warning)" : "var(--accent)"}
          >
            {adaptiveStatus.headline} — {adaptiveStatus.reason}
          </AppText>
        </Card>
      ) : null}

      <AudioDuckingDock />

      {/* Exercises & Set Logging Rows */}
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {activeWorkout.exercises.map((exercise, exerciseIndex) => {
          const template =
            activePlan.exercises.find((item) => item.id === exercise.exerciseId) ?? null;
          const isCurrentExercise = exerciseIndex === activeWorkout.currentExerciseIndex;
          const isExerciseComplete = exercise.sets.every((setItem) => setItem.reps > 0);
          const lastPerf = getLastExercisePerformance(workoutHistory, exercise.exerciseName);

          return (
            <Card
              key={exercise.exerciseId}
              tone={isCurrentExercise ? "accent" : "default"}
              style={{
                gap: 16,
                opacity: isExerciseComplete ? 0.85 : 1
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: 12,
                  flexWrap: "wrap"
                }}
              >
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
                  <AppText variant="title" weight="bold">
                    {exercise.exerciseName}
                  </AppText>
                  <AppText variant="caption" color="var(--text-muted)" className="tabular">
                    {exercise.sets.length} sets · Target {exercise.sets[0]?.targetReps ?? "Custom"} ·
                    Rest {exercise.restSeconds}s
                  </AppText>
                  {lastPerf ? (
                    <AppText variant="caption" color="var(--lavender)" className="mono-num">
                      Last best: {lastPerf.bestWeight} kg × {lastPerf.bestReps}
                    </AppText>
                  ) : null}
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <Button
                    label="AI Cam"
                    onPress={() => {
                      const nextIncomplete =
                        exercise.sets.find((s) => s.reps <= 0) ?? exercise.sets[0];
                      setFormCamTarget({
                        exerciseIndex,
                        setNumber: nextIncomplete.setNumber,
                        exerciseName: exercise.exerciseName,
                        targetReps: nextIncomplete.targetReps,
                        alreadyCompleted: nextIncomplete.reps > 0
                      });
                    }}
                    variant="ghost"
                    compact
                    icon={<Camera size={14} color="var(--lavender)" />}
                  />
                  {lastPerf && !isExerciseComplete ? (
                    <Button
                      label="Fill Last"
                      onPress={() => handlePrefillExercise(exerciseIndex, exercise.exerciseName)}
                      variant="ghost"
                      compact
                    />
                  ) : null}
                  {template ? (
                    <Button
                      label="Video & Guide"
                      onPress={() => setVideoExercise(template)}
                      variant="ghost"
                      compact
                      icon={<Video size={15} color="var(--accent)" />}
                    />
                  ) : null}
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {exercise.sets.map((setItem) => {
                  const key = `${exerciseIndex}-${setItem.setNumber}`;
                  const isActiveSet =
                    activeWorkout.currentExerciseIndex === exerciseIndex &&
                    activeWorkout.currentSetNumber === setItem.setNumber;
                  const isCompleted = setItem.reps > 0;
                  const isRecentlyCompleted = recentCompletedKey === key;
                  const currentInput = inputs[key] ?? { weight: "", reps: "" };
                  const isDirty =
                    isCompleted &&
                    (Number(currentInput.weight) !== setItem.weight ||
                      Number(currentInput.reps) !== setItem.reps);

                  const swipeDx = swipeState?.key === key ? swipeState.dx : 0;

                  const onRowPointerDown = (e: PointerEvent<HTMLDivElement>) => {
                    const targetEl = e.target as HTMLElement;
                    if (
                      targetEl.tagName === "INPUT" ||
                      targetEl.tagName === "BUTTON" ||
                      targetEl.closest("button")
                    ) {
                      return;
                    }
                    swipeStartRef.current = { key, startX: e.clientX, pointerId: e.pointerId };
                  };

                  const onRowPointerMove = (e: PointerEvent<HTMLDivElement>) => {
                    const active = swipeStartRef.current;
                    if (!active || active.key !== key) return;
                    const dx = Math.max(0, Math.min(130, e.clientX - active.startX));
                    if (dx > 6) {
                      setSwipeState({ key, dx });
                    }
                  };

                  const onRowPointerEnd = () => {
                    const active = swipeStartRef.current;
                    if (!active || active.key !== key) return;
                    const finalDx = swipeState?.key === key ? swipeState.dx : 0;
                    swipeStartRef.current = null;
                    setSwipeState(null);
                    if (finalDx >= 78) {
                      void handleCompleteSet(exerciseIndex, setItem.setNumber, isCompleted, true);
                    }
                  };

                  return (
                    <div key={key} className="sl-swipe-shell">
                      <div className="sl-swipe-backdrop">
                        <Check size={16} />
                        <span>{swipeDx >= 78 ? "Release to Complete Set" : "Swipe to Complete"}</span>
                      </div>
                      <div
                        ref={(el) => {
                          setRowRefs.current[key] = el;
                        }}
                        onPointerDown={onRowPointerDown}
                        onPointerMove={onRowPointerMove}
                        onPointerUp={onRowPointerEnd}
                        onPointerCancel={onRowPointerEnd}
                        style={{
                          position: "relative",
                          display: "flex",
                          flexDirection: "column",
                          gap: 10,
                          borderRadius: 18,
                          padding: 14,
                          transform: `translateX(${swipeDx}px)`,
                          transition: swipeDx === 0 ? "transform 0.22s cubic-bezier(0.16, 1, 0.3, 1)" : "none",
                          touchAction: "pan-y",
                          border: `1px solid ${
                            isActiveSet
                              ? "var(--accent)"
                              : isCompleted
                                ? "rgba(74, 222, 128, 0.25)"
                                : "var(--border)"
                          }`,
                          background: isActiveSet
                            ? "rgba(216, 242, 85, 0.08)"
                            : isCompleted
                              ? "rgba(18, 28, 22, 0.96)"
                              : "var(--surface-interactive)"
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
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <AppText variant="label" weight="bold" className="mono-num">
                            Set {setItem.setNumber}
                          </AppText>
                          <AppText variant="caption" color="var(--text-faint)">
                            Target {setItem.targetReps}
                          </AppText>
                        </div>

                        {isCompleted ? (
                          <div style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                            <Check size={14} color="var(--success)" />
                            <AppText variant="caption" weight="bold" color="var(--success)">
                              {isDirty ? "Modified" : "Logged"}
                            </AppText>
                          </div>
                        ) : isActiveSet ? (
                          <AppText variant="caption" weight="bold" color="var(--accent)">
                            Current Set
                          </AppText>
                        ) : null}
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr auto",
                          gap: 10,
                          alignItems: "stretch"
                        }}
                      >
                        <div
                          style={{
                            minHeight: 56,
                            borderRadius: 14,
                            padding: "8px 12px",
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "space-between",
                            border: `1px solid ${
                              focusedField === `${key}-weight` ? "var(--accent)" : "var(--border)"
                            }`,
                            background: "var(--surface-default)"
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center"
                            }}
                          >
                            <AppText variant="caption" color="var(--text-faint)">
                              Weight (kg)
                            </AppText>
                            <div style={{ display: "flex", gap: 4 }}>
                              <button
                                type="button"
                                onClick={() => stepWeight(key, -2.5)}
                                aria-label="Decrease weight by 2.5 kg"
                                style={{
                                  width: 24,
                                  height: 22,
                                  borderRadius: 6,
                                  border: "1px solid var(--border)",
                                  fontSize: 12,
                                  color: "var(--text-muted)"
                                }}
                              >
                                -
                              </button>
                              <button
                                type="button"
                                onClick={() => stepWeight(key, 2.5)}
                                aria-label="Increase weight by 2.5 kg"
                                style={{
                                  width: 24,
                                  height: 22,
                                  borderRadius: 6,
                                  border: "1px solid var(--border)",
                                  fontSize: 12,
                                  color: "var(--text-muted)"
                                }}
                              >
                                +
                              </button>
                            </div>
                          </div>
                          <input
                            ref={(el) => {
                              weightRefs.current[key] = el;
                            }}
                            type="text"
                            inputMode="decimal"
                            className="mono-num"
                            value={currentInput.weight}
                            onChange={(e) => handleInputChange(key, "weight", e.target.value)}
                            onKeyDown={(e) => handleKeyDownWeight(e, key)}
                            placeholder="0"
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
                              fontSize: 17,
                              fontWeight: 700
                            }}
                          />
                        </div>

                        <div
                          style={{
                            minHeight: 56,
                            borderRadius: 14,
                            padding: "8px 12px",
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "space-between",
                            border: `1px solid ${
                              focusedField === `${key}-reps` ? "var(--accent)" : "var(--border)"
                            }`,
                            background: "var(--surface-default)"
                          }}
                        >
                          <AppText variant="caption" color="var(--text-faint)">
                            Reps
                          </AppText>
                          <input
                            ref={(el) => {
                              repsRefs.current[key] = el;
                            }}
                            type="text"
                            inputMode="numeric"
                            className="mono-num"
                            value={currentInput.reps}
                            onChange={(e) => handleInputChange(key, "reps", e.target.value)}
                            onKeyDown={(e) =>
                              handleKeyDownReps(e, exerciseIndex, setItem.setNumber, isCompleted)
                            }
                            placeholder="0"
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
                              fontSize: 17,
                              fontWeight: 700
                            }}
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            handleCompleteSet(exerciseIndex, setItem.setNumber, isCompleted)
                          }
                          aria-label={
                            isCompleted
                              ? isDirty
                                ? `Update Set ${setItem.setNumber}`
                                : `Re-save Set ${setItem.setNumber}`
                              : `Finish Set ${setItem.setNumber}`
                          }
                          className={isRecentlyCompleted ? "anim-check-pop" : ""}
                          style={{
                            minWidth: 96,
                            padding: "0 12px",
                            minHeight: 56,
                            borderRadius: 14,
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 6,
                            fontSize: 13,
                            fontWeight: 700,
                            whiteSpace: "nowrap",
                            color: isCompleted && !isDirty ? "var(--success)" : "var(--ink-dark)",
                            border:
                              isCompleted && !isDirty ? "1px solid rgba(74, 222, 128, 0.35)" : "none",
                            background:
                              isCompleted && !isDirty
                                ? "var(--success-soft)"
                                : "var(--accent)"
                          }}
                        >
                          <Check
                            size={16}
                            color={isCompleted && !isDirty ? "var(--success)" : "var(--ink-dark)"}
                            strokeWidth={2.5}
                          />
                          <span>
                            {isCompleted ? (isDirty ? "Update" : "Done") : "Finish Set"}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => addSetToExercise(exerciseIndex)}
                style={{
                  alignSelf: "flex-start",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  minHeight: 40,
                  padding: "6px 14px",
                  borderRadius: 999,
                  border: "1px solid var(--border)",
                  color: "var(--text-muted)",
                  fontSize: 13,
                  fontWeight: 600
                }}
              >
                <Plus size={14} />
                <span>Add Set</span>
              </button>
            </Card>
          );
        })}
      </div>

      <div className="sl-sticky-finish">
        <div className="sl-sticky-finish-inner">
          <div style={{ display: "flex", flexDirection: "column", paddingLeft: 10, minWidth: 90 }}>
            <AppText variant="caption" color="var(--text-faint)">
              Logged
            </AppText>
            <AppText variant="label" weight="bold" className="mono-num">
              {completedSets}/{totalSets} sets
            </AppText>
          </div>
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
      </div>

      <RestTimerModal
        visible={restVisible}
        seconds={restSeconds}
        totalSeconds={restTotalSeconds}
        muted={timerMuted}
        onToggleMute={() => setTimerMuted((m) => !m)}
        nextExerciseLabel={upcomingExerciseLabel}
        onSkip={() => {
          setRestVisible(false);
          setUpcomingExerciseLabel(null);
        }}
        onAdjustTime={(delta) => {
          setRestSeconds((current) => {
            const next = Math.max(0, current + delta);
            if (next === 0) {
              setRestVisible(false);
              setUpcomingExerciseLabel(null);
            }
            return next;
          });
          if (delta > 0) {
            setRestTotalSeconds((t) => Math.max(t, restSeconds + delta));
          }
        }}
      />

      <VideoDemoModal
        visible={Boolean(videoExercise)}
        exercise={videoExercise}
        onClose={() => setVideoExercise(null)}
      />

      <AiFormCameraModal
        visible={Boolean(formCamTarget)}
        exerciseName={formCamTarget?.exerciseName ?? "Exercise"}
        targetReps={formCamTarget?.targetReps ?? "10"}
        onApplyReps={(reps) => {
          if (!formCamTarget) return;
          const key = `${formCamTarget.exerciseIndex}-${formCamTarget.setNumber}`;
          setInputs((curr) => ({
            ...curr,
            [key]: {
              weight: curr[key]?.weight || "20",
              reps: String(reps)
            }
          }));
        }}
        onClose={() => setFormCamTarget(null)}
      />

      <WorkoutSuccessOverlay visible={showSuccess} />

      <ConfirmDialog
        visible={dialog?.type === "validation"}
        title="Finish the set details"
        message="Enter positive weight and reps before marking the set complete."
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
            ? "Some sets are still empty. You can still save the workout, but those sets won't count toward volume."
            : "Your workout will be saved to your SetLog account and your streak will update."
        }
        confirmLabel="Finish"
        cancelLabel="Cancel"
        onConfirm={handleConfirmFinish}
        onCancel={() => setDialog(null)}
      />
    </Screen>
  );
};
