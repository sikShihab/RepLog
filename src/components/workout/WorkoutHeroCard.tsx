import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { WorkoutPlanType } from "@/types";
import { colors, spacing } from "@/theme";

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
  <Card style={styles.card}>
    <View style={styles.header}>
      <AppText variant="caption" weight="bold" color={colors.accent}>
        TODAY'S WORKOUT
      </AppText>
      <View style={styles.iconWrap}>
        <Ionicons color={colors.accent} name="barbell-outline" size={18} />
      </View>
    </View>

    <View style={styles.titleBlock}>
      <AppText variant="display" weight="bold">
        {title} Day
      </AppText>
      <AppText color={colors.textMuted}>{subtitle}</AppText>
    </View>

    <View style={styles.metaRow}>
      <View style={styles.metaItem}>
        <AppText variant="caption" color={colors.textMuted}>
          Duration
        </AppText>
        <AppText variant="title" weight="bold">
          {duration} min
        </AppText>
      </View>
      <View style={styles.metaItem}>
        <AppText variant="caption" color={colors.textMuted}>
          Exercises
        </AppText>
        <AppText variant="title" weight="bold">
          {exercises}
        </AppText>
      </View>
    </View>

    <View style={styles.buttonGlow}>
      <Button label={buttonLabel} onPress={onPress} />
    </View>
  </Card>
);

const styles = StyleSheet.create({
  card: {
    gap: spacing.lg
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.accentSoft
  },
  titleBlock: {
    gap: spacing.md
  },
  metaRow: {
    flexDirection: "row",
    gap: spacing.md
  },
  metaItem: {
    flex: 1,
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: 18,
    backgroundColor: colors.cardAlt,
    borderWidth: 1,
    borderColor: colors.border
  },
  buttonGlow: {
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 8
  }
});
