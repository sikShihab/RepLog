import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { WorkoutPlanType } from "@/types";
import { colors, radii, shadows, spacing } from "@/theme";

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
    <LinearGradient
      colors={["rgba(53, 214, 255, 0.16)", "rgba(20, 146, 255, 0.02)"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.glow}
      pointerEvents="none"
    />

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
    gap: spacing.md,
    overflow: "hidden"
  },
  glow: {
    position: "absolute",
    top: 0,
    right: 0,
    left: 0,
    height: 180
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.accentSoft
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
    backgroundColor: "rgba(255, 255, 255, 0.04)"
  },
  buttonGlow: {
    ...shadows.glow,
    borderRadius: radii.md
  }
});
