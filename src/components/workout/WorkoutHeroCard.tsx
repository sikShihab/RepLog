import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { WorkoutPlanType } from "@/types";
import { colors, gradients, radii, shadows, spacing } from "@/theme";

interface WorkoutHeroCardProps {
  title: WorkoutPlanType;
  duration: number;
  exercises: number;
  subtitle: string;
  buttonLabel: string;
  onPress: () => void;
}

export const WorkoutHeroCard = ({
  title,
  duration,
  exercises,
  subtitle,
  buttonLabel,
  onPress
}: WorkoutHeroCardProps) => (
  <Card style={styles.card} tone="accent" glow>
    <LinearGradient colors={gradients.accentHalo} style={styles.glow} pointerEvents="none" />

    <View style={styles.header}>
      <View style={styles.eyebrowWrap}>
        <AppText variant="caption" weight="bold" color={colors.accent}>
          TODAY'S WORKOUT
        </AppText>
      </View>
      <LinearGradient colors={gradients.buttonSoft} style={styles.iconWrap}>
        <Ionicons color={colors.accent} name="barbell-outline" size={18} />
      </LinearGradient>
    </View>

    <View style={styles.titleBlock}>
      <AppText variant="display" weight="bold">
        {title} Day
      </AppText>
      <AppText color={colors.textMuted}>{subtitle}</AppText>
    </View>

    <View style={styles.metaRow}>
      <LinearGradient colors={gradients.cardRaised} style={styles.metaItem}>
        <AppText variant="caption" color={colors.textMuted}>
          Duration
        </AppText>
        <AppText variant="title" weight="bold">
          {duration} min
        </AppText>
      </LinearGradient>
      <LinearGradient colors={gradients.cardRaised} style={styles.metaItem}>
        <AppText variant="caption" color={colors.textMuted}>
          Exercises
        </AppText>
        <AppText variant="title" weight="bold">
          {exercises}
        </AppText>
      </LinearGradient>
    </View>

    <View style={styles.buttonGlow}>
      <Button label={buttonLabel} onPress={onPress} />
    </View>
  </Card>
);

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    overflow: "hidden"
  },
  glow: {
    position: "absolute",
    top: -60,
    right: -40,
    width: 220,
    height: 220,
    borderRadius: 110
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  eyebrowWrap: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    borderRadius: radii.pill,
    backgroundColor: "rgba(255,255,255,0.04)"
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border
  },
  titleBlock: {
    gap: spacing.sm
  },
  metaRow: {
    flexDirection: "row",
    gap: spacing.sm
  },
  metaItem: {
    flex: 1,
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden"
  },
  buttonGlow: {
    borderRadius: radii.md,
    ...shadows.glow
  }
});
