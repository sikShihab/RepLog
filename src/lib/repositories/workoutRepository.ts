import AsyncStorage from "@react-native-async-storage/async-storage";

import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { ActiveWorkoutDraft, WorkoutRecord } from "@/types";
import { storageKeys } from "@/utils/storageKeys";

interface WorkoutRow {
  id: string;
  user_id: string;
  date: string;
  plan_type: WorkoutRecord["planType"];
  duration_minutes: number;
  exercises: WorkoutRecord["exercises"];
  total_volume: number;
  completed: boolean;
}

const readHistory = async (): Promise<WorkoutRecord[]> => {
  const raw = await AsyncStorage.getItem(storageKeys.workoutHistory);
  return raw ? (JSON.parse(raw) as WorkoutRecord[]) : [];
};

const writeHistory = async (history: WorkoutRecord[]) => {
  await AsyncStorage.setItem(storageKeys.workoutHistory, JSON.stringify(history));
};

const fromWorkoutRow = (row: WorkoutRow): WorkoutRecord => ({
  id: row.id,
  userId: row.user_id,
  date: row.date,
  planType: row.plan_type,
  durationMinutes: row.duration_minutes,
  exercises: row.exercises,
  totalVolume: row.total_volume,
  completed: row.completed
});

const toWorkoutRow = (record: WorkoutRecord): WorkoutRow => ({
  id: record.id,
  user_id: record.userId,
  date: record.date,
  plan_type: record.planType,
  duration_minutes: record.durationMinutes,
  exercises: record.exercises,
  total_volume: record.totalVolume,
  completed: record.completed
});

export const workoutRepository = {
  async getWorkoutHistory(userId: string): Promise<WorkoutRecord[]> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from("workouts")
          .select("id, user_id, date, plan_type, duration_minutes, exercises, total_volume, completed")
          .eq("user_id", userId)
          .order("date", { ascending: false });

        if (error) {
          throw error;
        }

        const history = (data ?? []).map((entry) => fromWorkoutRow(entry as WorkoutRow));
        await writeHistory(history);
        return history;
      } catch {
        const cached = await readHistory();
        return cached.filter((entry) => entry.userId === userId);
      }
    }

    const history = await readHistory();
    return history.filter((entry) => entry.userId === userId);
  },

  async saveWorkout(record: WorkoutRecord) {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from("workouts").upsert(toWorkoutRow(record));
      if (error) {
        throw new Error(error.message);
      }
    }

    const history = await readHistory();
    const next = [record, ...history.filter((entry) => entry.id !== record.id)];
    await writeHistory(next);
  },

  async getActiveWorkout(userId: string): Promise<ActiveWorkoutDraft | null> {
    const raw = await AsyncStorage.getItem(`${storageKeys.activeWorkout}.${userId}`);
    return raw ? (JSON.parse(raw) as ActiveWorkoutDraft) : null;
  },

  async saveActiveWorkout(draft: ActiveWorkoutDraft) {
    await AsyncStorage.setItem(
      `${storageKeys.activeWorkout}.${draft.userId}`,
      JSON.stringify(draft)
    );
  },

  async clearActiveWorkout(userId: string) {
    await AsyncStorage.removeItem(`${storageKeys.activeWorkout}.${userId}`);
  }
};
