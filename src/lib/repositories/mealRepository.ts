import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where
} from "firebase/firestore";

import { db, handleFirestoreError, OperationType } from "@/lib/firebase";
import { DailyMeal } from "@/types";

export const mealRepository = {
  subscribeToMeals(userId: string, onData: (meals: DailyMeal[]) => void) {
    const path = `users/${userId}/meals`;
    const q = query(collection(db, "users", userId, "meals"), where("userId", "==", userId));

    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs
          .map((docSnap) => docSnap.data() as DailyMeal)
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        onData(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  async saveMeal(meal: DailyMeal): Promise<void> {
    const path = `users/${meal.userId}/meals/${meal.id}`;
    const ref = doc(db, "users", meal.userId, "meals", meal.id);

    try {
      await setDoc(ref, {
        id: meal.id,
        userId: meal.userId,
        date: meal.date,
        mealSlot: meal.mealSlot,
        foodName: meal.foodName.trim().slice(0, 120) || "Meal",
        calories: Math.max(0, Math.min(10000, Math.round(meal.calories))),
        protein: Math.max(0, Math.min(1000, Math.round(meal.protein))),
        carbs: Math.max(0, Math.min(1000, Math.round(meal.carbs))),
        fat: Math.max(0, Math.min(1000, Math.round(meal.fat))),
        portionSummary: meal.portionSummary.trim().slice(0, 240),
        source: meal.source,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async deleteMeal(mealId: string, userId: string): Promise<void> {
    const path = `users/${userId}/meals/${mealId}`;
    const ref = doc(db, "users", userId, "meals", mealId);

    try {
      await deleteDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
};
