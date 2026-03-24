import { Ionicons } from "@expo/vector-icons";
import { Modal, StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ExerciseTemplate } from "@/types";
import { colors, spacing } from "@/theme";

interface VideoDemoModalProps {
  exercise: ExerciseTemplate | null;
  visible: boolean;
  onClose: () => void;
}

export const VideoDemoModal = ({ exercise, visible, onClose }: VideoDemoModalProps) => (
  <Modal visible={visible} transparent animationType="slide">
    <View style={styles.overlay}>
      <Card style={styles.card}>
        {exercise ? (
          <>
            <View style={styles.header}>
              <View style={styles.titleWrap}>
                <AppText variant="title" weight="bold">
                  {exercise.name}
                </AppText>
                <AppText color={colors.textMuted}>{exercise.primaryMuscle}</AppText>
              </View>
              <Button label="Close" onPress={onClose} variant="ghost" />
            </View>
            <View style={styles.videoFrame}>
              <WebView source={{ uri: `https://www.youtube.com/embed/${exercise.youtubeId}` }} />
            </View>
            <View style={styles.tipBlock}>
              <View style={styles.tipHeader}>
                <Ionicons color={colors.accent} name="sparkles" size={18} />
                <AppText weight="bold">Coaching Tips</AppText>
              </View>
              {exercise.tips.map((tip) => (
                <AppText key={tip} color={colors.textMuted}>
                  - {tip}
                </AppText>
              ))}
            </View>
          </>
        ) : null}
      </Card>
    </View>
  </Modal>
);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.84)",
    padding: spacing.lg,
    justifyContent: "center"
  },
  card: {
    gap: spacing.md
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md
  },
  titleWrap: {
    flex: 1,
    gap: spacing.xs
  },
  videoFrame: {
    overflow: "hidden",
    borderRadius: 18,
    height: 220,
    borderWidth: 1,
    borderColor: colors.border
  },
  tipBlock: {
    gap: spacing.sm
  },
  tipHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs
  }
});
