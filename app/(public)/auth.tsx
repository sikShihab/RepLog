import { router } from "expo-router";
import { useState } from "react";
import { Alert, StyleSheet, TouchableOpacity, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { useApp } from "@/hooks/useApp";
import { colors, spacing } from "@/theme";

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
      <View style={styles.switcher}>
        <TouchableOpacity style={[styles.switchButton, mode === "register" && styles.active]} onPress={() => setMode("register")}>
          <AppText weight="bold" color={mode === "register" ? colors.background : colors.textMuted}>
            Register
          </AppText>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.switchButton, mode === "login" && styles.active]} onPress={() => setMode("login")}>
          <AppText weight="bold" color={mode === "login" ? colors.background : colors.textMuted}>
            Login
          </AppText>
        </TouchableOpacity>
      </View>

      <View style={styles.header}>
        <AppText variant="display" weight="bold">
          {mode === "register" ? "Build your profile" : "Welcome back"}
        </AppText>
        <AppText color={colors.textMuted}>
          {mode === "register"
            ? "Fast onboarding, clean tracking, and structured workouts from day one."
            : "Pick up where you left off and keep your streak alive."}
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

      <Button label={submitting ? "Please wait..." : mode === "register" ? "Continue" : "Sign In"} onPress={handleSubmit} disabled={submitting} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  switcher: {
    flexDirection: "row",
    backgroundColor: colors.cardAlt,
    borderRadius: 18,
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
  header: {
    gap: spacing.xs
  },
  form: {
    gap: spacing.md
  }
});