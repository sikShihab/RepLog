export type FitnessGoal = "muscle_gain" | "fat_loss" | "strength";
export type ExperienceLevel = "beginner" | "intermediate" | "advanced";
export type WorkoutPlanType = "Push" | "Pull" | "Legs" | "Full Body";

export interface AppUser {
  id: string;
  email: string;
  name: string;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  age: number;
  weight: number;
  height: number;
  goal: FitnessGoal;
  level: ExperienceLevel;
  onboardingCompleted: boolean;
}

export interface ExerciseTemplate {
  id: string;
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
  tips: string[];
  youtubeId: string;
  primaryMuscle: string;
}

export interface WorkoutPlan {
  type: WorkoutPlanType;
  durationMinutes: number;
  exercises: ExerciseTemplate[];
}

export interface LoggedSet {
  setNumber: number;
  targetReps: string;
  reps: number;
  weight: number;
  completedAt: string;
}

export interface LoggedExercise {
  exerciseId: string;
  exerciseName: string;
  restSeconds: number;
  sets: LoggedSet[];
}

export interface WorkoutRecord {
  id: string;
  userId: string;
  date: string;
  planType: WorkoutPlanType;
  durationMinutes: number;
  exercises: LoggedExercise[];
  totalVolume: number;
  completed: boolean;
}

export interface ActiveWorkoutDraft {
  id: string;
  userId: string;
  startedAt: string;
  updatedAt: string;
  planType: WorkoutPlanType;
  durationMinutes: number;
  exercises: LoggedExercise[];
  currentExerciseIndex: number;
  currentSetNumber: number;
}

export interface ProgressPoint {
  label: string;
  value: number;
}

export interface ProgressStats {
  totalWorkouts: number;
  totalVolume: number;
  personalRecords: number;
}

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface SignUpPayload extends AuthCredentials {
  name: string;
  age: number;
  weight: number;
  height: number;
}

export interface OnboardingPayload {
  goal: FitnessGoal;
  level: ExperienceLevel;
}

export interface ProgressInsight {
  title: string;
  body: string;
  tone: "positive" | "caution";
}
