import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { BrandLockup } from "@/components/branding/BrandLockup";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { storeSlides } from "@/constants/copy";
import { colors, radii, spacing } from "@/theme";

export default function WelcomeScreen() {
  return (
    <Screen contentStyle={styles.content}>
      <LinearGradient
        colors={["rgba(53, 214, 255, 0.16)", "rgba(20, 146, 255, 0.03)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <BrandLockup
          center
          subtitle="Track Every Rep"
          caption="Never lose your progress. A clean gym companion built to guide, track, and motivate."
        />

        <View style={styles.heroStats}>
          <View style={styles.heroStat}>
            <AppText variant="caption" color={colors.textMuted}>
              DAILY FOCUS
            </AppText>
            <AppText variant="section" weight="bold">
              Smart workout of the day
            </AppText>
          </View>
          <View style={styles.heroStat}>
            <AppText variant="caption" color={colors.textMuted}>
              EXPERIENCE
            </AppText>
            <AppText variant="section" weight="bold">
              Fast logging with real momentum
            </AppText>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.slideColumn}>
        {storeSlides.map((slide) => (
          <Card key={slide.title} style={styles.slideCard}>
            <View style={styles.slideHeader}>
              <View style={styles.slideIconWrap}>
                <Ionicons color={colors.accent} name={slide.icon} size={18} />
              </View>
              <View style={styles.slideCopy}>
                <AppText variant="section" weight="bold">
                  {slide.title}
                </AppText>
                <AppText color={colors.textMuted}>{slide.subtitle}</AppText>
              </View>
            </View>
            <AppText color={colors.textMuted}>{slide.body}</AppText>
          </Card>
        ))}
      </View>

      <View style={styles.actions}>
        <Button label="Get Started" onPress={() => router.push("/(public)/auth")} />
        <Button
          label="I Already Have an Account"
          onPress={() => router.push("/(public)/auth")}
          variant="secondary"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing.md,
    gap: spacing.md
  },
  hero: {
    borderRadius: radii.xl,
    padding: spacing.md,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border
  },
  heroStats: {
    gap: spacing.sm
  },
  heroStat: {
    gap: 4,
    padding: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: "rgba(255, 255, 255, 0.04)"
  },
  slideColumn: {
    gap: spacing.sm
  },
  slideCard: {
    gap: spacing.sm
  },
  slideHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm
  },
  slideIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.accentSoft
  },
  slideCopy: {
    flex: 1,
    gap: 2
  },
  actions: {
    gap: spacing.sm
  }
});
