import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { colors, spacing } from "@/theme";

interface EmptyStateProps {
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState = ({ title, body, actionLabel, onAction }: EmptyStateProps) => (
  <View style={styles.container}>
    <AppText variant="title" weight="bold" style={styles.center}>
      {title}
    </AppText>
    <AppText color={colors.textMuted} style={styles.center}>
      {body}
    </AppText>
    {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} /> : null}
  </View>
);

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.xxl,
    gap: spacing.md,
    alignItems: "center"
  },
  center: {
    textAlign: "center",
    maxWidth: 320
  }
});
