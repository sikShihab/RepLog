import AsyncStorage from "@react-native-async-storage/async-storage";

import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { AppUser, SignUpPayload, UserProfile } from "@/types";
import { storageKeys } from "@/utils/storageKeys";

interface MockAuthData {
  email: string;
  password: string;
  userId: string;
}

interface ProfileRow {
  id: string;
  email: string;
  name: string;
  age: number;
  weight: number;
  height: number;
  goal: string;
  level: string;
  onboarding_completed: boolean;
}

const buildProfile = (payload: SignUpPayload, userId: string): UserProfile => ({
  id: userId,
  email: payload.email,
  name: payload.name,
  age: payload.age,
  weight: payload.weight,
  height: payload.height,
  goal: "muscle_gain",
  level: "beginner",
  onboardingCompleted: false
});

const toProfile = (row: ProfileRow): UserProfile => ({
  id: row.id,
  email: row.email,
  name: row.name,
  age: row.age,
  weight: row.weight,
  height: row.height,
  goal: row.goal as UserProfile["goal"],
  level: row.level as UserProfile["level"],
  onboardingCompleted: row.onboarding_completed
});

const toProfileRow = (profile: UserProfile): ProfileRow => ({
  id: profile.id,
  email: profile.email,
  name: profile.name,
  age: profile.age,
  weight: profile.weight,
  height: profile.height,
  goal: profile.goal,
  level: profile.level,
  onboarding_completed: profile.onboardingCompleted
});

export const authRepository = {
  async getStoredUser(): Promise<AppUser | null> {
    if (isSupabaseConfigured && supabase) {
      const {
        data: { session }
      } = await supabase.auth.getSession();

      if (!session?.user) {
        return null;
      }

      return {
        id: session.user.id,
        email: session.user.email ?? "",
        name:
          (session.user.user_metadata?.name as string | undefined) ??
          (session.user.email?.split("@")[0] ?? "SetLog User")
      };
    }

    const value = await AsyncStorage.getItem(storageKeys.mockSession);
    if (!value) {
      return null;
    }

    const session = JSON.parse(value) as MockAuthData;
    const profileValue = await AsyncStorage.getItem(storageKeys.mockProfile);
    const profile = profileValue ? (JSON.parse(profileValue) as UserProfile) : null;

    return {
      id: session.userId,
      email: session.email,
      name: profile?.name ?? "SetLog User"
    };
  },

  async signIn(email: string, password: string): Promise<AppUser> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data.user) {
        throw new Error(error?.message ?? "Unable to sign in.");
      }

      return {
        id: data.user.id,
        email: data.user.email ?? email,
        name:
          (data.user.user_metadata?.name as string | undefined) ??
          (data.user.email?.split("@")[0] ?? "SetLog User")
      };
    }

    const stored = await AsyncStorage.getItem(storageKeys.mockAccount);
    if (!stored) {
      throw new Error("No local account found. Create one first.");
    }

    const account = JSON.parse(stored) as MockAuthData;
    if (account.email !== email || account.password !== password) {
      throw new Error("Incorrect email or password.");
    }

    await AsyncStorage.setItem(storageKeys.mockSession, JSON.stringify(account));

    return {
      id: account.userId,
      email: account.email,
      name: "SetLog User"
    };
  },

  async signUp(payload: SignUpPayload): Promise<AppUser> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: payload.email,
        password: payload.password,
        options: {
          data: {
            name: payload.name
          }
        }
      });

      if (error || !data.user) {
        throw new Error(error?.message ?? "Unable to sign up.");
      }

      return {
        id: data.user.id,
        email: data.user.email ?? payload.email,
        name: payload.name
      };
    }

    const userId = `local-${Date.now()}`;
    const account = {
      email: payload.email,
      password: payload.password,
      userId
    } satisfies MockAuthData;

    await AsyncStorage.setItem(storageKeys.mockAccount, JSON.stringify(account));
    await AsyncStorage.setItem(storageKeys.mockSession, JSON.stringify(account));
    await AsyncStorage.setItem(
      storageKeys.mockProfile,
      JSON.stringify(buildProfile(payload, userId))
    );

    return {
      id: userId,
      email: payload.email,
      name: payload.name
    };
  },

  async signOut() {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        throw new Error(error.message);
      }
      return;
    }

    await AsyncStorage.removeItem(storageKeys.mockSession);
  },

  async getProfile(userId: string): Promise<UserProfile | null> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("id, email, name, age, weight, height, goal, level, onboarding_completed")
          .eq("id", userId)
          .single();

        if (error) {
          throw error;
        }

        const profile = data ? toProfile(data as ProfileRow) : null;
        if (profile) {
          await AsyncStorage.setItem(storageKeys.mockProfile, JSON.stringify(profile));
        }
        return profile;
      } catch {
        const cached = await AsyncStorage.getItem(storageKeys.mockProfile);
        return cached ? (JSON.parse(cached) as UserProfile) : null;
      }
    }

    const stored = await AsyncStorage.getItem(storageKeys.mockProfile);
    return stored ? (JSON.parse(stored) as UserProfile) : null;
  },

  async saveProfile(profile: UserProfile) {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from("profiles").upsert(toProfileRow(profile));
      if (error) {
        throw new Error(error.message);
      }
    }

    await AsyncStorage.setItem(storageKeys.mockProfile, JSON.stringify(profile));
  }
};
