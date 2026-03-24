import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { goalLabels, levelLabels } from "@/constants/copy";
import { useApp } from "@/hooks/useApp";
import { ExperienceLevel, FitnessGoal } from "@/types";
import { colors, spacing } from "@/theme";

const goals: FitnessGoal[] = ["muscle_gain", "fat_loss", "strength"];
const levels: ExperienceLevel[] = ["beginner", "intermediate", "advanced"];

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
      <View style={styles.header}>
        <AppText variant="display" weight="bold">
          Quick setup
        </AppText>
        <AppText color={colors.textMuted}>
          Tell SetLog what you're training for and how experienced you are. We'll shape the tone and progression around it.
        </AppText>
      </View>

      <View style={styles.group}>
        <AppText variant="title" weight="bold">
          1. Select your goal
        </AppText>
        {goals.map((item) => (
          <TouchableOpacity key={item} onPress={() => setGoal(item)}>
            <Card style={[styles.choice, goal === item && styles.choiceActive]}>
              <AppText weight="bold">{goalLabels[item]}</AppText>
              <AppText color={colors.textMuted}>
                {item === "muscle_gain"
                  ? "Structured volume, solid recovery, and progressive overload."
                  : item === "fat_loss"
                    ? "High-consistency training with clear effort targets."
                    : "Heavy compounds, strong form, and measurable progression."}
              </AppText>
            </Card>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.group}>
        <AppText variant="title" weight="bold">
          2. Select experience level
        </AppText>
        {levels.map((item) => (
          <TouchableOpacity key={item} onPress={() => setLevel(item)}>
            <Card style={[styles.choice, level === item && styles.choiceActive]}>
              <AppText weight="bold">{levelLabels[item]}</AppText>
              <AppText color={colors.textMuted}>
                {item === "beginner"
                  ? "Extra guidance, confident pacing, and form-first nudges."
                  : item === "intermediate"
                    ? "Balanced progression with enough challenge to keep momentum."
                    : "Sharper progression prompts for lifters who know their numbers."}
              </AppText>
            </Card>
          </TouchableOpacity>
        ))}
      </View>

      <Button label={saving ? "Saving..." : "Enter SetLog"} onPress={handleContinue} disabled={saving} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.xs
  },
  group: {
    gap: spacing.md
  },
  choice: {
    gap: spacing.xs
  },
  choiceActive: {
    borderColor: colors.accent,
    backgroundColor: colors.cardAlt
  }
});
