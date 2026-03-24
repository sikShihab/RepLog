import { FitnessGoal, WorkoutPlanType } from "@/types";

export const motivationalLines = [
  "Small reps become big results. Stay with it.",
  "Consistency beats intensity when intensity fades.",
  "Today's workout is tomorrow's confidence.",
  "Your next PR starts with the set in front of you."
];

export const goalLabels: Record<FitnessGoal, string> = {
  muscle_gain: "Muscle Gain",
  fat_loss: "Fat Loss",
  strength: "Strength"
};

export const levelLabels = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced"
};

export const workoutTaglines: Record<WorkoutPlanType, string> = {
  Push: "Build chest, shoulders, and triceps strength.",
  Pull: "Train your back, biceps, and posture.",
  Legs: "Drive lower-body power and balance.",
  "Full Body": "A complete session when time is tight."
};

export const storeSlides = [
  {
    title: "Track Every Rep",
    subtitle: "Never lose your progress."
  },
  {
    title: "Follow Structured Workouts",
    subtitle: "No trainer? No problem."
  },
  {
    title: "Log Sets in Seconds",
    subtitle: "Fast, simple, no distractions."
  },
  {
    title: "See Your Progress",
    subtitle: "Stay consistent and improve."
  }
];
