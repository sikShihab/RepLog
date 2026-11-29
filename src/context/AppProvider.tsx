import { createContext, PropsWithChildren, useEffect, useMemo, useState } from "react";

import { workoutPlans } from "@/constants/plans";
import { authRepository } from "@/lib/repositories/authRepository";
import { hydrationRepository, toDateKey } from "@/lib/repositories/hydrationRepository";
import { mealRepository } from "@/lib/repositories/mealRepository";
import { routeRepository } from "@/lib/repositories/routeRepository";
import { wearableRepository } from "@/lib/repositories/wearableRepository";
import { workoutRepository } from "@/lib/repositories/workoutRepository";
import {
  ActiveWorkoutDraft,
  AdaptiveWorkoutStatus,
  AppUser,
  DailyMeal,
  HydrationLog,
  LoggedSet,
  MealSlot,
  MealSource,
  OnboardingPayload,
  RouteActivity,
  UserProfile,
  WearableProvider,
  WearableSnapshot,
  WorkoutPlanType,
  WorkoutRecord
} from "@/types";
import { createDraftFromPlan } from "@/utils/progress";
import {
  adaptPlanForWearable,
  computeAdaptiveWorkoutStatus,
  computeRecoveryScore
} from "@/utils/wearableAdapt";

interface AddMealPayload {
  mealSlot: MealSlot;
  foodName: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  portionSummary: string;
  source: MealSource;
  date?: string;
}

interface SyncWearablePayload {
  provider: WearableProvider;
  heartRateBpm: number;
  restingHr: number;
  sleepHours: number;
  stressLevel: number;
  hrvMs: number;
}

interface AppContextValue {
  initializing: boolean;
  user: AppUser | null;
  profile: UserProfile | null;
  workoutHistory: WorkoutRecord[];
  activeWorkout: ActiveWorkoutDraft | null;
  meals: DailyMeal[];
  hydrationLogs: HydrationLog[];
  wearables: WearableSnapshot[];
  latestWearable: WearableSnapshot | null;
  adaptiveStatus: AdaptiveWorkoutStatus;
  forceFullIntensity: boolean;
  setForceFullIntensity: (force: boolean) => void;
  routes: RouteActivity[];
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  finishOnboarding: (payload: OnboardingPayload) => Promise<void>;
  updateProfile: (payload: Partial<UserProfile>) => Promise<void>;
  startWorkout: (type: WorkoutPlanType) => Promise<void>;
  updateSet: (
    exerciseIndex: number,
    setNumber: number,
    payload: Pick<LoggedSet, "reps" | "weight">
  ) => Promise<void>;
  addSetToExercise: (exerciseIndex: number) => Promise<void>;
  setWorkoutPosition: (exerciseIndex: number, setNumber: number) => Promise<void>;
  finishWorkout: () => Promise<void>;
  discardWorkout: () => Promise<void>;
  deleteWorkout: (workoutId: string) => Promise<void>;
  addMeal: (payload: AddMealPayload) => Promise<void>;
  deleteMeal: (mealId: string) => Promise<void>;
  updateHydration: (payload: {
    dateKey: string;
    glasses: number;
    glassMl?: number;
    goalGlasses?: number;
  }) => Promise<void>;
  syncWearable: (payload: SyncWearablePayload) => Promise<void>;
  saveRoute: (route: Omit<RouteActivity, "id" | "userId"> & { id?: string }) => Promise<RouteActivity | null>;
  deleteRoute: (routeId: string) => Promise<void>;
}

export const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider = ({ children }: PropsWithChildren) => {
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<AppUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [workoutHistory, setWorkoutHistory] = useState<WorkoutRecord[]>([]);
  const [activeWorkout, setActiveWorkout] = useState<ActiveWorkoutDraft | null>(null);
  const [meals, setMeals] = useState<DailyMeal[]>([]);
  const [hydrationLogs, setHydrationLogs] = useState<HydrationLog[]>([]);
  const [wearables, setWearables] = useState<WearableSnapshot[]>([]);
  const [routes, setRoutes] = useState<RouteActivity[]>([]);
  const [forceFullIntensity, setForceFullIntensity] = useState(false);

  useEffect(() => {
    let unsubProfile: (() => void) | undefined;
    let unsubHistory: (() => void) | undefined;
    let unsubDraft: (() => void) | undefined;
    let unsubMeals: (() => void) | undefined;
    let unsubHydration: (() => void) | undefined;
    let unsubWearables: (() => void) | undefined;
    let unsubRoutes: (() => void) | undefined;

    const unsubAuth = authRepository.onAuthStateChange((nextUser) => {
      unsubProfile?.();
      unsubHistory?.();
      unsubDraft?.();
      unsubMeals?.();
      unsubHydration?.();
      unsubWearables?.();
      unsubRoutes?.();

      setUser(nextUser);

      if (!nextUser) {
        setProfile(null);
        setWorkoutHistory([]);
        setActiveWorkout(null);
        setMeals([]);
        setHydrationLogs([]);
        setWearables([]);
        setRoutes([]);
        setInitializing(false);
        return;
      }

      setInitializing(true);

      authRepository
        .ensureUserProfile(nextUser)
        .then((ensuredProfile) => {
          setProfile(ensuredProfile);

          unsubProfile = authRepository.subscribeToProfile(nextUser.id, (liveProfile) => {
            if (liveProfile) {
              setProfile(liveProfile);
            }
          });

          unsubHistory = workoutRepository.subscribeToWorkoutHistory(nextUser.id, (history) => {
            setWorkoutHistory(history);
          });

          unsubDraft = workoutRepository.subscribeToActiveDraft(nextUser.id, (draft) => {
            setActiveWorkout(draft);
          });

          unsubMeals = mealRepository.subscribeToMeals(nextUser.id, (liveMeals) => {
            setMeals(liveMeals);
          });

          unsubHydration = hydrationRepository.subscribeToHydration(nextUser.id, (liveHydration) => {
            setHydrationLogs(liveHydration);
          });

          unsubWearables = wearableRepository.subscribeToWearables(nextUser.id, (liveWearables) => {
            setWearables(liveWearables);
          });

          unsubRoutes = routeRepository.subscribeToRoutes(nextUser.id, (liveRoutes) => {
            setRoutes(liveRoutes);
          });

          setInitializing(false);
        })
        .catch(() => {
          setInitializing(false);
        });
    });

    return () => {
      unsubAuth();
      unsubProfile?.();
      unsubHistory?.();
      unsubDraft?.();
      unsubMeals?.();
      unsubHydration?.();
      unsubWearables?.();
      unsubRoutes?.();
    };
  }, []);

  const latestWearable = wearables[0] ?? null;

  const adaptiveStatus = useMemo(() => {
    const base = computeAdaptiveWorkoutStatus(latestWearable);
    if (forceFullIntensity && base.mode === "recovery") {
      return {
        mode: "standard",
        intensityScale: 1,
        extraRestSeconds: 0,
        headline: "Manual Full Intensity Override",
        reason: "Recovery recommendation overridden by user — monitor perceived exertion."
      } satisfies AdaptiveWorkoutStatus;
    }
    return base;
  }, [latestWearable, forceFullIntensity]);

  const signInWithGoogle = async () => {
    await authRepository.signInWithGoogle();
  };

  const signOut = async () => {
    await authRepository.signOut();
  };

  const finishOnboarding = async (payload: OnboardingPayload) => {
    if (!user) return;
    await authRepository.completeOnboarding(user.id, payload);
  };

  const updateProfile = async (payload: Partial<UserProfile>) => {
    if (!user) return;
    await authRepository.updateProfile(user.id, payload);
  };

  const startWorkout = async (type: WorkoutPlanType) => {
    if (!user) return;
    const basePlan = workoutPlans.find((entry) => entry.type === type);
    if (!basePlan) return;

    const adaptedPlan = adaptPlanForWearable(basePlan, adaptiveStatus);
    const draft = {
      ...createDraftFromPlan(adaptedPlan, user.id),
      id: "current"
    };
    setActiveWorkout(draft);
    await workoutRepository.startOrReplaceDraft(draft);
  };

  const updateSet = async (
    exerciseIndex: number,
    setNumber: number,
    payload: Pick<LoggedSet, "reps" | "weight">
  ) => {
    if (!activeWorkout || !user) return;

    const nextExercises = activeWorkout.exercises.map((exercise, currentExerciseIndex) => {
      if (currentExerciseIndex !== exerciseIndex) return exercise;

      return {
        ...exercise,
        sets: exercise.sets.map((currentSet) =>
          currentSet.setNumber === setNumber
            ? {
                ...currentSet,
                ...payload,
                completedAt: new Date().toISOString()
              }
            : currentSet
        )
      };
    });

    const nextDraft: ActiveWorkoutDraft = {
      ...activeWorkout,
      exercises: nextExercises,
      updatedAt: new Date().toISOString()
    };

    setActiveWorkout(nextDraft);
    await workoutRepository.updateActiveDraftProgress(user.id, {
      exercises: nextExercises,
      currentExerciseIndex: nextDraft.currentExerciseIndex,
      currentSetNumber: nextDraft.currentSetNumber
    });
  };

  const addSetToExercise = async (exerciseIndex: number) => {
    if (!activeWorkout || !user) return;

    const nextExercises = activeWorkout.exercises.map((exercise, idx) => {
      if (idx !== exerciseIndex || exercise.sets.length >= 20) return exercise;
      const lastSet = exercise.sets[exercise.sets.length - 1];
      return {
        ...exercise,
        sets: [
          ...exercise.sets,
          {
            setNumber: exercise.sets.length + 1,
            targetReps: lastSet?.targetReps ?? "8-12",
            reps: 0,
            weight: 0,
            completedAt: ""
          }
        ]
      };
    });

    const nextDraft: ActiveWorkoutDraft = {
      ...activeWorkout,
      exercises: nextExercises,
      updatedAt: new Date().toISOString()
    };

    setActiveWorkout(nextDraft);
    await workoutRepository.updateActiveDraftProgress(user.id, {
      exercises: nextExercises,
      currentExerciseIndex: nextDraft.currentExerciseIndex,
      currentSetNumber: nextDraft.currentSetNumber
    });
  };

  const setWorkoutPosition = async (exerciseIndex: number, setNumber: number) => {
    if (!activeWorkout || !user) return;

    const nextDraft: ActiveWorkoutDraft = {
      ...activeWorkout,
      currentExerciseIndex: exerciseIndex,
      currentSetNumber: setNumber,
      updatedAt: new Date().toISOString()
    };

    setActiveWorkout(nextDraft);
    await workoutRepository.updateActiveDraftProgress(user.id, {
      exercises: nextDraft.exercises,
      currentExerciseIndex: exerciseIndex,
      currentSetNumber: setNumber
    });
  };

  const finishWorkout = async () => {
    if (!activeWorkout || !user) return;

    const elapsedMinutes = Math.max(
      1,
      Math.min(
        600,
        Math.round((Date.now() - new Date(activeWorkout.startedAt).getTime()) / 60000)
      )
    );

    const totalVolume = activeWorkout.exercises.reduce(
      (exerciseTotal, exercise) =>
        exerciseTotal +
        exercise.sets.reduce(
          (setTotal, currentSet) => setTotal + currentSet.reps * currentSet.weight,
          0
        ),
      0
    );

    const completedSetsCount = activeWorkout.exercises.reduce(
      (count, ex) => count + ex.sets.filter((s) => s.reps > 0).length,
      0
    );

    const caloriesBurned = Math.max(
      35,
      Math.min(
        10000,
        Math.round(elapsedMinutes * 6.8 + completedSetsCount * 9 + totalVolume * 0.012)
      )
    );

    const record: WorkoutRecord = {
      id: `workout-${Date.now()}`,
      userId: user.id,
      date: new Date().toISOString(),
      planType: activeWorkout.planType,
      durationMinutes: elapsedMinutes,
      exercises: activeWorkout.exercises,
      totalVolume,
      caloriesBurned,
      completed: true
    };

    await workoutRepository.saveWorkout(record);
    await workoutRepository.clearActiveWorkout(user.id);
    setActiveWorkout(null);
  };

  const discardWorkout = async () => {
    if (!activeWorkout || !user) return;
    await workoutRepository.clearActiveWorkout(user.id);
    setActiveWorkout(null);
  };

  const deleteWorkout = async (workoutId: string) => {
    if (!user) return;
    await workoutRepository.deleteWorkout(workoutId, user.id);
  };

  const addMeal = async (payload: AddMealPayload) => {
    if (!user) return;
    const meal: DailyMeal = {
      id: `meal-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      userId: user.id,
      date: payload.date ?? new Date().toISOString(),
      mealSlot: payload.mealSlot,
      foodName: payload.foodName,
      calories: payload.calories,
      protein: payload.protein,
      carbs: payload.carbs,
      fat: payload.fat,
      portionSummary: payload.portionSummary,
      source: payload.source
    };

    await mealRepository.saveMeal(meal);
  };

  const deleteMeal = async (mealId: string) => {
    if (!user) return;
    await mealRepository.deleteMeal(mealId, user.id);
  };

  const updateHydration = async ({
    dateKey,
    glasses,
    glassMl = 250,
    goalGlasses = 8
  }: {
    dateKey: string;
    glasses: number;
    glassMl?: number;
    goalGlasses?: number;
  }) => {
    if (!user) return;
    const safeKey = dateKey || toDateKey();
    await hydrationRepository.saveHydration({
      id: `hydration-${safeKey}`,
      userId: user.id,
      dateKey: safeKey,
      glasses,
      glassMl,
      goalGlasses
    });
  };

  const syncWearable = async (payload: SyncWearablePayload) => {
    if (!user) return;
    const recoveryScore = computeRecoveryScore({
      sleepHours: payload.sleepHours,
      stressLevel: payload.stressLevel,
      hrvMs: payload.hrvMs,
      restingHr: payload.restingHr
    });

    await wearableRepository.saveSnapshot({
      id: `wearable-${Date.now()}`,
      userId: user.id,
      provider: payload.provider,
      heartRateBpm: payload.heartRateBpm,
      restingHr: payload.restingHr,
      sleepHours: payload.sleepHours,
      stressLevel: payload.stressLevel,
      hrvMs: payload.hrvMs,
      recoveryScore
    });
  };

  const saveRoute = async (
    route: Omit<RouteActivity, "id" | "userId"> & { id?: string }
  ): Promise<RouteActivity | null> => {
    if (!user) return null;
    const fullRoute: RouteActivity = {
      ...route,
      id: route.id ?? `route-${Date.now()}`,
      userId: user.id
    };
    await routeRepository.saveRoute(fullRoute);
    return fullRoute;
  };

  const deleteRoute = async (routeId: string) => {
    if (!user) return;
    await routeRepository.deleteRoute(routeId, user.id);
  };

  return (
    <AppContext.Provider
      value={{
        initializing,
        user,
        profile,
        workoutHistory,
        activeWorkout,
        meals,
        hydrationLogs,
        wearables,
        latestWearable,
        adaptiveStatus,
        forceFullIntensity,
        setForceFullIntensity,
        routes,
        signInWithGoogle,
        signOut,
        finishOnboarding,
        updateProfile,
        startWorkout,
        updateSet,
        addSetToExercise,
        setWorkoutPosition,
        finishWorkout,
        discardWorkout,
        deleteWorkout,
        addMeal,
        deleteMeal,
        updateHydration,
        syncWearable,
        saveRoute,
        deleteRoute
      }}
    >
      {children}
    </AppContext.Provider>
  );
};
