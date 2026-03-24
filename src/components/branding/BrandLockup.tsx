import { Image, ImageSourcePropType, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { colors, radii, shadows, spacing } from "@/theme";

const brandMark = require("../../../assets/images/brand-mark.png") as ImageSourcePropType;

interface BrandLockupProps {
  subtitle?: string;
  caption?: string;
  compact?: boolean;
  center?: boolean;
}

export const BrandLockup = ({
  subtitle = "Track Every Rep",
  caption = "Never lose your progress.",
  compact = false,
  center = false
}: BrandLockupProps) => (
  <View style={[styles.container, center && styles.centered]}>
    <View style={[styles.markWrap, compact && styles.markWrapCompact]}>
      <Image source={brandMark} style={[styles.mark, compact && styles.markCompact]} />
    </View>
    <View style={[styles.copy, center && styles.centered]}>
      <AppText variant={compact ? "title" : "display"} weight="bold" style={center && styles.textCenter}>
        SetLog
      </AppText>
      <AppText variant={compact ? "label" : "section"} weight="bold" color={colors.accent} style={center && styles.textCenter}>
        {subtitle}
      </AppText>
      <AppText color={colors.textMuted} style={center && styles.textCenter}>
        {caption}
      </AppText>
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md
  },
  centered: {
    alignItems: "center"
  },
  markWrap: {
    width: 92,
    height: 92,
    borderRadius: radii.xl,
    backgroundColor: colors.surfaceTop,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.soft
  },
  markWrapCompact: {
    width: 68,
    height: 68,
    borderRadius: radii.md
  },
  mark: {
    width: 72,
    height: 72,
    resizeMode: "contain"
  },
  markCompact: {
    width: 52,
    height: 52
  },
  copy: {
    flex: 1,
    gap: 4
  },
  textCenter: {
    textAlign: "center"
  }
});

