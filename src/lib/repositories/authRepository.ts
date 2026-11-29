import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  User as FirebaseUser
} from "firebase/auth";
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc
} from "firebase/firestore";

import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType
} from "@/lib/firebase";
import { AppUser, OnboardingPayload, UserProfile } from "@/types";

const clampNumber = (value: number, min: number, max: number, fallback: number) => {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
};

const toAppUser = (user: FirebaseUser): AppUser => ({
  id: user.uid,
  email: (user.email ?? "athlete@setlog.app").slice(0, 200),
  name: (user.displayName ?? user.email?.split("@")[0] ?? "Athlete").slice(0, 80),
  photoURL: (user.photoURL ?? "").slice(0, 500)
});

export const authRepository = {
  onAuthStateChange(callback: (user: AppUser | null) => void) {
    return onAuthStateChanged(auth, (firebaseUser) => {
      callback(firebaseUser ? toAppUser(firebaseUser) : null);
    });
  },

  async signInWithGoogle(): Promise<AppUser> {
    const result = await signInWithPopup(auth, googleProvider);
    const appUser = toAppUser(result.user);
    await this.ensureUserProfile(appUser);
    return appUser;
  },

  async ensureUserProfile(appUser: AppUser): Promise<UserProfile> {
    const path = `users/${appUser.id}`;
    const ref = doc(db, "users", appUser.id);

    let snap;
    try {
      snap = await getDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }

    if (snap.exists()) {
      const data = snap.data() as UserProfile;
      if (appUser.photoURL && data.photoURL !== appUser.photoURL) {
        try {
          await updateDoc(ref, {
            photoURL: appUser.photoURL.slice(0, 500),
            updatedAt: serverTimestamp()
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }
      return data;
    }

    const initialProfile: UserProfile = {
      id: appUser.id,
      email: appUser.email,
      name: appUser.name || "Athlete",
      photoURL: appUser.photoURL || "",
      age: 26,
      weight: 75,
      height: 175,
      goal: "muscle_gain",
      level: "intermediate",
      dailyCalorieTarget: 600,
      onboardingCompleted: false
    };

    try {
      await setDoc(ref, {
        ...initialProfile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }

    return initialProfile;
  },

  subscribeToProfile(
    userId: string,
    onData: (profile: UserProfile | null) => void
  ) {
    const path = `users/${userId}`;
    const ref = doc(db, "users", userId);
    return onSnapshot(
      ref,
      (snapshot) => {
        if (!snapshot.exists()) {
          onData(null);
          return;
        }
        onData(snapshot.data() as UserProfile);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );
  },

  async completeOnboarding(userId: string, payload: OnboardingPayload): Promise<void> {
    const path = `users/${userId}`;
    const ref = doc(db, "users", userId);
    try {
      await updateDoc(ref, {
        goal: payload.goal,
        level: payload.level,
        age: clampNumber(payload.age, 10, 120, 26),
        weight: clampNumber(payload.weight, 20, 400, 75),
        height: clampNumber(payload.height, 80, 260, 175),
        dailyCalorieTarget: clampNumber(payload.dailyCalorieTarget, 50, 5000, 600),
        onboardingCompleted: true,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async updateProfile(userId: string, patch: Partial<UserProfile>): Promise<void> {
    const path = `users/${userId}`;
    const ref = doc(db, "users", userId);
    const sanitized: Record<string, unknown> = {
      updatedAt: serverTimestamp()
    };

    if (typeof patch.name === "string" && patch.name.trim()) {
      sanitized.name = patch.name.trim().slice(0, 80);
    }
    if (typeof patch.photoURL === "string") {
      sanitized.photoURL = patch.photoURL.slice(0, 500);
    }
    if (typeof patch.age === "number") {
      sanitized.age = clampNumber(patch.age, 10, 120, 26);
    }
    if (typeof patch.weight === "number") {
      sanitized.weight = clampNumber(patch.weight, 20, 400, 75);
    }
    if (typeof patch.height === "number") {
      sanitized.height = clampNumber(patch.height, 80, 260, 175);
    }
    if (patch.goal) {
      sanitized.goal = patch.goal;
    }
    if (patch.level) {
      sanitized.level = patch.level;
    }
    if (typeof patch.dailyCalorieTarget === "number") {
      sanitized.dailyCalorieTarget = clampNumber(patch.dailyCalorieTarget, 50, 5000, 600);
    }

    try {
      await updateDoc(ref, sanitized);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async signOut(): Promise<void> {
    await firebaseSignOut(auth);
  }
};
