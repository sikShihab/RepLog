import { router } from "expo-router";
import { useState } from "react";
import { Modal, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { goalLabels, levelLabels } from "@/constants/copy";
import { useApp } from "@/hooks/useApp";
import { colors, spacing } from "@/theme";

export default function ProfileScreen() {
  const { profile, signOut, updateProfile } = useApp();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: profile?.name ?? "",
    weight: String(profile?.weight ?? ""),
    height: String(profile?.height ?? ""),
    age: String(profile?.age ?? "")
  });

  if (!profile) {
    return (
      <Screen>
        <SkeletonBlock height={200} />
        <SkeletonBlock height={220} />
      </Screen>
    );
  }

  const initials = profile.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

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
        <View style={styles.avatar}>
          <AppText variant="title" weight="bold">
            {initials}
          </AppText>
        </View>
        <View style={styles.heroText}>
          <AppText variant="display" weight="bold">
            {profile.name}
          </AppText>
          <AppText color={colors.textMuted}>{profile.email}</AppText>
        </View>
      </Card>

      <Card style={styles.infoCard}>
        <AppText variant="title" weight="bold">
          Profile Details
        </AppText>
        <View style={styles.rowBetween}>
          <AppText color={colors.textMuted}>Weight</AppText>
          <AppText weight="bold">{profile.weight} kg</AppText>
        </View>
        <View style={styles.rowBetween}>
          <AppText color={colors.textMuted}>Height</AppText>
          <AppText weight="bold">{profile.height} cm</AppText>
        </View>
        <View style={styles.rowBetween}>
          <AppText color={colors.textMuted}>Goal</AppText>
          <AppText weight="bold">{goalLabels[profile.goal]}</AppText>
        </View>
        <View style={styles.rowBetween}>
          <AppText color={colors.textMuted}>Level</AppText>
          <AppText weight="bold">{levelLabels[profile.level]}</AppText>
        </View>
      </Card>

      <Button label="Edit Profile" onPress={() => setEditing(true)} />
      <Button label="Logout" onPress={handleLogout} variant="secondary" />

      <Modal visible={editing} transparent animationType="slide">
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
    gap: spacing.lg
  },
  heroText: {
    alignItems: "center",
    gap: spacing.md
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center"
  },
  infoCard: {
    gap: spacing.lg
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: "center",
    padding: spacing.lg
  },
  modalCard: {
    gap: spacing.lg
  }
});
