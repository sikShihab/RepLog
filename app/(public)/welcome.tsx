import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { storeSlides } from "@/constants/copy";
import { colors, radii, spacing } from "@/theme";

export default function WelcomeScreen() {
  return (
    <Screen contentStyle={styles.content}>
      <LinearGradient colors={["#131922", "#0B0B0F"]} style={styles.hero}>
        <View style={styles.brandMark}>
          <View style={styles.bar} />
          <View style={styles.barShort} />
        </View>
        <AppText variant="display" weight="bold">
          SetLog
        </AppText>
        <AppText variant="title" color={colors.accent}>
          Track Every Rep
        </AppText>
        <AppText color={colors.textMuted} style={styles.center}>
          Never lose your progress. A premium training companion for lifters who want structure without the clutter.
        </AppText>
      </LinearGradient>

      <View style={styles.slideColumn}>
        {storeSlides.map((slide) => (
          <Card key={slide.title} style={styles.slideCard}>
            <AppText weight="bold">{slide.title}</AppText>
            <AppText color={colors.textMuted}>{slide.subtitle}</AppText>
          </Card>
        ))}
      </View>

      <Button label="Get Started" onPress={() => router.push("/(public)/auth")} />
      <Button label="I Already Have an Account" onPress={() => router.push("/(public)/auth")} variant="secondary" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing.lg,
    gap: spacing.lg
  },
  hero: {
    borderRadius: radii.lg,
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.md,
    borderWidth: 1,
    borderColor: "rgba(53, 214, 255, 0.16)"
  },
  brandMark: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    gap: 6
  },
  bar: {
    width: 34,
    height: 10,
    borderRadius: 999,
    backgroundColor: colors.accent
  },
  barShort: {
    width: 20,
    height: 10,
    borderRadius: 999,
    backgroundColor: colors.text
  },
  center: {
    textAlign: "center"
  },
  slideColumn: {
    gap: spacing.md
  },
  slideCard: {
    gap: spacing.xs
  }
});