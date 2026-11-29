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
import { RouteActivity } from "@/types";
import { downsamplePoints } from "@/utils/wearableAdapt";

export const routeRepository = {
  subscribeToRoutes(userId: string, onData: (routes: RouteActivity[]) => void) {
    const path = `users/${userId}/routes`;
    const q = query(collection(db, "users", userId, "routes"), where("userId", "==", userId));

    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs
          .map((docSnap) => docSnap.data() as RouteActivity)
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        onData(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  async saveRoute(route: RouteActivity): Promise<void> {
    const path = `users/${route.userId}/routes/${route.id}`;
    const ref = doc(db, "users", route.userId, "routes", route.id);
    const boundedPoints = downsamplePoints(route.points, 120).map((pt) => ({
      lat: Number(pt.lat) || 0,
      lng: Number(pt.lng) || 0,
      ele: Math.round((Number(pt.ele) || 0) * 10) / 10,
      hr: Math.max(40, Math.min(230, Math.round(Number(pt.hr) || 140))),
      speedKmh: Math.max(0, Math.min(120, Math.round((Number(pt.speedKmh) || 10) * 10) / 10))
    }));

    try {
      await setDoc(ref, {
        id: route.id,
        userId: route.userId,
        title: route.title.trim().slice(0, 120) || "Outdoor Route",
        activityType: route.activityType,
        date: route.date,
        distanceKm: Math.max(0.05, Math.min(500, Math.round(route.distanceKm * 100) / 100)),
        durationSeconds: Math.max(10, Math.min(86400, Math.round(route.durationSeconds))),
        elevationGainM: Math.max(0, Math.min(10000, Math.round(route.elevationGainM))),
        avgHeartRate: Math.max(40, Math.min(230, Math.round(route.avgHeartRate))),
        avgPaceMinKm: Math.max(1, Math.min(30, Math.round(route.avgPaceMinKm * 100) / 100)),
        isPersonalBest: Boolean(route.isPersonalBest),
        points: boundedPoints,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async deleteRoute(routeId: string, userId: string): Promise<void> {
    const path = `users/${userId}/routes/${routeId}`;
    const ref = doc(db, "users", userId, "routes", routeId);

    try {
      await deleteDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
};
