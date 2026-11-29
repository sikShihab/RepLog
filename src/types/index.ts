export type FitnessGoal = "muscle_gain" | "fat_loss" | "strength";
export type ExperienceLevel = "beginner" | "intermediate" | "advanced";
export type WorkoutPlanType = "Push" | "Pull" | "Legs" | "Full Body";
export type MealSlot = "breakfast" | "lunch" | "dinner" | "snack";
export type MealSource = "ai_camera" | "manual";
export type WearableProvider = "apple_health" | "garmin" | "health_connect" | "ble_sensor";
export type RouteActivityType = "run" | "ride";

export interface AppUser {
  id: string;
  email: string;
  name: string;
  photoURL: string;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  photoURL: string;
  age: number;
  weight: number;
  height: number;
  goal: FitnessGoal;
  level: ExperienceLevel;
  dailyCalorieTarget: number;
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
  caloriesBurned: number;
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

export interface DailyMeal {
  id: string;
  userId: string;
  date: string;
  mealSlot: MealSlot;
  foodName: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  portionSummary: string;
  source: MealSource;
}

export interface MealAnalysisResult {
  foodName: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  portionSummary: string;
  confidence: "high" | "medium" | "low";
  tip: string;
}

export interface HydrationLog {
  id: string;
  userId: string;
  dateKey: string;
  glasses: number;
  glassMl: number;
  goalGlasses: number;
  updatedAt?: string;
}

export interface WearableSnapshot {
  id: string;
  userId: string;
  provider: WearableProvider;
  heartRateBpm: number;
  restingHr: number;
  sleepHours: number;
  stressLevel: number;
  hrvMs: number;
  recoveryScore: number;
  syncedAt: string;
}

export interface AdaptiveWorkoutStatus {
  mode: "peak" | "standard" | "recovery";
  intensityScale: number;
  extraRestSeconds: number;
  headline: string;
  reason: string;
}

export interface ReadinessBreakdown {
  score: number;
  sleepHours: number;
  sleepScore: number;
  sleepQualityLabel: "Optimal" | "Solid" | "Light" | "Sleep Debt";
  intensityTag: string;
  intensityColor: string;
  summary: string;
}

export interface SpotifyTrackSummary {
  trackName: string;
  artistName: string;
  albumArt?: string;
  spotifyUrl?: string;
}

export interface SpotifyIntegrationStatus {
  configured: boolean;
  connected: boolean;
  displayName?: string;
  product?: string;
  redirectUrls: string[];
  nowPlaying?: {
    isPlaying: boolean;
    track: SpotifyTrackSummary | null;
  } | null;
}

export interface ConnectorPreferences {
  autoSyncEnabled: boolean;
  preferredProvider: WearableProvider;
  appleFitnessConnected: boolean;
  healthConnectConnected: boolean;
  garminConnected: boolean;
  lastAutoSyncAt: string | null;
  lastSleepImportedAt: string | null;
}

export interface RoutePoint {
  lat: number;
  lng: number;
  ele: number;
  hr: number;
  speedKmh: number;
}

export interface RouteActivity {
  id: string;
  userId: string;
  title: string;
  activityType: RouteActivityType;
  date: string;
  distanceKm: number;
  durationSeconds: number;
  elevationGainM: number;
  avgHeartRate: number;
  avgPaceMinKm: number;
  isPersonalBest: boolean;
  points: RoutePoint[];
}

export interface FormAnalysisResult {
  postureStatus: "good" | "warning";
  formScore: number;
  cue: string;
  correction: string;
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

export interface OnboardingPayload {
  goal: FitnessGoal;
  level: ExperienceLevel;
  age: number;
  weight: number;
  height: number;
  dailyCalorieTarget: number;
}

export interface ProgressInsight {
  title: string;
  body: string;
  tone: "positive" | "caution";
}
