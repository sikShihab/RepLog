import { FormEvent, useState } from "react";

import { BrandLockup } from "@/components/branding/BrandLockup";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { useApp } from "@/hooks/useApp";

interface AuthPageProps {
  initialMode?: "login" | "register";
  onSignedIn: () => void;
  onSignedUp: () => void;
}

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

export const AuthPage = ({
  initialMode = "register",
  onSignedIn,
  onSignedUp
}: AuthPageProps) => {
  const { signIn, signUp } = useApp();
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [loginForm, setLoginForm] = useState(loginInitial);
  const [registerForm, setRegisterForm] = useState(registerInitial);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{ title: string; message: string } | null>(null);

  const handleSubmit = async (e?: FormEvent) => {
    e?.preventDefault();
    try {
      setSubmitting(true);

      if (mode === "login") {
        if (!loginForm.email || !loginForm.password) {
          setNotice({
            title: "Missing details",
            message: "Enter your email and password to continue."
          });
          return;
        }

        await signIn(loginForm.email, loginForm.password);
        onSignedIn();
        return;
      }

      if (Object.values(registerForm).some((value) => !value)) {
        setNotice({
          title: "Missing details",
          message: "Fill in every field so we can personalize your training profile."
        });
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
      onSignedUp();
    } catch (error) {
      setNotice({
        title: "Something went wrong",
        message: error instanceof Error ? error.message : "Try again."
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen hasTabs={false}>
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div
          style={{
            borderRadius: 24,
            padding: 20,
            border: "1px solid var(--border)",
            background: "linear-gradient(135deg, rgba(53, 214, 255, 0.14) 0%, rgba(20, 146, 255, 0.03) 100%)"
          }}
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
        </div>

        <div
          style={{
            display: "flex",
            backgroundColor: "var(--surface-raised-top)",
            borderRadius: 20,
            padding: 4,
            border: "1px solid var(--border)"
          }}
        >
          <button
            type="button"
            onClick={() => setMode("register")}
            style={{
              flex: 1,
              minHeight: 48,
              borderRadius: 14,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: mode === "register" ? "var(--accent)" : "transparent"
            }}
          >
            <AppText
              weight="bold"
              color={mode === "register" ? "var(--bg)" : "var(--text-muted)"}
            >
              Register
            </AppText>
          </button>
          <button
            type="button"
            onClick={() => setMode("login")}
            style={{
              flex: 1,
              minHeight: 48,
              borderRadius: 14,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: mode === "login" ? "var(--accent)" : "transparent"
            }}
          >
            <AppText
              weight="bold"
              color={mode === "login" ? "var(--bg)" : "var(--text-muted)"}
            >
              Login
            </AppText>
          </button>
        </div>

        <Card style={{ gap: 20 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <AppText variant="title" weight="bold">
              {mode === "register" ? "Create your account" : "Sign in to continue"}
            </AppText>
            <AppText color="var(--text-muted)">
              {mode === "register"
                ? "A few quick details and SetLog will be ready to guide your training."
                : "Your workouts, streak, and progress are waiting."}
            </AppText>
          </div>

          {mode === "register" ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <Input
                label="Name"
                value={registerForm.name}
                onChangeText={(value) => setRegisterForm((c) => ({ ...c, name: value }))}
                placeholder="Alex Carter"
              />
              <Input
                label="Age"
                type="number"
                inputMode="numeric"
                value={registerForm.age}
                onChangeText={(value) => setRegisterForm((c) => ({ ...c, age: value }))}
                placeholder="25"
              />
              <Input
                label="Weight (kg)"
                type="number"
                step="any"
                inputMode="decimal"
                value={registerForm.weight}
                onChangeText={(value) => setRegisterForm((c) => ({ ...c, weight: value }))}
                placeholder="78"
              />
              <Input
                label="Height (cm)"
                type="number"
                inputMode="numeric"
                value={registerForm.height}
                onChangeText={(value) => setRegisterForm((c) => ({ ...c, height: value }))}
                placeholder="180"
              />
              <Input
                label="Email"
                type="email"
                autoCapitalize="none"
                value={registerForm.email}
                onChangeText={(value) => setRegisterForm((c) => ({ ...c, email: value }))}
                placeholder="you@example.com"
              />
              <Input
                label="Password"
                type="password"
                value={registerForm.password}
                onChangeText={(value) => setRegisterForm((c) => ({ ...c, password: value }))}
                placeholder="Create a strong password"
              />
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <Input
                label="Email"
                type="email"
                autoCapitalize="none"
                value={loginForm.email}
                onChangeText={(value) => setLoginForm((c) => ({ ...c, email: value }))}
                placeholder="you@example.com"
              />
              <Input
                label="Password"
                type="password"
                value={loginForm.password}
                onChangeText={(value) => setLoginForm((c) => ({ ...c, password: value }))}
                placeholder="Your password"
              />
            </div>
          )}
        </Card>

        <Button
          type="submit"
          label={submitting ? "Please wait..." : mode === "register" ? "Continue" : "Sign In"}
          onPress={() => handleSubmit()}
          disabled={submitting}
        />
      </form>

      <ConfirmDialog
        visible={Boolean(notice)}
        title={notice?.title ?? ""}
        message={notice?.message ?? ""}
        confirmLabel="OK"
        onConfirm={() => setNotice(null)}
      />
    </Screen>
  );
};
