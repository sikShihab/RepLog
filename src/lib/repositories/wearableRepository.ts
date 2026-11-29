import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where
} from "firebase/firestore";

import { db, handleFirestoreError, OperationType } from "@/lib/firebase";
import { WearableSnapshot } from "@/types";

export const wearableRepository = {
  subscribeToWearables(userId: string, onData: (snapshots: WearableSnapshot[]) => void) {
    const path = `users/${userId}/wearables`;
    const q = query(collection(db, "users", userId, "wearables"), where("userId", "==", userId));

    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs
          .map((docSnap) => {
            const data = docSnap.data();
            const ts = data.syncedAt as Timestamp | undefined;
            return {
              id: String(data.id),
              userId: String(data.userId),
              provider: data.provider as WearableSnapshot["provider"],
              heartRateBpm: Number(data.heartRateBpm) || 68,
              restingHr: Number(data.restingHr) || 58,
              sleepHours: Number(data.sleepHours) || 7.2,
              stressLevel: Number(data.stressLevel) || 35,
              hrvMs: Number(data.hrvMs) || 56,
              recoveryScore: Number(data.recoveryScore) || 75,
              syncedAt: ts?.toDate ? ts.toDate().toISOString() : new Date().toISOString()
            } satisfies WearableSnapshot;
          })
          .sort((a, b) => new Date(b.syncedAt).getTime() - new Date(a.syncedAt).getTime());
        onData(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  async saveSnapshot(snapshot: Omit<WearableSnapshot, "syncedAt">): Promise<void> {
    const path = `users/${snapshot.userId}/wearables/${snapshot.id}`;
    const ref = doc(db, "users", snapshot.userId, "wearables", snapshot.id);

    try {
      await setDoc(ref, {
        id: snapshot.id,
        userId: snapshot.userId,
        provider: snapshot.provider,
        heartRateBpm: Math.max(30, Math.min(240, Math.round(snapshot.heartRateBpm))),
        restingHr: Math.max(30, Math.min(140, Math.round(snapshot.restingHr))),
        sleepHours: Math.max(0, Math.min(24, Math.round(snapshot.sleepHours * 10) / 10)),
        stressLevel: Math.max(0, Math.min(100, Math.round(snapshot.stressLevel))),
        hrvMs: Math.max(5, Math.min(250, Math.round(snapshot.hrvMs))),
        recoveryScore: Math.max(0, Math.min(100, Math.round(snapshot.recoveryScore))),
        syncedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async deleteSnapshot(snapshotId: string, userId: string): Promise<void> {
    const path = `users/${userId}/wearables/${snapshotId}`;
    const ref = doc(db, "users", userId, "wearables", snapshotId);

    try {
      await deleteDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
};
