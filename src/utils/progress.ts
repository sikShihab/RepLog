import {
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

      return {
        label: formatShortDate(workout.date),
        value: Math.max(...exercise.sets.map((set) => set.weight), 0)
      };
    })
    .filter((point): point is ProgressPoint => point !== null);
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
  const completionRate = completedSets.filter((set) => set.reps > 0).length / completedSets.length;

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
