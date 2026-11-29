import {
  LoggedSet,
  ProgressInsight,
  ProgressPoint,
  ProgressStats,
  WorkoutPlan,
  WorkoutRecord
} from "@/types";
import { differenceInDays, formatShortDate } from "@/utils/date";

export const createDraftFromPlan = (plan: WorkoutPlan, userId: string) => ({
  id: `draft-${Date.now()}`,
  userId,
  startedAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  planType: plan.type,
  durationMinutes: plan.durationMinutes,
  currentExerciseIndex: 0,
  currentSetNumber: 1,
  exercises: plan.exercises.map((exercise) => ({
    exerciseId: exercise.id,
    exerciseName: exercise.name,
    restSeconds: exercise.restSeconds,
    sets: Array.from({ length: exercise.sets }, (_, index) => ({
      setNumber: index + 1,
      targetReps: exercise.reps,
      reps: 0,
      weight: 0,
      completedAt: ""
    }))
  }))
});

export const estimateOneRepMax = (weight: number, reps: number) => {
  if (weight <= 0 || reps <= 0) {
    return 0;
  }
  if (reps === 1) {
    return Math.round(weight);
  }
  return Math.round(weight * (1 + reps / 30));
};

export const calculateVolume = (history: WorkoutRecord[]) =>
  history.reduce(
    (workoutTotal, workout) =>
      workoutTotal +
      workout.exercises.reduce(
        (exerciseTotal, exercise) =>
          exerciseTotal +
          exercise.sets.reduce(
            (setTotal, currentSet) => setTotal + currentSet.reps * currentSet.weight,
            0
          ),
        0
      ),
    0
  );

export const buildProgressStats = (history: WorkoutRecord[]): ProgressStats => {
  const bestWeightByExercise = new Map<string, number>();

  history.forEach((workout) => {
    workout.exercises.forEach((exercise) => {
      const best = Math.max(...exercise.sets.map((entry) => entry.weight), 0);
      if (best <= 0) return;
      const current = bestWeightByExercise.get(exercise.exerciseName) ?? 0;
      if (best > current) {
        bestWeightByExercise.set(exercise.exerciseName, best);
      }
    });
  });

  return {
    totalWorkouts: history.length,
    totalVolume: calculateVolume(history),
    personalRecords: bestWeightByExercise.size
  };
};

export interface PersonalRecordItem {
  exerciseName: string;
  bestWeight: number;
  bestReps: number;
  estimated1RM: number;
  date: string;
}

export const buildPersonalRecords = (history: WorkoutRecord[]): PersonalRecordItem[] => {
  const map = new Map<string, PersonalRecordItem>();

  history.forEach((workout) => {
    workout.exercises.forEach((exercise) => {
      exercise.sets.forEach((setItem) => {
        if (setItem.weight <= 0 || setItem.reps <= 0) return;
        const est = estimateOneRepMax(setItem.weight, setItem.reps);
        const existing = map.get(exercise.exerciseName);
        if (
          !existing ||
          setItem.weight > existing.bestWeight ||
          (setItem.weight === existing.bestWeight && setItem.reps > existing.bestReps)
        ) {
          map.set(exercise.exerciseName, {
            exerciseName: exercise.exerciseName,
            bestWeight: setItem.weight,
            bestReps: setItem.reps,
            estimated1RM: est,
            date: workout.date
          });
        }
      });
    });
  });

  return Array.from(map.values()).sort((a, b) => b.estimated1RM - a.estimated1RM);
};

export const getTrackedExerciseNames = (history: WorkoutRecord[]): string[] => {
  const counts = new Map<string, number>();

  history.forEach((workout) => {
    workout.exercises.forEach((exercise) => {
      const hasLogged = exercise.sets.some((s) => s.weight > 0 && s.reps > 0);
      if (hasLogged) {
        counts.set(exercise.exerciseName, (counts.get(exercise.exerciseName) ?? 0) + 1);
      }
    });
  });

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name]) => name);
};

export const getLastExercisePerformance = (
  history: WorkoutRecord[],
  exerciseName: string
): { bestWeight: number; bestReps: number; date: string; sets: LoggedSet[] } | null => {
  const ordered = [...history].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  for (const workout of ordered) {
    const found = workout.exercises.find((e) => e.exerciseName === exerciseName);
    if (!found) continue;
    const logged = found.sets.filter((s) => s.weight > 0 && s.reps > 0);
    if (!logged.length) continue;

    const top = logged.reduce((best, curr) =>
      curr.weight > best.weight || (curr.weight === best.weight && curr.reps > best.reps)
        ? curr
        : best
    );

    return {
      bestWeight: top.weight,
      bestReps: top.reps,
      date: workout.date,
      sets: logged
    };
  }

  return null;
};

export const buildWeightProgression = (
  history: WorkoutRecord[],
  exerciseName?: string
): ProgressPoint[] => {
  const ordered = [...history].sort(
    (left, right) => new Date(left.date).getTime() - new Date(right.date).getTime()
  );

  return ordered
    .map((workout) => {
      const exercise = workout.exercises.find(
        (entry) => !exerciseName || entry.exerciseName === exerciseName
      );

      if (!exercise) {
        return null;
      }

      const maxWeight = Math.max(...exercise.sets.map((set) => set.weight), 0);
      if (maxWeight <= 0) {
        return null;
      }

      return {
        label: formatShortDate(workout.date),
        value: maxWeight
      };
    })
    .filter((point): point is ProgressPoint => point !== null);
};

export const buildVolumeProgression = (history: WorkoutRecord[]): ProgressPoint[] => {
  const ordered = [...history].sort(
    (left, right) => new Date(left.date).getTime() - new Date(right.date).getTime()
  );

  return ordered.map((workout) => ({
    label: formatShortDate(workout.date),
    value: Math.round(workout.totalVolume)
  }));
};

export const calculateStreak = (history: WorkoutRecord[]) => {
  if (!history.length) {
    return 0;
  }

  const days = Array.from(
    new Set(
      history
        .map((workout) => new Date(workout.date).toDateString())
        .sort((left, right) => new Date(right).getTime() - new Date(left).getTime())
    )
  );

  const today = new Date().toDateString();
  const mostRecent = days[0];

  if (differenceInDays(today, mostRecent) > 1) {
    return 0;
  }

  let streak = 1;

  for (let index = 1; index < days.length; index += 1) {
    const previous = days[index - 1];
    const current = days[index];

    if (differenceInDays(previous, current) === 1) {
      streak += 1;
    } else {
      break;
    }
  }

  return streak;
};

export const getLatestInsight = (history: WorkoutRecord[]): ProgressInsight => {
  const latestWorkout = [...history].sort(
    (left, right) => new Date(right.date).getTime() - new Date(left.date).getTime()
  )[0];

  if (!latestWorkout) {
    return {
      title: "Start your first streak",
      body: "Finish today's workout and SetLog will begin tailoring smart progression suggestions.",
      tone: "positive"
    };
  }

  const completedSets = latestWorkout.exercises.flatMap((exercise) => exercise.sets);
  const completionRate =
    completedSets.length > 0
      ? completedSets.filter((set) => set.reps > 0).length / completedSets.length
      : 0;

  if (completionRate >= 0.95) {
    return {
      title: "You did great last session",
      body: "Try increasing your top set by 2.5 kg today if your form felt solid.",
      tone: "positive"
    };
  }

  return {
    title: "Keep the groove sharp",
    body: "If the last workout felt tough, repeat the same weight and focus on crisp reps today.",
    tone: "caution"
  };
};

export interface DailySummaryPoint {
  dateKey: string;
  shortLabel: string;
  fullLabel: string;
  volume: number;
  workouts: number;
  caloriesBurned: number;
  durationMinutes: number;
}

export interface ThirtyDaySummary {
  days: DailySummaryPoint[];
  totalVolume: number;
  totalWorkouts: number;
  activeDays: number;
  totalMinutes: number;
  peakDailyVolume: number;
  peakDailyWorkouts: number;
}

export const buildLast30DaysSummary = (
  history: WorkoutRecord[],
  referenceDate = new Date()
): ThirtyDaySummary => {
  const end = new Date(referenceDate);
  end.setHours(23, 59, 59, 999);

  const dayMap = new Map<string, DailySummaryPoint>();
  const orderedKeys: string[] = [];

  for (let offset = 29; offset >= 0; offset -= 1) {
    const d = new Date(end);
    d.setDate(end.getDate() - offset);
    const key = d.toDateString();
    orderedKeys.push(key);
    dayMap.set(key, {
      dateKey: key,
      shortLabel: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      fullLabel: d.toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric"
      }),
      volume: 0,
      workouts: 0,
      caloriesBurned: 0,
      durationMinutes: 0
    });
  }

  history.forEach((workout) => {
    const workoutDate = new Date(workout.date);
    const key = workoutDate.toDateString();
    const bucket = dayMap.get(key);
    if (!bucket) return;

    const workoutVol =
      workout.totalVolume > 0
        ? workout.totalVolume
        : workout.exercises.reduce(
            (sum, ex) =>
              sum + ex.sets.reduce((sSum, s) => sSum + s.reps * s.weight, 0),
            0
          );

    bucket.volume += Math.round(workoutVol);
    bucket.workouts += 1;
    bucket.caloriesBurned += workout.caloriesBurned ?? Math.round(workout.durationMinutes * 7);
    bucket.durationMinutes += workout.durationMinutes;
  });

  const days = orderedKeys.map((key) => dayMap.get(key)!);
  const totalVolume = days.reduce((sum, d) => sum + d.volume, 0);
  const totalWorkouts = days.reduce((sum, d) => sum + d.workouts, 0);
  const activeDays = days.filter((d) => d.workouts > 0).length;
  const totalMinutes = days.reduce((sum, d) => sum + d.durationMinutes, 0);
  const peakDailyVolume = Math.max(...days.map((d) => d.volume), 0);
  const peakDailyWorkouts = Math.max(...days.map((d) => d.workouts), 0);

  return {
    days,
    totalVolume,
    totalWorkouts,
    activeDays,
    totalMinutes,
    peakDailyVolume,
    peakDailyWorkouts
  };
};

