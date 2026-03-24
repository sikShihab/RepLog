import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { BrandLockup } from "@/components/branding/BrandLockup";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { goalLabels, levelLabels } from "@/constants/copy";
import { useApp } from "@/hooks/useApp";
import { ExperienceLevel, FitnessGoal } from "@/types";
import { colors, gradients, radii, spacing } from "@/theme";

const goals: Array<{
  value: FitnessGoal;
  body: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  {
    value: "muscle_gain",
    body: "Structured volume, solid recovery, and progressive overload.",
    icon: "barbell-outline"
  },
  {
    value: "fat_loss",
    body: "High-consistency training with clear effort targets.",
    icon: "flame-outline"
  },
  {
    value: "strength",
    body: "Heavy compounds, strong form, and measurable progression.",
    icon: "flash-outline"
  }
];

const levels: Array<{
  value: ExperienceLevel;
  body: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  {
    value: "beginner",
    body: "Extra guidance, confident pacing, and form-first nudges.",
    icon: "leaf-outline"
  },
  {
    value: "intermediate",
    body: "Balanced progression with enough challenge to keep momentum.",
    icon: "trending-up-outline"
  },
  {
    value: "advanced",
    body: "Sharper progression prompts for lifters who know their numbers.",
    icon: "trophy-outline"
  }
];

export default function OnboardingScreen() {
  const { finishOnboarding } = useApp();
  const [goal, setGoal] = useState<FitnessGoal>("muscle_gain");
  const [level, setLevel] = useState<ExperienceLevel>("beginner");
  const [saving, setSaving] = useState(false);

  const handleContinue = async () => {
    setSaving(true);
    await finishOnboarding({ goal, level });
    setSaving(false);
    router.replace("/(app)/(tabs)/home");
  };

  return (
    <Screen>
      <LinearGradient
        colors={gradients.accentHalo}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <BrandLockup
          compact
          subtitle="Quick setup"
          caption="Tell SetLog what you're training for and how experienced you are. We'll shape the flow around it."
        />
        <View style={styles.stepPill}>
          <AppText variant="caption" weight="bold" color={colors.accent}>
            2 STEP SETUP
          </AppText>
        </View>
      </LinearGradient>

      <View style={styles.group}>
        <AppText variant="title" weight="bold">
          1. Select your goal
        </AppText>
        {goals.map((item) => (
          <TouchableOpacity key={item.value} onPress={() => setGoal(item.value)}>
            <Card style={styles.choice} tone={goal === item.value ? "accent" : "raised"} glow={goal === item.value}>
              <View style={styles.choiceHeader}>
                <LinearGradient colors={goal === item.value ? gradients.button : gradients.buttonSoft} style={styles.iconWrap}>
                  <Ionicons color={goal === item.value ? colors.background : colors.accent} name={item.icon} size={18} />
                </LinearGradient>
                <View style={styles.choiceCopy}>
                  <AppText variant="section" weight="bold">
                    {goalLabels[item.value]}
                  </AppText>
                  <AppText color={colors.textMuted}>{item.body}</AppText>
                </View>
                {goal === item.value ? (
                  <LinearGradient colors={gradients.button} style={styles.selectedWrap}>
                    <Ionicons color={colors.background} name="checkmark" size={16} />
                  </LinearGradient>
                ) : null}
              </View>
            </Card>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.group}>
        <AppText variant="title" weight="bold">
          2. Select experience level
        </AppText>
        {levels.map((item) => (
          <TouchableOpacity key={item.value} onPress={() => setLevel(item.value)}>
            <Card style={styles.choice} tone={level === item.value ? "accent" : "raised"} glow={level === item.value}>
              <View style={styles.choiceHeader}>
                <LinearGradient colors={level === item.value ? gradients.button : gradients.buttonSoft} style={styles.iconWrap}>
                  <Ionicons color={level === item.value ? colors.background : colors.accent} name={item.icon} size={18} />
                </LinearGradient>
                <View style={styles.choiceCopy}>
                  <AppText variant="section" weight="bold">
                    {levelLabels[item.value]}
                  </AppText>
                  <AppText color={colors.textMuted}>{item.body}</AppText>
                </View>
                {level === item.value ? (
                  <LinearGradient colors={gradients.button} style={styles.selectedWrap}>
                    <Ionicons color={colors.background} name="checkmark" size={16} />
                  </LinearGradient>
                ) : null}
              </View>
            </Card>
          </TouchableOpacity>
        ))}
      </View>

      <Button label={saving ? "Saving..." : "Enter SetLog"} onPress={handleContinue} disabled={saving} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: radii.xl,
    padding: spacing.md,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border
  },
  stepPill: {
    alignSelf: "flex-start",
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.accentSoft
  },
  group: {
    gap: spacing.sm
  },
  choice: {
    gap: spacing.sm
  },
  choiceHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border
  },
  choiceCopy: {
    flex: 1,
    gap: 4
  },
  selectedWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center"
  }
});
