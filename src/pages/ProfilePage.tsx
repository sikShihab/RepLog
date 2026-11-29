import { Dumbbell, Flame, Flag, LogOut, Pencil, Ruler, SlidersHorizontal, Zap } from "lucide-react";
import { useEffect, useState } from "react";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { ConnectedAppsCard } from "@/components/wearables/ConnectedAppsCard";
import { WearableSyncCard } from "@/components/wearables/WearableSyncCard";
import { goalLabels, levelLabels } from "@/constants/copy";
import { useApp } from "@/hooks/useApp";
import { ExperienceLevel, FitnessGoal } from "@/types";

interface ProfilePageProps {
  onOpenPlanSetup: () => void;
}

const profileRows = [
  { key: "weight", label: "Weight", Icon: Dumbbell },
  { key: "height", label: "Height", Icon: Ruler },
  { key: "goal", label: "Goal", Icon: Flag },
  { key: "level", label: "Level", Icon: Zap },
  { key: "dailyCalorieTarget", label: "Daily Burn Target", Icon: Flame }
] as const;

export const ProfilePage = ({ onOpenPlanSetup }: ProfilePageProps) => {
  const { profile, signOut, updateProfile } = useApp();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [form, setForm] = useState({
    name: profile?.name ?? "",
    weight: String(profile?.weight ?? ""),
    height: String(profile?.height ?? ""),
    age: String(profile?.age ?? ""),
    dailyCalorieTarget: String(profile?.dailyCalorieTarget ?? 600),
    goal: (profile?.goal ?? "muscle_gain") as FitnessGoal,
    level: (profile?.level ?? "beginner") as ExperienceLevel
  });

  useEffect(() => {
    if (!profile) {
      return;
    }

    setForm({
      name: profile.name,
      weight: String(profile.weight),
      height: String(profile.height),
      age: String(profile.age),
      dailyCalorieTarget: String(profile.dailyCalorieTarget ?? 600),
      goal: profile.goal,
      level: profile.level
    });
  }, [profile]);

  if (!profile) {
    return (
      <Screen>
        <SkeletonBlock height={180} />
        <SkeletonBlock height={260} />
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
    level: levelLabels[profile.level],
    dailyCalorieTarget: `${profile.dailyCalorieTarget ?? 600} kcal`
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateProfile({
        name: form.name.trim() || profile.name,
        age: Number(form.age) || profile.age,
        weight: Number(form.weight) || profile.weight,
        height: Number(form.height) || profile.height,
        dailyCalorieTarget: Number(form.dailyCalorieTarget) || profile.dailyCalorieTarget,
        goal: form.goal,
        level: form.level
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen className="anim-entry">
      <AppText as="h1" variant="display" weight="bold">
        Profile
      </AppText>

      <div className="grid-home">
        <Card
          tone="accent"
          style={{
            alignItems: "center",
            justifyContent: "center",
            gap: 16,
            padding: 28,
            textAlign: "center"
          }}
        >
          <div
            style={{
              width: 96,
              height: 96,
              borderRadius: 999,
              backgroundColor: "var(--lavender-soft)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
              border: "2px solid var(--accent)"
            }}
          >
            {profile.photoURL && !avatarFailed ? (
              <img
                src={profile.photoURL}
                alt={profile.name}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              <AppText variant="display" weight="bold" color="var(--lavender)">
                {initials || "SL"}
              </AppText>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <AppText variant="title" weight="bold">
              {profile.name}
            </AppText>
            <AppText color="var(--text-muted)">
              {profile.email} · {profile.age} yrs
            </AppText>
          </div>

          <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 10, marginTop: 8 }}>
            <Button
              label="Tune Goal & Level"
              onPress={onOpenPlanSetup}
              icon={<SlidersHorizontal size={16} color="var(--ink-dark)" />}
            />
            <Button
              label="Quick Edit Stats"
              onPress={() => setEditing(true)}
              variant="secondary"
              icon={<Pencil size={16} color="var(--ink-dark)" />}
            />
            <Button
              label="Sign Out"
              onPress={signOut}
              variant="ghost"
              icon={<LogOut size={16} />}
            />
          </div>
        </Card>

        <Card style={{ gap: 8, padding: 0, overflow: "hidden" }}>
          <div style={{ padding: "20px 20px 8px 20px" }}>
            <AppText variant="title" weight="bold">
              Training Profile
            </AppText>
          </div>
          <div>
            {profileRows.map(({ key, label, Icon }) => (
              <div
                key={key}
                className="sl-divider-row"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 14,
                  padding: "16px 20px"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 11,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: key === "dailyCalorieTarget" ? "var(--lavender-soft)" : "var(--accent-soft)"
                    }}
                  >
                    <Icon
                      size={17}
                      color={key === "dailyCalorieTarget" ? "var(--lavender)" : "var(--accent)"}
                    />
                  </div>
                  <AppText color="var(--text-muted)">{label}</AppText>
                </div>
                <AppText variant="section" weight="bold" className="tabular">
                  {detailMap[key]}
                </AppText>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <ConnectedAppsCard />

      <WearableSyncCard />

      {editing ? (
        <div className="sl-modal-overlay" role="dialog" aria-modal="true" aria-label="Edit Profile">
          <div className="sl-modal-inner">
            <Card tone="raised" style={{ gap: 16 }}>
              <AppText variant="title" weight="bold">
                Edit Profile
              </AppText>
              <Input
                label="Name"
                value={form.name}
                onChangeText={(value) => setForm((c) => ({ ...c, name: value }))}
              />
              <div className="grid-stats-2">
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
                <Input
                  label="Daily Burn Target (kcal)"
                  type="number"
                  inputMode="numeric"
                  value={form.dailyCalorieTarget}
                  onChangeText={(value) =>
                    setForm((c) => ({ ...c, dailyCalorieTarget: value }))
                  }
                />
              </div>

              <div className="sl-input-wrap">
                <AppText variant="caption" weight="medium" color="var(--text-muted)">
                  Goal
                </AppText>
                <select
                  value={form.goal}
                  onChange={(e) =>
                    setForm((c) => ({ ...c, goal: e.target.value as FitnessGoal }))
                  }
                  style={{
                    minHeight: 48,
                    padding: "0 16px",
                    borderRadius: 14,
                    border: "1px solid var(--border)",
                    backgroundColor: "var(--surface-interactive)",
                    color: "var(--text)",
                    fontSize: 15,
                    fontWeight: 500
                  }}
                >
                  {(Object.keys(goalLabels) as FitnessGoal[]).map((g) => (
                    <option key={g} value={g}>
                      {goalLabels[g]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sl-input-wrap">
                <AppText variant="caption" weight="medium" color="var(--text-muted)">
                  Experience Level
                </AppText>
                <select
                  value={form.level}
                  onChange={(e) =>
                    setForm((c) => ({ ...c, level: e.target.value as ExperienceLevel }))
                  }
                  style={{
                    minHeight: 48,
                    padding: "0 16px",
                    borderRadius: 14,
                    border: "1px solid var(--border)",
                    backgroundColor: "var(--surface-interactive)",
                    color: "var(--text)",
                    fontSize: 15,
                    fontWeight: 500
                  }}
                >
                  {(Object.keys(levelLabels) as ExperienceLevel[]).map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {levelLabels[lvl]}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 4 }}>
                <Button
                  label={saving ? "Saving..." : "Save Changes"}
                  onPress={handleSave}
                  disabled={saving}
                />
                <Button label="Cancel" onPress={() => setEditing(false)} variant="ghost" />
              </div>
            </Card>
          </div>
        </div>
      ) : null}
    </Screen>
  );
};
