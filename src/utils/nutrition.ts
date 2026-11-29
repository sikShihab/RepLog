import { ExperienceLevel, FitnessGoal, WorkoutPlanType } from "@/types";

export interface NutritionTargets {
  dailyIntakeCalories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  recommendedSplit: WorkoutPlanType;
  goalSummary: string;
}

export const computeNutritionTargets = (params: {
  age: number;
  weight: number;
  height: number;
  goal: FitnessGoal;
  level: ExperienceLevel;
}): NutritionTargets => {
  const age = Math.min(120, Math.max(10, Number(params.age) || 26));
  const weight = Math.min(400, Math.max(20, Number(params.weight) || 75));
  const height = Math.min(260, Math.max(80, Number(params.height) || 175));

  const bmr = 10 * weight + 6.25 * height - 5 * age + 5;
  const activityFactor =
    params.level === "advanced" ? 1.62 : params.level === "intermediate" ? 1.52 : 1.42;
  const maintenance = bmr * activityFactor;

  let dailyIntakeCalories = maintenance;
  let proteinFactor = 1.9;
  let recommendedSplit: WorkoutPlanType = "Push";
  let goalSummary = "Balanced maintenance + strength output";

  if (params.goal === "muscle_gain") {
    dailyIntakeCalories = maintenance + 280;
    proteinFactor = 2.0;
    recommendedSplit = params.level === "beginner" ? "Full Body" : "Push";
    goalSummary = "Lean surplus (+280 kcal) for hypertrophy";
  } else if (params.goal === "fat_loss") {
    dailyIntakeCalories = Math.max(1350, maintenance - 420);
    proteinFactor = 2.1;
    recommendedSplit = "Full Body";
    goalSummary = "Controlled deficit (-420 kcal) keeping muscle";
  } else {
    dailyIntakeCalories = maintenance + 120;
    proteinFactor = 1.9;
    recommendedSplit = params.level === "beginner" ? "Full Body" : "Legs";
    goalSummary = "Performance fuel (+120 kcal) for heavy lifts";
  }

  const roundedCalories = Math.round(dailyIntakeCalories / 10) * 10;
  const proteinGrams = Math.round(weight * proteinFactor);
  const fatGrams = Math.round((roundedCalories * 0.27) / 9);
  const carbsGrams = Math.max(
    50,
    Math.round((roundedCalories - proteinGrams * 4 - fatGrams * 9) / 4)
  );

  return {
    dailyIntakeCalories: roundedCalories,
    proteinGrams,
    carbsGrams,
    fatGrams,
    recommendedSplit,
    goalSummary
  };
};
