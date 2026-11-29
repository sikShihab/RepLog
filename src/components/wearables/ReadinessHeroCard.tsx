import { Moon, RefreshCw, ShieldAlert, Sparkles, Zap } from "lucide-react";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { GlowingActivityRing } from "@/components/ui/LiquidRing";
import { useApp } from "@/hooks/useApp";
import { hapticPresets } from "@/utils/haptics";
import { providerLabels } from "@/utils/wearableAdapt";

export const ReadinessHeroCard = () => {
  const {
    latestWearable,
    adaptiveStatus,
    readinessBreakdown,
    connectorPrefs,
    autoSyncing,
    triggerAutoSync,
    forceFullIntensity,
    setForceFullIntensity
  } = useApp();

  const ringColor =
    adaptiveStatus.mode === "recovery"
      ? "#FBBF24"
      : adaptiveStatus.mode === "peak"
        ? "#D8F255"
        : "#C5B4FB";

  const syncedAgoLabel = (() => {
    const iso = latestWearable?.syncedAt || connectorPrefs.lastAutoSyncAt;
    if (!iso) return "Auto-sync active";
    const diffMin = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
    if (diffMin < 2) return "Synced just now";
    if (diffMin < 60) return `Synced ${diffMin}m ago`;
    const hrs = Math.round(diffMin / 60);
    return `Synced ${hrs}h ago`;
  })();

  const sourceProviderLabel = latestWearable
    ? providerLabels[latestWearable.provider]
    : connectorPrefs.appleFitnessConnected
      ? "Apple Fitness"
      : "Health Connector";

  return (
    <Card
      tone="raised"
      style={{
        padding: 20,
        gap: 16,
        borderColor:
          adaptiveStatus.mode === "recovery"
            ? "rgba(251, 191, 36, 0.42)"
            : adaptiveStatus.mode === "peak"
              ? "rgba(216, 242, 85, 0.42)"
              : "rgba(197, 180, 251, 0.34)"
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 18,
          flexWrap: "wrap"
        }}
      >
        {/* Left: Glowing Readiness Ring */}
        <div style={{ display: "flex", alignItems: "center", gap: 18, flex: 1, minWidth: 240 }}>
          <GlowingActivityRing
            ratio={Math.max(0.08, Math.min(1, readinessBreakdown.score / 100))}
            size={110}
            strokeWidth={12}
            primaryColor={ringColor}
            secondaryColor="#38BDF8"
            centerLabel={`${readinessBreakdown.score}`}
            centerSublabel="READINESS"
          />

          <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span
                style={{
                  padding: "3px 9px",
                  borderRadius: 999,
                  backgroundColor: "var(--accent-soft)",
                  color: "var(--accent)",
                  fontSize: 11,
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5
                }}
              >
                <Sparkles size={11} />
                {connectorPrefs.autoSyncEnabled ? "Auto-Sync Sleep" : "Manual Sync"} ·{" "}
                {sourceProviderLabel}
              </span>
              <AppText variant="caption" color="var(--text-faint)">
                {syncedAgoLabel}
              </AppText>
            </div>

            <AppText variant="title" weight="bold" style={{ lineHeight: 1.15 }}>
              {adaptiveStatus.headline}
            </AppText>

            <AppText variant="caption" color="var(--text-muted)">
              {readinessBreakdown.summary}
            </AppText>
          </div>
        </div>

        {/* Right: Intensity Pill + Sync Now */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            gap: 10,
            flexShrink: 0
          }}
        >
          <span
            style={{
              padding: "6px 12px",
              borderRadius: 999,
              backgroundColor:
                adaptiveStatus.mode === "recovery"
                  ? "var(--warning-soft)"
                  : adaptiveStatus.mode === "peak"
                    ? "var(--accent-soft)"
                    : "var(--lavender-soft)",
              color: readinessBreakdown.intensityColor,
              fontSize: 12,
              fontWeight: 800,
              display: "inline-flex",
              alignItems: "center",
              gap: 6
            }}
          >
            {adaptiveStatus.mode === "recovery" ? (
              <ShieldAlert size={14} />
            ) : (
              <Zap size={14} />
            )}
            <span>Workout Load: {readinessBreakdown.intensityTag}</span>
          </span>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {adaptiveStatus.mode === "recovery" || forceFullIntensity ? (
              <Button
                label={forceFullIntensity ? "Use Auto-Adapt" : "Override 100%"}
                onPress={() => {
                  hapticPresets.tap();
                  setForceFullIntensity(!forceFullIntensity);
                }}
                variant="ghost"
                compact
              />
            ) : null}
            <Button
              label={autoSyncing ? "Syncing..." : "Sync Sleep"}
              onPress={() => {
                hapticPresets.tap();
                void triggerAutoSync(true);
              }}
              disabled={autoSyncing}
              variant="secondary"
              compact
              icon={<RefreshCw size={13} color="var(--ink-dark)" />}
            />
          </div>
        </div>
      </div>

      {/* Sleep & Recovery Breakdown Bar */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
          gap: 10
        }}
      >
        <div
          style={{
            padding: "10px 12px",
            borderRadius: 14,
            backgroundColor: "var(--surface-interactive)",
            border: "1px solid var(--border)",
            display: "flex",
            alignItems: "center",
            gap: 10
          }}
        >
          <Moon size={16} color="var(--lavender)" />
          <div>
            <AppText variant="caption" color="var(--text-faint)">
              Sleep Synced
            </AppText>
            <AppText variant="label" weight="bold" className="mono-num">
              {readinessBreakdown.sleepHours.toFixed(1)}h · {readinessBreakdown.sleepQualityLabel}
            </AppText>
          </div>
        </div>

        <div
          style={{
            padding: "10px 12px",
            borderRadius: 14,
            backgroundColor: "var(--surface-interactive)",
            border: "1px solid var(--border)"
          }}
        >
          <AppText variant="caption" color="var(--text-faint)">
            HRV Balance
          </AppText>
          <AppText variant="label" weight="bold" color="var(--hydro)" className="mono-num">
            {latestWearable?.hrvMs ?? 68} ms
          </AppText>
        </div>

        <div
          style={{
            padding: "10px 12px",
            borderRadius: 14,
            backgroundColor: "var(--surface-interactive)",
            border: "1px solid var(--border)"
          }}
        >
          <AppText variant="caption" color="var(--text-faint)">
            Resting HR
          </AppText>
          <AppText variant="label" weight="bold" color="var(--accent)" className="mono-num">
            {latestWearable?.restingHr ?? 55} bpm
          </AppText>
        </div>

        <div
          style={{
            padding: "10px 12px",
            borderRadius: 14,
            backgroundColor: "var(--surface-interactive)",
            border: "1px solid var(--border)"
          }}
        >
          <AppText variant="caption" color="var(--text-faint)">
            Stress Index
          </AppText>
          <AppText variant="label" weight="bold" className="mono-num">
            {latestWearable?.stressLevel ?? 28}/100
          </AppText>
        </div>
      </div>
    </Card>
  );
};
