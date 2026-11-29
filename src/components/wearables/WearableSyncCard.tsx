import {
  Activity,
  Bluetooth,
  HeartPulse,
  Moon,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
  Upload,
  Zap
} from "lucide-react";
import { ChangeEvent, useRef, useState } from "react";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useApp } from "@/hooks/useApp";
import { WearableProvider } from "@/types";
import { hapticPresets } from "@/utils/haptics";
import { connectBleHeartRate, providerLabels } from "@/utils/wearableAdapt";

interface WearableSyncCardProps {
  compact?: boolean;
}

const providerPresets: Record<
  Exclude<WearableProvider, "ble_sensor">,
  { hr: number; rhr: number; sleep: number; stress: number; hrv: number }
> = {
  apple_health: { hr: 68, rhr: 54, sleep: 7.8, stress: 26, hrv: 74 },
  garmin: { hr: 72, rhr: 56, sleep: 6.9, stress: 41, hrv: 61 },
  health_connect: { hr: 75, rhr: 59, sleep: 5.4, stress: 76, hrv: 36 }
};

export const WearableSyncCard = ({ compact = false }: WearableSyncCardProps) => {
  const {
    latestWearable,
    adaptiveStatus,
    forceFullIntensity,
    setForceFullIntensity,
    syncWearable
  } = useApp();

  const [syncingProvider, setSyncingProvider] = useState<WearableProvider | null>(null);
  const [bleDevice, setBleDevice] = useState<{ name: string; disconnect: () => void } | null>(null);
  const [liveBleBpm, setLiveBleBpm] = useState<number | null>(null);
  const [showTuner, setShowTuner] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [sleepHours, setSleepHours] = useState(() => latestWearable?.sleepHours ?? 7.4);
  const [stressLevel, setStressLevel] = useState(() => latestWearable?.stressLevel ?? 34);
  const [hrvMs, setHrvMs] = useState(() => latestWearable?.hrvMs ?? 66);
  const [restingHr, setRestingHr] = useState(() => latestWearable?.restingHr ?? 56);

  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  const handleOneTapSync = async (provider: Exclude<WearableProvider, "ble_sensor">) => {
    setErrorMsg(null);
    setSyncingProvider(provider);
    hapticPresets.tap();
    try {
      const preset = providerPresets[provider];
      const jitter = (val: number, span: number) =>
        Math.round((val + (Math.random() - 0.5) * span) * 10) / 10;

      const nextSleep = jitter(preset.sleep, 0.4);
      const nextStress = Math.round(jitter(preset.stress, 6));
      const nextHrv = Math.round(jitter(preset.hrv, 6));
      const nextRhr = Math.round(jitter(preset.rhr, 3));
      const nextHr = Math.round(jitter(preset.hr, 5));

      setSleepHours(nextSleep);
      setStressLevel(nextStress);
      setHrvMs(nextHrv);
      setRestingHr(nextRhr);

      await syncWearable({
        provider,
        heartRateBpm: liveBleBpm ?? nextHr,
        restingHr: nextRhr,
        sleepHours: nextSleep,
        stressLevel: nextStress,
        hrvMs: nextHrv
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not sync wearable snapshot.");
    } finally {
      setSyncingProvider(null);
    }
  };

  const handleBleConnect = async () => {
    setErrorMsg(null);
    if (bleDevice) {
      bleDevice.disconnect();
      setBleDevice(null);
      setLiveBleBpm(null);
      return;
    }

    setSyncingProvider("ble_sensor");
    try {
      let lastSaved = 0;
      const conn = await connectBleHeartRate((bpm) => {
        setLiveBleBpm(bpm);
        const now = Date.now();
        if (now - lastSaved > 12000) {
          lastSaved = now;
          void syncWearable({
            provider: "ble_sensor",
            heartRateBpm: bpm,
            restingHr,
            sleepHours,
            stressLevel,
            hrvMs
          });
        }
      });
      setBleDevice({ name: conn.deviceName, disconnect: conn.disconnect });
      hapticPresets.swipeComplete();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Bluetooth HR pairing canceled or unsupported in this browser."
      );
    } finally {
      setSyncingProvider(null);
    }
  };

  const handleApplyTuner = async () => {
    setErrorMsg(null);
    setSyncingProvider(latestWearable?.provider ?? "apple_health");
    hapticPresets.tap();
    try {
      await syncWearable({
        provider: latestWearable?.provider ?? "apple_health",
        heartRateBpm: liveBleBpm ?? Math.round(restingHr + 12),
        restingHr: Math.round(restingHr),
        sleepHours: Math.round(sleepHours * 10) / 10,
        stressLevel: Math.round(stressLevel),
        hrvMs: Math.round(hrvMs)
      });
      setShowTuner(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save wearable snapshot.");
    } finally {
      setSyncingProvider(null);
    }
  };

  const handleImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setErrorMsg(null);
    try {
      const text = await file.text();
      const data = JSON.parse(text) as Record<string, unknown>;
      const nextSleep = Math.max(1, Math.min(16, Number(data.sleepHours ?? data.sleep ?? 7)));
      const nextStress = Math.max(0, Math.min(100, Number(data.stressLevel ?? data.stress ?? 40)));
      const nextHrv = Math.max(10, Math.min(200, Number(data.hrvMs ?? data.hrv ?? 58)));
      const nextRhr = Math.max(35, Math.min(130, Number(data.restingHr ?? data.rhr ?? 58)));
      const nextHr = Math.max(35, Math.min(220, Number(data.heartRateBpm ?? data.hr ?? 72)));
      const providerRaw = String(data.provider ?? "apple_health");
      const provider: WearableProvider =
        providerRaw === "garmin" || providerRaw === "health_connect"
          ? providerRaw
          : "apple_health";

      setSleepHours(nextSleep);
      setStressLevel(nextStress);
      setHrvMs(nextHrv);
      setRestingHr(nextRhr);

      await syncWearable({
        provider,
        heartRateBpm: nextHr,
        restingHr: nextRhr,
        sleepHours: nextSleep,
        stressLevel: nextStress,
        hrvMs: nextHrv
      });
      hapticPresets.swipeComplete();
    } catch {
      setErrorMsg("Import failed. Provide JSON with sleepHours, stressLevel, hrvMs, restingHr.");
    }
  };

  const modeColor =
    adaptiveStatus.mode === "recovery"
      ? "var(--warning)"
      : adaptiveStatus.mode === "peak"
        ? "var(--accent)"
        : "var(--lavender)";

  return (
    <Card
      tone={adaptiveStatus.mode === "recovery" ? "raised" : "default"}
      style={{
        padding: compact ? 18 : 22,
        gap: 14,
        borderColor:
          adaptiveStatus.mode === "recovery"
            ? "rgba(251, 191, 36, 0.4)"
            : "rgba(56, 189, 248, 0.24)"
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 12,
          flexWrap: "wrap"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 14,
              backgroundColor:
                adaptiveStatus.mode === "recovery" ? "var(--warning-soft)" : "var(--hydro-soft)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0
            }}
          >
            {adaptiveStatus.mode === "recovery" ? (
              <ShieldAlert size={20} color="var(--warning)" />
            ) : (
              <HeartPulse size={20} color="var(--hydro)" />
            )}
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <AppText variant="section" weight="bold">
                Wearable Sync &amp; Readiness
              </AppText>
              {latestWearable ? (
                <span
                  style={{
                    padding: "2px 9px",
                    borderRadius: 999,
                    backgroundColor: "rgba(255,255,255,0.08)",
                    fontSize: 11,
                    fontWeight: 700,
                    color: modeColor
                  }}
                >
                  {providerLabels[latestWearable.provider]}
                </span>
              ) : null}
            </div>
            <AppText variant="caption" color={modeColor} weight="bold">
              {adaptiveStatus.headline}
            </AppText>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button
            type="button"
            onClick={() => setShowTuner((v) => !v)}
            className={`sl-filter-chip ${showTuner ? "sl-filter-chip--active" : ""}`}
            style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 36 }}
          >
            <SlidersHorizontal size={13} />
            <span>{showTuner ? "Hide Tuner" : "Sleep / Stress"}</span>
          </button>
        </div>
      </div>

      {/* Telemetry metrics strip */}
      {latestWearable ? (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(105px, 1fr))",
            gap: 10
          }}
        >
          <div
            style={{
              padding: "10px 12px",
              borderRadius: 14,
              backgroundColor: "var(--surface-interactive)",
              border: "1px solid var(--border)"
            }}
          >
            <AppText variant="caption" color="var(--text-faint)">
              Recovery
            </AppText>
            <AppText variant="title" weight="bold" color={modeColor} className="mono-num">
              {latestWearable.recoveryScore}%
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
              Sleep
            </AppText>
            <AppText variant="title" weight="bold" className="mono-num">
              {latestWearable.sleepHours.toFixed(1)}h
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
              Live / RHR
            </AppText>
            <AppText variant="title" weight="bold" color="var(--hydro)" className="mono-num">
              {liveBleBpm ?? latestWearable.heartRateBpm}
              <span style={{ fontSize: 12, color: "var(--text-faint)" }}> bpm</span>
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
              Stress · HRV
            </AppText>
            <AppText variant="section" weight="bold" className="mono-num">
              {latestWearable.stressLevel} · {latestWearable.hrvMs}ms
            </AppText>
          </div>
        </div>
      ) : (
        <AppText variant="caption" color="var(--text-muted)">
          {adaptiveStatus.reason}
        </AppText>
      )}

      {adaptiveStatus.mode === "recovery" || forceFullIntensity ? (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
            padding: "10px 14px",
            borderRadius: 14,
            backgroundColor: forceFullIntensity ? "var(--accent-soft)" : "var(--warning-soft)",
            border: `1px solid ${forceFullIntensity ? "rgba(216,242,85,0.35)" : "rgba(251,191,36,0.35)"}`,
            flexWrap: "wrap"
          }}
        >
          <AppText
            variant="caption"
            color={forceFullIntensity ? "var(--accent)" : "var(--warning)"}
            style={{ flex: 1, minWidth: 180 }}
          >
            {adaptiveStatus.reason}
          </AppText>
          <Button
            label={forceFullIntensity ? "Use Auto-Adapt" : "Override 100%"}
            onPress={() => setForceFullIntensity(!forceFullIntensity)}
            variant="ghost"
            compact
          />
        </div>
      ) : null}

      {/* One-tap wearable provider sync pills */}
      <div className="sl-filter-row">
        <button
          type="button"
          onClick={() => handleOneTapSync("apple_health")}
          disabled={syncingProvider !== null}
          className="sl-filter-chip"
          style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
        >
          <RefreshCw size={13} color="var(--accent)" />
          <span>{syncingProvider === "apple_health" ? "Syncing..." : "Apple Health"}</span>
        </button>

        <button
          type="button"
          onClick={() => handleOneTapSync("garmin")}
          disabled={syncingProvider !== null}
          className="sl-filter-chip"
          style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
        >
          <Activity size={13} color="var(--hydro)" />
          <span>{syncingProvider === "garmin" ? "Syncing..." : "Garmin Connect"}</span>
        </button>

        <button
          type="button"
          onClick={() => handleOneTapSync("health_connect")}
          disabled={syncingProvider !== null}
          className="sl-filter-chip"
          style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
        >
          <Zap size={13} color="var(--warning)" />
          <span>
            {syncingProvider === "health_connect" ? "Syncing..." : "Health Connect (Fatigued)"}
          </span>
        </button>

        <button
          type="button"
          onClick={handleBleConnect}
          disabled={syncingProvider === "ble_sensor"}
          className={`sl-filter-chip ${bleDevice ? "sl-filter-chip--active" : ""}`}
          style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
        >
          <Bluetooth size={13} />
          <span>
            {bleDevice
              ? `${bleDevice.name} (${liveBleBpm ?? "--"} bpm)`
              : "Pair BLE HR"}
          </span>
        </button>

        <input
          ref={jsonInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleImportJson}
          style={{ display: "none" }}
        />
        <button
          type="button"
          onClick={() => jsonInputRef.current?.click()}
          className="sl-filter-chip"
          style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
        >
          <Upload size={13} />
          <span>Import JSON</span>
        </button>
      </div>

      {showTuner ? (
        <div
          style={{
            padding: 14,
            borderRadius: 16,
            backgroundColor: "var(--surface-interactive)",
            border: "1px solid var(--border-strong)",
            display: "flex",
            flexDirection: "column",
            gap: 12
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Moon size={15} color="var(--lavender)" />
            <AppText variant="label" weight="bold">
              Adjust Recovery Telemetry (Sleep &lt; 6h or Stress ≥ 72 triggers Auto-Adapt)
            </AppText>
          </div>

          <div className="grid-stats-2">
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                Sleep: <strong className="mono-num">{sleepHours.toFixed(1)} hrs</strong>
              </span>
              <input
                type="range"
                min={3.5}
                max={10}
                step={0.1}
                value={sleepHours}
                onChange={(e) => setSleepHours(Number(e.target.value))}
                style={{ accentColor: "var(--accent)" }}
              />
            </label>

            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                Stress Level: <strong className="mono-num">{stressLevel}/100</strong>
              </span>
              <input
                type="range"
                min={10}
                max={95}
                step={1}
                value={stressLevel}
                onChange={(e) => setStressLevel(Number(e.target.value))}
                style={{ accentColor: "var(--warning)" }}
              />
            </label>

            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                HRV: <strong className="mono-num">{hrvMs} ms</strong>
              </span>
              <input
                type="range"
                min={20}
                max={110}
                step={1}
                value={hrvMs}
                onChange={(e) => setHrvMs(Number(e.target.value))}
                style={{ accentColor: "var(--hydro)" }}
              />
            </label>

            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                Resting HR: <strong className="mono-num">{restingHr} bpm</strong>
              </span>
              <input
                type="range"
                min={42}
                max={88}
                step={1}
                value={restingHr}
                onChange={(e) => setRestingHr(Number(e.target.value))}
                style={{ accentColor: "var(--lavender)" }}
              />
            </label>
          </div>

          <Button label="Save Telemetry & Recalculate" onPress={handleApplyTuner} compact />
        </div>
      ) : null}

      {errorMsg ? (
        <AppText variant="caption" color="var(--warning)">
          {errorMsg}
        </AppText>
      ) : null}
    </Card>
  );
};
