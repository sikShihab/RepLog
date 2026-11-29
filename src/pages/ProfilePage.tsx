import { Dumbbell, Flag, Ruler, Zap } from "lucide-react";
import { useEffect, useState } from "react";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { goalLabels, levelLabels } from "@/constants/copy";
import { useApp } from "@/hooks/useApp";

interface ProfilePageProps {
  onLoggedOut: () => void;
}

const profileRows = [
  { key: "weight", label: "Weight", Icon: Dumbbell },
  { key: "height", label: "Height", Icon: Ruler },
  { key: "goal", label: "Goal", Icon: Flag },
  { key: "level", label: "Level", Icon: Zap }
] as const;

export const ProfilePage = ({ onLoggedOut }: ProfilePageProps) => {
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
    .filter(Boolean)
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
    onLoggedOut();
  };

  return (
    <Screen>
      <Card
        tone="accent"
        glow
        style={{
          alignItems: "center",
          gap: 18,
          paddingTop: 28,
          paddingBottom: 28,
          textAlign: "center"
        }}
      >
        <div
          className="halo-orb"
          style={{ top: -80, width: 260, height: 260 }}
          aria-hidden="true"
        />
        <div style={{ borderRadius: 999, boxShadow: "0 0 22px rgba(59, 130, 246, 0.24)" }}>
          <div
            style={{
              width: 124,
              height: 124,
              borderRadius: 62,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px solid var(--border)",
              background: "linear-gradient(135deg, rgba(56, 189, 248, 0.22), rgba(59, 130, 246, 0.12))"
            }}
          >
            <div
              style={{
                width: 108,
                height: 108,
                borderRadius: 54,
                backgroundColor: "var(--surface-interactive)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid var(--border)"
              }}
            >
              <AppText variant="display" weight="bold">
                {initials || "SL"}
              </AppText>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
          <AppText as="h1" variant="display" weight="bold">
            {profile.name}
          </AppText>
          <AppText color="var(--text-muted)">{profile.email}</AppText>
        </div>
      </Card>

      <Card tone="raised" style={{ gap: 20 }}>
        <AppText variant="title" weight="bold">
          Profile Details
        </AppText>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {profileRows.map(({ key, label, Icon }) => (
            <div
              key={key}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 14,
                padding: "4px 0"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 21,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: "1px solid var(--border)",
                    background: "linear-gradient(135deg, rgba(56, 189, 248, 0.22), rgba(59, 130, 246, 0.12))"
                  }}
                >
                  <Icon size={18} color="var(--accent)" />
                </div>
                <AppText color="var(--text-muted)">{label}</AppText>
              </div>
              <AppText variant="section" weight="bold">
                {detailMap[key]}
              </AppText>
            </div>
          ))}
        </div>
      </Card>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Button label="Edit Profile" onPress={() => setEditing(true)} />
        <Button label="Logout" onPress={handleLogout} variant="secondary" />
      </div>

      {editing ? (
        <div className="sl-modal-overlay" role="dialog" aria-modal="true" aria-label="Edit Profile">
          <div className="sl-modal-inner">
            <Card tone="raised" style={{ gap: 18 }}>
              <AppText variant="title" weight="bold">
                Edit Profile
              </AppText>
              <Input
                label="Name"
                value={form.name}
                onChangeText={(value) => setForm((c) => ({ ...c, name: value }))}
              />
              <Input
                label="Age"
                type="number"
                inputMode="numeric"
                value={form.age}
                onChangeText={(value) => setForm((c) => ({ ...c, age: value }))}
              />
              <Input
                label="Weight (kg)"
                type="number"
                step="any"
                inputMode="decimal"
                value={form.weight}
                onChangeText={(value) => setForm((c) => ({ ...c, weight: value }))}
              />
              <Input
                label="Height (cm)"
                type="number"
                inputMode="numeric"
                value={form.height}
                onChangeText={(value) => setForm((c) => ({ ...c, height: value }))}
              />
              <Button label="Save Changes" onPress={handleSave} />
              <Button label="Cancel" onPress={() => setEditing(false)} variant="ghost" />
            </Card>
          </div>
        </div>
      ) : null}
    </Screen>
  );
};
