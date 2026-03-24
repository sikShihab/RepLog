import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, PropsWithChildren, useEffect, useState } from "react";

import { workoutPlans } from "@/constants/plans";
import { authRepository } from "@/lib/repositories/authRepository";
import { workoutRepository } from "@/lib/repositories/workoutRepository";
import {
  ActiveWorkoutDraft,
  AppUser,
  LoggedSet,
  OnboardingPayload,
  SignUpPayload,
  UserProfile,
  WorkoutRecord,
  WorkoutPlanType
} from "@/types";
import { storageKeys } from "@/utils/storageKeys";
import { createDraftFromPlan } from "@/utils/progress";

interface AppContextValue {
  initializing: boolean;
  user: AppUser | null;
  profile: UserProfile | null;
  workoutHistory: WorkoutRecord[];
  activeWorkout: ActiveWorkoutDraft | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (payload: SignUpPayload) => Promise<void>;
  signOut: () => Promise<void>;
  finishOnboarding: (payload: OnboardingPayload) => Promise<void>;
  updateProfile: (payload: Partial<UserProfile>) => Promise<void>;
  startWorkout: (type: WorkoutPlanType) => Promise<void>;
  updateSet: (
    exerciseIndex: number,
    setNumber: number,
    payload: Pick<LoggedSet, "reps" | "weight">
  ) => Promise<void>;
  setWorkoutPosition: (exerciseIndex: number, setNumber: number) => Promise<void>;
  finishWorkout: () => Promise<void>;
  discardWorkout: () => Promise<void>;
  refreshData: () => Promise<void>;
}

export const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider = ({ children }: PropsWithChildren) => {
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<AppUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [workoutHistory, setWorkoutHistory] = useState<WorkoutRecord[]>([]);
  const [activeWorkout, setActiveWorkout] = useState<ActiveWorkoutDraft | null>(null);

  const loadUserState = async (nextUser: AppUser | null) => {
    setUser(nextUser);

    if (!nextUser) {
      setProfile(null);
      setWorkoutHistory([]);
      setActiveWorkout(null);
      setInitializing(false);
      return;
    }

    const [nextProfile, history, draft] = await Promise.all([
      authRepository.getProfile(nextUser.id),
      workoutRepository.getWorkoutHistory(nextUser.id),
      workoutRepository.getActiveWorkout(nextUser.id)
    ]);

    setProfile(nextProfile);
    setWorkoutHistory(history);
    setActiveWorkout(draft);
    setInitializing(false);
  };

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const storedUser = await authRepository.getStoredUser();
        await loadUserState(storedUser);
      } finally {
        setInitializing(false);
      }
    };

    bootstrap();
  }, []);

  const refreshData = async () => {
    if (!user) {
      return;
    }

    const [nextProfile, history, draft] = await Promise.all([
      authRepository.getProfile(user.id),
      workoutRepository.getWorkoutHistory(user.id),
      workoutRepository.getActiveWorkout(user.id)
    ]);

    setProfile(nextProfile);
    setWorkoutHistory(history);
    setActiveWorkout(draft);
  };

  const signIn = async (email: string, password: string) => {
    const nextUser = await authRepository.signIn(email.trim(), password);
    await loadUserState(nextUser);
  };

  const signUp = async (payload: SignUpPayload) => {
    const nextUser = await authRepository.signUp(payload);
    const baseProfile: UserProfile = {
      id: nextUser.id,
      email: nextUser.email,
      name: payload.name,
      age: payload.age,
      weight: payload.weight,
      height: payload.height,
      goal: "muscle_gain",
      level: "beginner",
      onboardingCompleted: false
    };

    await authRepository.saveProfile(baseProfile);
    await loadUserState(nextUser);
  };

  const signOut = async () => {
    const signedOutUserId = user?.id;
    await authRepository.signOut();
    if (signedOutUserId) {
      await workoutRepository.clearActiveWorkout(signedOutUserId);
    }
    await AsyncStorage.removeItem(storageKeys.mockSession);
    await loadUserState(null);
  };

  const finishOnboarding = async (payload: OnboardingPayload) => {
    if (!profile) {
      return;
    }

    const nextProfile = {
      ...profile,
      ...payload,
      onboardingCompleted: true
    };

    await authRepository.saveProfile(nextProfile);
    setProfile(nextProfile);
  };

  const updateProfile = async (payload: Partial<UserProfile>) => {
    if (!profile) {
      return;
    }

    const nextProfile = {
      ...profile,
      ...payload
    };

    await authRepository.saveProfile(nextProfile);
    setProfile(nextProfile);
  };

  const startWorkout = async (type: WorkoutPlanType) => {
    if (!user) {
      return;
    }

    const plan = workoutPlans.find((entry) => entry.type === type);
    if (!plan) {
      return;
    }

    const draft = createDraftFromPlan(plan, user.id);
    setActiveWorkout(draft);
    await workoutRepository.saveActiveWorkout(draft);
  };

  const persistDraft = async (draft: ActiveWorkoutDraft) => {
    setActiveWorkout(draft);
    await workoutRepository.saveActiveWorkout(draft);
  };

  const updateSet = async (
    exerciseIndex: number,
    setNumber: number,
    payload: Pick<LoggedSet, "reps" | "weight">
  ) => {
    if (!activeWorkout) {
      return;
    }

    const nextExercises = activeWorkout.exercises.map((exercise, currentExerciseIndex) => {
      if (currentExerciseIndex !== exerciseIndex) {
        return exercise;
      }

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

    const nextDraft = {
      ...activeWorkout,
      exercises: nextExercises,
      updatedAt: new Date().toISOString()
    };

    await persistDraft(nextDraft);
  };

  const setWorkoutPosition = async (exerciseIndex: number, setNumber: number) => {
    if (!activeWorkout) {
      return;
    }

    const nextDraft = {
      ...activeWorkout,
      currentExerciseIndex: exerciseIndex,
      currentSetNumber: setNumber,
      updatedAt: new Date().toISOString()
    };

    await persistDraft(nextDraft);
  };

  const finishWorkout = async () => {
    if (!activeWorkout || !user) {
      return;
    }

    const record: WorkoutRecord = {
      id: `workout-${Date.now()}`,
      userId: user.id,
      date: new Date().toISOString(),
      planType: activeWorkout.planType,
      durationMinutes: activeWorkout.durationMinutes,
      exercises: activeWorkout.exercises,
      totalVolume: activeWorkout.exercises.reduce(
        (exerciseTotal, exercise) =>
          exerciseTotal +
          exercise.sets.reduce(
            (setTotal, currentSet) => setTotal + currentSet.reps * currentSet.weight,
            0
          ),
        0
      ),
      completed: true
    };

    await workoutRepository.saveWorkout(record);
    await workoutRepository.clearActiveWorkout(user.id);
    setWorkoutHistory((current) => [record, ...current]);
    setActiveWorkout(null);
  };

  const discardWorkout = async () => {
    if (!activeWorkout || !user) {
      return;
    }

    await workoutRepository.clearActiveWorkout(user.id);
    setActiveWorkout(null);
  };

  return (
    <AppContext.Provider
      value={{
        initializing,
        user,
        profile,
        workoutHistory,
        activeWorkout,
        signIn,
        signUp,
        signOut,
        finishOnboarding,
        updateProfile,
        startWorkout,
        updateSet,
        setWorkoutPosition,
        finishWorkout,
        discardWorkout,
        refreshData
      }}
    >
      {children}
    </AppContext.Provider>
  );
};
