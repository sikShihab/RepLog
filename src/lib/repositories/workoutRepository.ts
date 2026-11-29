import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where
} from "firebase/firestore";

import { db, handleFirestoreError, OperationType } from "@/lib/firebase";
import { ActiveWorkoutDraft, WorkoutRecord } from "@/types";

const DRAFT_DOC_ID = "current";

export const workoutRepository = {
  subscribeToWorkoutHistory(
    userId: string,
    onData: (records: WorkoutRecord[]) => void
  ) {
    const path = `users/${userId}/workouts`;
    const q = query(collection(db, "users", userId, "workouts"), where("userId", "==", userId));

    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs
          .map((docSnap) => docSnap.data() as WorkoutRecord)
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        onData(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  subscribeToActiveDraft(
    userId: string,
    onData: (draft: ActiveWorkoutDraft | null) => void
  ) {
    const path = `users/${userId}/drafts/${DRAFT_DOC_ID}`;
    const ref = doc(db, "users", userId, "drafts", DRAFT_DOC_ID);

    return onSnapshot(
      ref,
      (snapshot) => {
        if (!snapshot.exists()) {
          onData(null);
          return;
        }
        const raw = snapshot.data() as Record<string, unknown>;
        onData({
          id: String(raw.id ?? DRAFT_DOC_ID),
          userId: String(raw.userId ?? userId),
          startedAt: String(raw.startedAt ?? new Date().toISOString()),
          updatedAt:
            typeof raw.updatedAt === "string" ? raw.updatedAt : new Date().toISOString(),
          planType: raw.planType as ActiveWorkoutDraft["planType"],
          durationMinutes: Number(raw.durationMinutes ?? 45),
          exercises: (raw.exercises as ActiveWorkoutDraft["exercises"]) ?? [],
          currentExerciseIndex: Number(raw.currentExerciseIndex ?? 0),
          currentSetNumber: Number(raw.currentSetNumber ?? 1)
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );
  },

  async startOrReplaceDraft(draft: ActiveWorkoutDraft): Promise<void> {
    const path = `users/${draft.userId}/drafts/${DRAFT_DOC_ID}`;
    const ref = doc(db, "users", draft.userId, "drafts", DRAFT_DOC_ID);

    let exists = false;
    try {
      const existing = await getDoc(ref);
      exists = existing.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }

    if (exists) {
      try {
        await updateDoc(ref, {
          startedAt: draft.startedAt,
          planType: draft.planType,
          durationMinutes: draft.durationMinutes,
          exercises: draft.exercises,
          currentExerciseIndex: draft.currentExerciseIndex,
          currentSetNumber: draft.currentSetNumber,
          updatedAt: serverTimestamp()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
      return;
    }

    try {
      await setDoc(ref, {
        id: DRAFT_DOC_ID,
        userId: draft.userId,
        startedAt: draft.startedAt,
        planType: draft.planType,
        durationMinutes: draft.durationMinutes,
        exercises: draft.exercises,
        currentExerciseIndex: draft.currentExerciseIndex,
        currentSetNumber: draft.currentSetNumber,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async updateActiveDraftProgress(
    userId: string,
    patch: Pick<
      ActiveWorkoutDraft,
      "exercises" | "currentExerciseIndex" | "currentSetNumber"
    >
  ): Promise<void> {
    const path = `users/${userId}/drafts/${DRAFT_DOC_ID}`;
    const ref = doc(db, "users", userId, "drafts", DRAFT_DOC_ID);
    try {
      await updateDoc(ref, {
        exercises: patch.exercises,
        currentExerciseIndex: patch.currentExerciseIndex,
        currentSetNumber: patch.currentSetNumber,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async clearActiveWorkout(userId: string): Promise<void> {
    const path = `users/${userId}/drafts/${DRAFT_DOC_ID}`;
    const ref = doc(db, "users", userId, "drafts", DRAFT_DOC_ID);
    try {
      await deleteDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async saveWorkout(record: WorkoutRecord): Promise<void> {
    const path = `users/${record.userId}/workouts/${record.id}`;
    const ref = doc(db, "users", record.userId, "workouts", record.id);
    try {
      await setDoc(ref, {
        id: record.id,
        userId: record.userId,
        date: record.date,
        planType: record.planType,
        durationMinutes: Math.max(0, Math.min(600, record.durationMinutes)),
        exercises: record.exercises,
        totalVolume: Math.max(0, Math.min(1000000, record.totalVolume)),
        caloriesBurned: Math.max(0, Math.min(10000, record.caloriesBurned)),
        completed: true,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async deleteWorkout(workoutId: string, userId: string): Promise<void> {
    const path = `users/${userId}/workouts/${workoutId}`;
    const ref = doc(db, "users", userId, "workouts", workoutId);
    try {
      await deleteDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
};
