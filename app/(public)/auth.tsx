import { router } from "expo-router";
import { useState } from "react";
import { Alert, StyleSheet, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { BrandLockup } from "@/components/branding/BrandLockup";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { useApp } from "@/hooks/useApp";
import { colors, radii, spacing } from "@/theme";

const registerInitial = {
  name: "",
  age: "",
  weight: "",
  height: "",
  email: "",
  password: ""
};

const loginInitial = {
  email: "",
  password: ""
};

export default function AuthScreen() {
  const { signIn, signUp } = useApp();
  const [mode, setMode] = useState<"login" | "register">("register");
  const [loginForm, setLoginForm] = useState(loginInitial);
  const [registerForm, setRegisterForm] = useState(registerInitial);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    try {
      setSubmitting(true);

      if (mode === "login") {
        if (!loginForm.email || !loginForm.password) {
          Alert.alert("Missing details", "Enter your email and password to continue.");
          return;
        }

        await signIn(loginForm.email, loginForm.password);
        router.replace("/");
        return;
      }

      if (Object.values(registerForm).some((value) => !value)) {
        Alert.alert("Missing details", "Fill in every field so we can personalize your training profile.");
        return;
      }

      await signUp({
        name: registerForm.name,
        age: Number(registerForm.age),
        weight: Number(registerForm.weight),
        height: Number(registerForm.height),
        email: registerForm.email,
        password: registerForm.password
      });
      router.replace("/(public)/onboarding");
    } catch (error) {
      Alert.alert("Something went wrong", error instanceof Error ? error.message : "Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen>
      <LinearGradient
        colors={["rgba(53, 214, 255, 0.14)", "rgba(20, 146, 255, 0.03)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <BrandLockup
          compact
          subtitle={mode === "register" ? "Build your profile" : "Welcome back"}
          caption={
            mode === "register"
              ? "Fast onboarding, clean tracking, and structured workouts from day one."
              : "Pick up where you left off and keep your streak alive."
          }
        />
      </LinearGradient>

      <View style={styles.switcher}>
        <TouchableOpacity
          style={[styles.switchButton, mode === "register" && styles.active]}
          onPress={() => setMode("register")}
        >
          <AppText weight="bold" color={mode === "register" ? colors.background : colors.textMuted}>
            Register
          </AppText>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.switchButton, mode === "login" && styles.active]}
          onPress={() => setMode("login")}
        >
          <AppText weight="bold" color={mode === "login" ? colors.background : colors.textMuted}>
            Login
          </AppText>
        </TouchableOpacity>
      </View>

      <Card style={styles.formCard}>
        <View style={styles.header}>
          <AppText variant="title" weight="bold">
            {mode === "register" ? "Create your account" : "Sign in to continue"}
          </AppText>
          <AppText color={colors.textMuted}>
            {mode === "register"
              ? "A few quick details and SetLog will be ready to guide your training."
              : "Your workouts, streak, and progress are waiting."}
          </AppText>
        </View>

        {mode === "register" ? (
          <View style={styles.form}>
            <Input label="Name" value={registerForm.name} onChangeText={(value) => setRegisterForm((current) => ({ ...current, name: value }))} placeholder="Alex Carter" />
            <Input label="Age" value={registerForm.age} onChangeText={(value) => setRegisterForm((current) => ({ ...current, age: value }))} keyboardType="number-pad" placeholder="25" />
            <Input label="Weight (kg)" value={registerForm.weight} onChangeText={(value) => setRegisterForm((current) => ({ ...current, weight: value }))} keyboardType="decimal-pad" placeholder="78" />
            <Input label="Height (cm)" value={registerForm.height} onChangeText={(value) => setRegisterForm((current) => ({ ...current, height: value }))} keyboardType="number-pad" placeholder="180" />
            <Input label="Email" value={registerForm.email} onChangeText={(value) => setRegisterForm((current) => ({ ...current, email: value }))} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com" />
            <Input label="Password" value={registerForm.password} onChangeText={(value) => setRegisterForm((current) => ({ ...current, password: value }))} secureTextEntry placeholder="Create a strong password" />
          </View>
        ) : (
          <View style={styles.form}>
            <Input label="Email" value={loginForm.email} onChangeText={(value) => setLoginForm((current) => ({ ...current, email: value }))} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com" />
            <Input label="Password" value={loginForm.password} onChangeText={(value) => setLoginForm((current) => ({ ...current, password: value }))} secureTextEntry placeholder="Your password" />
          </View>
        )}
      </Card>

      <Button
        label={submitting ? "Please wait..." : mode === "register" ? "Continue" : "Sign In"}
        onPress={handleSubmit}
        disabled={submitting}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: radii.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border
  },
  switcher: {
    flexDirection: "row",
    backgroundColor: colors.surfaceRaisedTop,
    borderRadius: radii.md,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border
  },
  switchButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center"
  },
  active: {
    backgroundColor: colors.accent
  },
  formCard: {
    gap: spacing.md
  },
  header: {
    gap: spacing.sm
  },
  form: {
    gap: spacing.md
  }
});

