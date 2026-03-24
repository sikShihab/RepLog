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
      <View>
        <AppText variant="title" weight="bold">
          {title} Day
        </AppText>
        <AppText color={colors.textMuted}>{subtitle}</AppText>
      </View>
      <View style={styles.pill}>
        <Ionicons color={colors.accent} name="barbell" size={18} />
      </View>
    </View>

    <View style={styles.stats}>
      <View style={styles.statBlock}>
        <AppText variant="caption" color={colors.textMuted}>
          Duration
        </AppText>
        <AppText variant="title" weight="bold">
          {duration} min
        </AppText>
      </View>
      <View style={styles.statBlock}>
        <AppText variant="caption" color={colors.textMuted}>
          Exercises
        </AppText>
        <AppText variant="title" weight="bold">
          {exercises}
        </AppText>
      </View>
    </View>

    <Button label={buttonLabel} onPress={onPress} />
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
  pill: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center"
  },
  stats: {
    flexDirection: "row",
    gap: spacing.md
  },
  statBlock: {
    flex: 1,
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: 16,
    backgroundColor: colors.cardAlt,
    borderWidth: 1,
    borderColor: colors.border
  }
});