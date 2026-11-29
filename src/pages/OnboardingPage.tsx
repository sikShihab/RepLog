import {
  ArrowLeft,
  Check,
  Dumbbell,
  Flame,
  Leaf,
  Minus,
  Plus,
  Sparkles,
  TrendingUp,
  Trophy,
  Zap
} from "lucide-react";
import { useMemo, useState } from "react";

import { BrandLockup } from "@/components/branding/BrandLockup";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { goalLabels, levelLabels } from "@/constants/copy";
import { useApp } from "@/hooks/useApp";
import { ExperienceLevel, FitnessGoal } from "@/types";
import { computeNutritionTargets } from "@/utils/nutrition";

interface OnboardingPageProps {
  mode?: "onboarding" | "reconfigure";
  onCancel?: () => void;
  onComplete: () => void;
}

const goals: Array<{
  value: FitnessGoal;
  tag: string;
  repRange: string;
  body: string;
  Icon: typeof Dumbbell;
}> = [
  {
    value: "muscle_gain",
    tag: "+280 kcal · Hypertrophy",
    repRange: "8–12 reps",
    body: "Build lean muscle mass with structured weekly volume, progressive overload, and protein-forward fuel.",
    Icon: Dumbbell
  },
  {
    value: "fat_loss",
    tag: "-420 kcal · Conditioning",
    repRange: "10–15 reps",
    body: "Torch fat while protecting strength using high-consistency splits and a controlled calorie deficit.",
    Icon: Flame
  },
  {
    value: "strength",
    tag: "+120 kcal · Power",
    repRange: "5–8 reps",
    body: "Maximize compound lifts and 1RM progression with longer recovery intervals and crisp top sets.",
    Icon: Zap
  }
];

const levels: Array<{
  value: ExperienceLevel;
  experience: string;
  cadence: string;
  body: string;
  Icon: typeof Leaf;
}> = [
  {
    value: "beginner",
    experience: "0–6 months",
    cadence: "3 days / wk",
    body: "Extra form guidance, comfortable pacing, and steady +2.5 kg progression nudges.",
    Icon: Leaf
  },
  {
    value: "intermediate",
    experience: "6–24 months",
    cadence: "4 days / wk",
    body: "Balanced push/pull/legs volume with double-progression tracking across working sets.",
    Icon: TrendingUp
  },
  {
    value: "advanced",
    experience: "2+ years",
    cadence: "5+ days / wk",
    body: "High-intensity working sets, PR velocity focus, and tighter recovery intervals.",
    Icon: Trophy
  }
];

interface StepperMetricProps {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (next: number) => void;
}

const StepperMetric = ({ label, unit, value, min, max, step, onChange }: StepperMetricProps) => (
  <div
    style={{
      borderRadius: 18,
      padding: 14,
      border: "1px solid var(--border)",
      backgroundColor: "var(--surface-interactive)",
      display: "flex",
      flexDirection: "column",
      gap: 10
    }}
  >
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <AppText variant="caption" color="var(--text-muted)">
        {label}
      </AppText>
      <AppText variant="caption" color="var(--text-faint)">
        {unit}
      </AppText>
    </div>

    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
      <button
        type="button"
        onClick={() => onChange(Math.max(min, Math.round((value - step) * 10) / 10))}
        aria-label={`Decrease ${label}`}
        style={{
          width: 40,
          height: 40,
          borderRadius: 12,
          border: "1px solid var(--border-strong)",
          backgroundColor: "var(--surface-default)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center"
        }}
      >
        <Minus size={16} />
      </button>

      <input
        type="number"
        inputMode="decimal"
        aria-label={label}
        value={value}
        onChange={(e) => {
          const num = Number(e.target.value);
          if (!Number.isNaN(num)) {
            onChange(Math.min(max, Math.max(0, num)));
          }
        }}
        className="poster-num"
        style={{
          width: 84,
          textAlign: "center",
          background: "transparent",
          border: "none",
          outline: "none",
          color: "var(--text)",
          fontSize: 30,
          lineHeight: "34px"
        }}
      />

      <button
        type="button"
        onClick={() => onChange(Math.min(max, Math.round((value + step) * 10) / 10))}
        aria-label={`Increase ${label}`}
        style={{
          width: 40,
          height: 40,
          borderRadius: 12,
          border: "1px solid var(--border-strong)",
          backgroundColor: "var(--accent)",
          color: "var(--ink-dark)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center"
        }}
      >
        <Plus size={16} color="var(--ink-dark)" />
      </button>
    </div>
  </div>
);

export const OnboardingPage = ({
  mode = "onboarding",
  onCancel,
  onComplete
}: OnboardingPageProps) => {
  const { profile, finishOnboarding, updateProfile } = useApp();
  const [goal, setGoal] = useState<FitnessGoal>(profile?.goal ?? "muscle_gain");
  const [level, setLevel] = useState<ExperienceLevel>(profile?.level ?? "intermediate");
  const [age, setAge] = useState<number>(profile?.age ?? 26);
  const [weight, setWeight] = useState<number>(profile?.weight ?? 75);
  const [height, setHeight] = useState<number>(profile?.height ?? 175);
  const [dailyCalorieTarget, setDailyCalorieTarget] = useState<number>(
    profile?.dailyCalorieTarget ?? 600
  );
  const [saving, setSaving] = useState(false);

  const blueprint = useMemo(
    () =>
      computeNutritionTargets({
        age,
        weight,
        height,
        goal,
        level
      }),
    [age, weight, height, goal, level]
  );

  const handleContinue = async () => {
    setSaving(true);
    const cleanAge = Math.min(120, Math.max(10, Math.round(age) || 26));
    const cleanWeight = Math.min(400, Math.max(20, Number(weight) || 75));
    const cleanHeight = Math.min(260, Math.max(80, Math.round(height) || 175));
    const cleanBurn = Math.min(5000, Math.max(50, Math.round(dailyCalorieTarget) || 600));

    try {
      if (mode === "reconfigure" && profile?.onboardingCompleted) {
        await updateProfile({
          goal,
          level,
          age: cleanAge,
          weight: cleanWeight,
          height: cleanHeight,
          dailyCalorieTarget: cleanBurn
        });
      } else {
        await finishOnboarding({
          goal,
          level,
          age: cleanAge,
          weight: cleanWeight,
          height: cleanHeight,
          dailyCalorieTarget: cleanBurn
        });
      }
      onComplete();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="app-shell">
      <main className="app-main">
        <Screen variant="public" style={{ maxWidth: 960 }} className="anim-entry">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap"
            }}
          >
            <BrandLockup
              compact
              subtitle={
                mode === "reconfigure"
                  ? "Tune Your Goal & Level"
                  : `Welcome, ${profile?.name?.split(" ")[0] || "Athlete"}`
              }
              caption="Choose what you want to achieve, your current fitness level, and your daily targets."
            />
            {mode === "reconfigure" && onCancel ? (
              <Button
                label="Back"
                onPress={onCancel}
                variant="ghost"
                compact
                icon={<ArrowLeft size={16} />}
              />
            ) : null}
          </div>

          {/* Live Personalized Plan Preview Banner */}
          <div
            className="sl-card sl-card--volt"
            style={{
              padding: 22,
              gap: 16,
              justifyContent: "space-between"
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 14,
                flexWrap: "wrap"
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <Sparkles size={15} color="var(--ink-dark)" />
                  <AppText
                    variant="caption"
                    weight="bold"
                    color="rgba(13,14,18,0.75)"
                    style={{ textTransform: "uppercase", letterSpacing: "0.06em" }}
                  >
                    Live Personalized Blueprint
                  </AppText>
                </div>
                <AppText variant="title" weight="bold" color="var(--ink-dark)">
                  {goalLabels[goal]} · {levelLabels[level]}
                </AppText>
                <AppText variant="label" color="rgba(13,14,18,0.78)">
                  {blueprint.goalSummary}
                </AppText>
              </div>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <div
                  style={{
                    padding: "10px 14px",
                    borderRadius: 16,
                    backgroundColor: "var(--ink-dark)",
                    color: "#FFFFFF"
                  }}
                >
                  <AppText variant="caption" color="rgba(255,255,255,0.68)" style={{ fontSize: 10 }}>
                    DAILY FOOD TARGET
                  </AppText>
                  <AppText variant="section" weight="bold" color="var(--accent)" className="mono-num">
                    {blueprint.dailyIntakeCalories} kcal
                  </AppText>
                </div>
                <div
                  style={{
                    padding: "10px 14px",
                    borderRadius: 16,
                    backgroundColor: "var(--ink-dark)",
                    color: "#FFFFFF"
                  }}
                >
                  <AppText variant="caption" color="rgba(255,255,255,0.68)" style={{ fontSize: 10 }}>
                    PROTEIN TARGET
                  </AppText>
                  <AppText variant="section" weight="bold" color="var(--lavender)" className="mono-num">
                    {blueprint.proteinGrams}g / day
                  </AppText>
                </div>
                <div
                  style={{
                    padding: "10px 14px",
                    borderRadius: 16,
                    backgroundColor: "rgba(13,14,18,0.12)"
                  }}
                >
                  <AppText variant="caption" color="rgba(13,14,18,0.72)" style={{ fontSize: 10 }}>
                    START SPLIT
                  </AppText>
                  <AppText variant="section" weight="bold" color="var(--ink-dark)">
                    {blueprint.recommendedSplit}
                  </AppText>
                </div>
              </div>
            </div>
          </div>

          <div className="grid-2" style={{ gap: 22 }}>
            {/* Step 1: What I Want */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <AppText variant="title" weight="bold">
                1. What do you want?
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
                    <Card
                      tone={selected ? "accent" : "default"}
                      glow={selected}
                      style={{ gap: 12, padding: 18 }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                        <div
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: 14,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                            backgroundColor: selected ? "var(--accent)" : "var(--accent-soft)"
                          }}
                        >
                          <Icon size={20} color={selected ? "var(--ink-dark)" : "var(--accent)"} />
                        </div>
                        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 3 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                            <AppText variant="section" weight="bold">
                              {goalLabels[item.value]}
                            </AppText>
                            <span
                              style={{
                                padding: "2px 9px",
                                borderRadius: 999,
                                backgroundColor: selected
                                  ? "rgba(216, 242, 85, 0.16)"
                                  : "rgba(255,255,255,0.06)",
                                color: selected ? "var(--accent)" : "var(--text-muted)",
                                fontSize: 11,
                                fontWeight: 700
                              }}
                            >
                              {item.repRange}
                            </span>
                          </div>
                          <AppText variant="caption" color="var(--accent)">
                            {item.tag}
                          </AppText>
                        </div>
                        {selected ? <Check size={18} color="var(--accent)" /> : null}
                      </div>
                      <AppText variant="label" color="var(--text-muted)">
                        {item.body}
                      </AppText>
                    </Card>
                  </button>
                );
              })}
            </div>

            {/* Step 2: My Level */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <AppText variant="title" weight="bold">
                2. What is your level?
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
                    <Card
                      tone={selected ? "accent" : "default"}
                      glow={selected}
                      style={{
                        gap: 12,
                        padding: 18,
                        borderColor: selected ? "rgba(197, 180, 251, 0.55)" : undefined
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                        <div
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: 14,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                            backgroundColor: selected ? "var(--lavender)" : "var(--lavender-soft)"
                          }}
                        >
                          <Icon
                            size={20}
                            color={selected ? "var(--ink-dark)" : "var(--lavender)"}
                          />
                        </div>
                        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 3 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                            <AppText variant="section" weight="bold">
                              {levelLabels[item.value]}
                            </AppText>
                            <span
                              style={{
                                padding: "2px 9px",
                                borderRadius: 999,
                                backgroundColor: selected
                                  ? "rgba(197, 180, 251, 0.16)"
                                  : "rgba(255,255,255,0.06)",
                                color: selected ? "var(--lavender)" : "var(--text-muted)",
                                fontSize: 11,
                                fontWeight: 700
                              }}
                            >
                              {item.cadence}
                            </span>
                          </div>
                          <AppText variant="caption" color="var(--lavender)">
                            {item.experience} training
                          </AppText>
                        </div>
                        {selected ? <Check size={18} color="var(--lavender)" /> : null}
                      </div>
                      <AppText variant="label" color="var(--text-muted)">
                        {item.body}
                      </AppText>
                    </Card>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Tactile Body Stats & Daily Burn Target */}
          <Card style={{ gap: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
              <AppText variant="title" weight="bold">
                3. Your Body &amp; Daily Target
              </AppText>
              <AppText variant="caption" color="var(--text-muted)">
                Tap - / + or type directly to fine-tune
              </AppText>
            </div>
            <div className="grid-stats-2">
              <StepperMetric
                label="Age"
                unit="years"
                value={age}
                min={12}
                max={100}
                step={1}
                onChange={setAge}
              />
              <StepperMetric
                label="Weight"
                unit="kg"
                value={weight}
                min={30}
                max={250}
                step={0.5}
                onChange={setWeight}
              />
              <StepperMetric
                label="Height"
                unit="cm"
                value={height}
                min={120}
                max={230}
                step={1}
                onChange={setHeight}
              />
              <StepperMetric
                label="Workout Burn Goal"
                unit="kcal"
                value={dailyCalorieTarget}
                min={100}
                max={3000}
                step={50}
                onChange={setDailyCalorieTarget}
              />
            </div>
          </Card>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", maxWidth: 420 }}>
            <Button
              label={
                saving
                  ? "Saving..."
                  : mode === "reconfigure"
                    ? "Save Goal & Level"
                    : "Save & Enter SetLog"
              }
              onPress={handleContinue}
              disabled={saving}
            />
          </div>
        </Screen>
      </main>
    </div>
  );
};
