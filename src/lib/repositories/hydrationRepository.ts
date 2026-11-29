import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where
} from "firebase/firestore";

import { db, handleFirestoreError, OperationType } from "@/lib/firebase";
import { HydrationLog } from "@/types";

export const toDateKey = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const hydrationRepository = {
  subscribeToHydration(userId: string, onData: (logs: HydrationLog[]) => void) {
    const path = `users/${userId}/hydration`;
    const q = query(collection(db, "users", userId, "hydration"), where("userId", "==", userId));

    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: String(data.id),
            userId: String(data.userId),
            dateKey: String(data.dateKey),
            glasses: Number(data.glasses) || 0,
            glassMl: Number(data.glassMl) || 250,
            goalGlasses: Number(data.goalGlasses) || 8
          } satisfies HydrationLog;
        });
        onData(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  async saveHydration(log: Omit<HydrationLog, "updatedAt">): Promise<void> {
    const safeDateKey = log.dateKey.replace(/[^0-9-]/g, "").slice(0, 20) || toDateKey();
    const id = `hydration-${safeDateKey}`;
    const path = `users/${log.userId}/hydration/${id}`;
    const ref = doc(db, "users", log.userId, "hydration", id);

    try {
      await setDoc(
        ref,
        {
          id,
          userId: log.userId,
          dateKey: safeDateKey,
          glasses: Math.max(0, Math.min(100, Math.round(log.glasses))),
          glassMl: Math.max(50, Math.min(1000, Math.round(log.glassMl))),
          goalGlasses: Math.max(1, Math.min(40, Math.round(log.goalGlasses))),
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
};
