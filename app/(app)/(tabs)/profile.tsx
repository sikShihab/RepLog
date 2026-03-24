import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Modal, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { goalLabels, levelLabels } from "@/constants/copy";
import { useApp } from "@/hooks/useApp";
import { colors, radii, shadows, spacing } from "@/theme";

const profileRows = [
  { key: "weight", label: "Weight", icon: "barbell-outline" },
  { key: "height", label: "Height", icon: "resize-outline" },
  { key: "goal", label: "Goal", icon: "flag-outline" },
  { key: "level", label: "Level", icon: "flash-outline" }
] as const;

export default function ProfileScreen() {
  const { profile, signOut, updateProfile } = useApp();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: profile?.name ?? "",
    weight: String(profile?.weight ?? ""),
    height: String(profile?.height ?? ""),
    age: String(profile?.age ?? "")
  });

  useEffect(() => {
    if (!profile) {
      return;
    }

    setForm({
      name: profile.name,
      weight: String(profile.weight),
      height: String(profile.height),
      age: String(profile.age)
    });
  }, [profile]);

  if (!profile) {
    return (
      <Screen>
        <SkeletonBlock height={220} />
        <SkeletonBlock height={280} />
      </Screen>
    );
  }

  const initials = profile.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const detailMap = {
    weight: `${profile.weight} kg`,
    height: `${profile.height} cm`,
    goal: goalLabels[profile.goal],
    level: levelLabels[profile.level]
  };

  const handleSave = async () => {
    await updateProfile({
      name: form.name,
      age: Number(form.age),
      weight: Number(form.weight),
      height: Number(form.height)
    });
    setEditing(false);
  };

  const handleLogout = async () => {
    await signOut();
    router.replace("/(public)/welcome");
  };

  return (
    <Screen>
      <Card style={styles.heroCard}>
        <View style={styles.avatarGlow}>
          <View style={styles.avatar}>
            <AppText variant="title" weight="bold">
              {initials}
            </AppText>
          </View>
        </View>
        <View style={styles.heroText}>
          <AppText variant="display" weight="bold" style={styles.center}>
            {profile.name}
          </AppText>
          <AppText color={colors.textMuted} style={styles.center}>
            {profile.email}
          </AppText>
        </View>
      </Card>

      <Card style={styles.infoCard}>
        <AppText variant="title" weight="bold">
          Profile Details
        </AppText>
        <View style={styles.detailsList}>
          {profileRows.map((row) => (
            <View key={row.key} style={styles.detailRow}>
              <View style={styles.detailMeta}>
                <View style={styles.detailIconWrap}>
                  <Ionicons color={colors.accent} name={row.icon} size={18} />
                </View>
                <AppText color={colors.textMuted}>{row.label}</AppText>
              </View>
              <AppText variant="section" weight="bold">
                {detailMap[row.key]}
              </AppText>
            </View>
          ))}
        </View>
      </Card>

      <View style={styles.actions}>
        <Button label="Edit Profile" onPress={() => setEditing(true)} />
        <Button label="Logout" onPress={handleLogout} variant="secondary" />
      </View>

      <Modal visible={editing} transparent animationType="slide" statusBarTranslucent>
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard}>
            <AppText variant="title" weight="bold">
              Edit Profile
            </AppText>
            <Input
              label="Name"
              value={form.name}
              onChangeText={(value) => setForm((current) => ({ ...current, name: value }))}
            />
            <Input
              label="Age"
              value={form.age}
              onChangeText={(value) => setForm((current) => ({ ...current, age: value }))}
              keyboardType="number-pad"
            />
            <Input
              label="Weight (kg)"
              value={form.weight}
              onChangeText={(value) => setForm((current) => ({ ...current, weight: value }))}
              keyboardType="decimal-pad"
            />
            <Input
              label="Height (cm)"
              value={form.height}
              onChangeText={(value) => setForm((current) => ({ ...current, height: value }))}
              keyboardType="number-pad"
            />
            <Button label="Save Changes" onPress={handleSave} />
            <Button label="Cancel" onPress={() => setEditing(false)} variant="ghost" />
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.lg
  },
  heroText: {
    alignItems: "center",
    gap: spacing.sm
  },
  center: {
    textAlign: "center"
  },
  avatarGlow: {
    borderRadius: radii.pill,
    padding: 6,
    backgroundColor: colors.accentSoft,
    ...shadows.glow
  },
  avatar: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: colors.cardAlt,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border
  },
  infoCard: {
    gap: spacing.md
  },
  detailsList: {
    gap: spacing.md
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    paddingVertical: 2
  },
  detailMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm
  },
  detailIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.cardAlt
  },
  actions: {
    gap: spacing.sm
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: "center",
    padding: spacing.md
  },
  modalCard: {
    gap: spacing.md
  }
});
