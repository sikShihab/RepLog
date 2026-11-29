import { Check, Dumbbell, Flame, Leaf, TrendingUp, Trophy, Zap } from "lucide-react";
import { useState } from "react";

import { BrandLockup } from "@/components/branding/BrandLockup";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { goalLabels, levelLabels } from "@/constants/copy";
import { useApp } from "@/hooks/useApp";
import { ExperienceLevel, FitnessGoal } from "@/types";

interface OnboardingPageProps {
  onComplete: () => void;
}

const goals: Array<{
  value: FitnessGoal;
  body: string;
  Icon: typeof Dumbbell;
}> = [
  {
    value: "muscle_gain",
    body: "Structured volume, solid recovery, and progressive overload.",
    Icon: Dumbbell
  },
  {
    value: "fat_loss",
    body: "High-consistency training with clear effort targets.",
    Icon: Flame
  },
  {
    value: "strength",
    body: "Heavy compounds, strong form, and measurable progression.",
    Icon: Zap
  }
];

const levels: Array<{
  value: ExperienceLevel;
  body: string;
  Icon: typeof Leaf;
}> = [
  {
    value: "beginner",
    body: "Extra guidance, confident pacing, and form-first nudges.",
    Icon: Leaf
  },
  {
    value: "intermediate",
    body: "Balanced progression with enough challenge to keep momentum.",
    Icon: TrendingUp
  },
  {
    value: "advanced",
    body: "Sharper progression prompts for lifters who know their numbers.",
    Icon: Trophy
  }
];

export const OnboardingPage = ({ onComplete }: OnboardingPageProps) => {
  const { finishOnboarding } = useApp();
  const [goal, setGoal] = useState<FitnessGoal>("muscle_gain");
  const [level, setLevel] = useState<ExperienceLevel>("beginner");
  const [saving, setSaving] = useState(false);

  const handleContinue = async () => {
    setSaving(true);
    await finishOnboarding({ goal, level });
    setSaving(false);
    onComplete();
  };

  return (
    <Screen hasTabs={false}>
      <div
        style={{
          borderRadius: 24,
          padding: 20,
          display: "flex",
          flexDirection: "column",
          gap: 16,
          border: "1px solid var(--border)",
          background: "linear-gradient(135deg, rgba(56, 189, 248, 0.24) 0%, rgba(59, 130, 246, 0.04) 100%)"
        }}
      >
        <BrandLockup
          compact
          subtitle="Quick setup"
          caption="Tell SetLog what you're training for and how experienced you are. We'll shape the flow around it."
        />
        <div
          style={{
            alignSelf: "flex-start",
            padding: "10px 16px",
            borderRadius: 999,
            backgroundColor: "var(--accent-soft)"
          }}
        >
          <AppText variant="caption" weight="bold" color="var(--accent)">
            2 STEP SETUP
          </AppText>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <AppText variant="title" weight="bold">
          1. Select your goal
        </AppText>
        {goals.map((item) => {
          const selected = goal === item.value;
          const Icon = item.Icon;
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => setGoal(item.value)}
              style={{ textAlign: "left", width: "100%" }}
            >
              <Card tone={selected ? "accent" : "raised"} glow={selected}>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 21,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      border: "1px solid var(--border)",
                      flexShrink: 0,
                      background: selected
                        ? "linear-gradient(135deg, var(--accent), var(--accent-strong))"
                        : "linear-gradient(135deg, rgba(56, 189, 248, 0.22), rgba(59, 130, 246, 0.12))"
                    }}
                  >
                    <Icon size={18} color={selected ? "var(--bg)" : "var(--accent)"} />
                  </div>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
                    <AppText variant="section" weight="bold">
                      {goalLabels[item.value]}
                    </AppText>
                    <AppText color="var(--text-muted)">{item.body}</AppText>
                  </div>
                  {selected ? (
                    <div
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 15,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                        background: "linear-gradient(135deg, var(--accent), var(--accent-strong))"
                      }}
                    >
                      <Check size={16} color="var(--bg)" />
                    </div>
                  ) : null}
                </div>
              </Card>
            </button>
          );
        })}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <AppText variant="title" weight="bold">
          2. Select experience level
        </AppText>
        {levels.map((item) => {
          const selected = level === item.value;
          const Icon = item.Icon;
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => setLevel(item.value)}
              style={{ textAlign: "left", width: "100%" }}
            >
              <Card tone={selected ? "accent" : "raised"} glow={selected}>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 21,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      border: "1px solid var(--border)",
                      flexShrink: 0,
                      background: selected
                        ? "linear-gradient(135deg, var(--accent), var(--accent-strong))"
                        : "linear-gradient(135deg, rgba(56, 189, 248, 0.22), rgba(59, 130, 246, 0.12))"
                    }}
                  >
                    <Icon size={18} color={selected ? "var(--bg)" : "var(--accent)"} />
                  </div>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
                    <AppText variant="section" weight="bold">
                      {levelLabels[item.value]}
                    </AppText>
                    <AppText color="var(--text-muted)">{item.body}</AppText>
                  </div>
                  {selected ? (
                    <div
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 15,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                        background: "linear-gradient(135deg, var(--accent), var(--accent-strong))"
                      }}
                    >
                      <Check size={16} color="var(--bg)" />
                    </div>
                  ) : null}
                </div>
              </Card>
            </button>
          );
        })}
      </div>

      <Button
        label={saving ? "Saving..." : "Enter SetLog"}
        onPress={handleContinue}
        disabled={saving}
      />
    </Screen>
  );
};
