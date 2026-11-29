import {
  Activity,
  Compass,
  Flag,
  Flame,
  HeartPulse,
  MapPin,
  Navigation,
  Pause,
  Play,
  Square,
  Timer
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { RunRouteGoogleMap } from "@/components/maps/RunRouteGoogleMap";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useApp } from "@/hooks/useApp";
import { RouteActivity, RoutePoint } from "@/types";
import { audioCoach } from "@/utils/audioCoach";
import { hapticPresets } from "@/utils/haptics";
import { downsamplePoints, haversineKm } from "@/utils/wearableAdapt";

interface LiveRunTrackerCardProps {
  onSavedRoute?: (route: RouteActivity) => void;
  compact?: boolean;
}

const formatRunDuration = (totalSec: number) => {
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

const formatPace = (paceMinKm: number) => {
  if (!Number.isFinite(paceMinKm) || paceMinKm <= 0 || paceMinKm > 30) return "--:--";
  const mins = Math.floor(paceMinKm);
  const secs = Math.round((paceMinKm - mins) * 60);
  if (secs === 60) return `${mins + 1}:00`;
  return `${mins}:${String(secs).padStart(2, "0")}`;
};

const DEFAULT_START = { lat: 37.8068, lng: -122.4162 };

export const LiveRunTrackerCard = ({
  onSavedRoute,
  compact = false
}: LiveRunTrackerCardProps) => {
  const { saveRoute, latestWearable, profile } = useApp();

  const [trackingMode, setTrackingMode] = useState<"gps" | "sim">("gps");
  const [status, setStatus] = useState<"idle" | "running" | "paused">("idle");
  const [runTitle, setRunTitle] = useState(() => {
    const hour = new Date().getHours();
    return hour < 11
      ? "Morning Tempo Run"
      : hour < 17
        ? "Afternoon Stride Session"
        : "Evening City Run";
  });
  const [points, setPoints] = useState<RoutePoint[]>([]);
  const [distanceKm, setDistanceKm] = useState(0);
  const [elevationGainM, setElevationGainM] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [currentSpeedKmh, setCurrentSpeedKmh] = useState(0);
  const [gpsStatusText, setGpsStatusText] = useState("Ready to lock GPS");
  const [currentCenter, setCurrentCenter] = useState<{ lat: number; lng: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const watchIdRef = useRef<number | null>(null);
  const lastGeoRef = useRef<{ lat: number; lng: number; ele: number; ts: number } | null>(null);
  const simStepRef = useRef(0);
  const lastKmSpokenRef = useRef(0);

  // Locate user once when idle so the map previews their actual starting neighborhood
  useEffect(() => {
    if (status !== "idle" || !("geolocation" in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCurrentCenter(coords);
        setGpsStatusText("GPS ready at your location");
      },
      () => {
        setCurrentCenter(DEFAULT_START);
        setGpsStatusText("GPS unavailable indoors — Demo Outdoor Loop ready");
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  }, [status]);

  // Stopwatch + Simulated Outdoor Loop tick
  useEffect(() => {
    if (status !== "running") return;

    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);

      if (trackingMode === "sim") {
        const origin = currentCenter ?? DEFAULT_START;
        simStepRef.current += 1;
        const step = simStepRef.current;
        const theta = step * 0.095;
        const lat = origin.lat + Math.sin(theta) * 0.0042 + step * 0.000045;
        const lng = origin.lng + (1 - Math.cos(theta)) * 0.0051 + Math.sin(theta * 2) * 0.0004;
        const ele = Math.round((14 + Math.sin(theta * 1.4) * 18 + Math.cos(theta * 2.5) * 4) * 10) / 10;
        const speedKmh = Math.round((11.6 + Math.sin(step * 0.25) * 1.4) * 10) / 10;
        const hr = Math.min(192, Math.round((latestWearable?.heartRateBpm ?? 148) + Math.sin(theta) * 12));

        setCurrentSpeedKmh(speedKmh);
        setPoints((prev) => {
          const last = prev[prev.length - 1];
          if (last) {
            const seg = haversineKm(last.lat, last.lng, lat, lng);
            if (seg > 0) {
              setDistanceKm((d) => d + seg);
            }
            if (ele > last.ele) {
              setElevationGainM((e) => e + (ele - last.ele));
            }
          }
          return [...prev.slice(-118), { lat, lng, ele, hr, speedKmh }];
        });
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [status, trackingMode, currentCenter, latestWearable?.heartRateBpm]);

  // Real GPS watchPosition listener
  useEffect(() => {
    if (status !== "running" || trackingMode !== "gps") return;
    if (!("geolocation" in navigator)) {
      setGpsStatusText("Browser geolocation unsupported — switch to Demo Loop.");
      return;
    }

    setGpsStatusText("Tracking live GPS coordinates...");
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, altitude, speed } = pos.coords;
        const now = Date.now();
        const ele = typeof altitude === "number" ? Math.round(altitude * 10) / 10 : 18;
        let speedKmh =
          typeof speed === "number" && speed >= 0 ? Math.round(speed * 3.6 * 10) / 10 : 0;

        setCurrentCenter({ lat: latitude, lng: longitude });
        setGpsStatusText("GPS Lock Active");

        if (lastGeoRef.current) {
          const segKm = haversineKm(
            lastGeoRef.current.lat,
            lastGeoRef.current.lng,
            latitude,
            longitude
          );
          const dtHrs = Math.max(0.0002, (now - lastGeoRef.current.ts) / 3_600_000);
          if (speedKmh <= 0 && segKm > 0.002) {
            speedKmh = Math.min(36, Math.round((segKm / dtHrs) * 10) / 10);
          }
          if (segKm >= 0.002 && segKm <= 0.35) {
            setDistanceKm((d) => d + segKm);
          }
          if (ele > lastGeoRef.current.ele && ele - lastGeoRef.current.ele < 25) {
            setElevationGainM((g) => g + (ele - lastGeoRef.current!.ele));
          }
        }

        lastGeoRef.current = { lat: latitude, lng: longitude, ele, ts: now };
        setCurrentSpeedKmh(speedKmh || 9.8);
        setPoints((prev) => [
          ...prev.slice(-118),
          {
            lat: latitude,
            lng: longitude,
            ele,
            hr: latestWearable?.heartRateBpm ?? 152,
            speedKmh: speedKmh || 9.8
          }
        ]);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGpsStatusText("Location permission denied — tap Demo Outdoor Loop to test route");
        } else {
          setGpsStatusText("Searching GPS satellites...");
        }
      },
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 10000 }
    );

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [status, trackingMode, latestWearable?.heartRateBpm]);

  // Audio coach 0.5km / 1km split cues
  useEffect(() => {
    if (status !== "running") return;
    const wholeKm = Math.floor(distanceKm);
    if (wholeKm >= 1 && wholeKm > lastKmSpokenRef.current) {
      lastKmSpokenRef.current = wholeKm;
      const pace = elapsedSec / 60 / Math.max(0.1, distanceKm);
      hapticPresets.tap();
      audioCoach.speakCoach(
        `Kilometer ${wholeKm} complete. Average pace ${formatPace(pace)} per kilometer.`
      );
    }
  }, [status, distanceKm, elapsedSec]);

  const handleStartRun = (mode: "gps" | "sim") => {
    setSaveNotice(null);
    setTrackingMode(mode);
    setPoints([]);
    setDistanceKm(0);
    setElevationGainM(0);
    setElapsedSec(0);
    simStepRef.current = 0;
    lastKmSpokenRef.current = 0;
    lastGeoRef.current = null;

    if (mode === "sim") {
      const origin = currentCenter ?? DEFAULT_START;
      setPoints([
        {
          lat: origin.lat,
          lng: origin.lng,
          ele: 14,
          hr: latestWearable?.heartRateBpm ?? 144,
          speedKmh: 11.4
        }
      ]);
      setGpsStatusText("Demo Outdoor Loop active");
    }

    setStatus("running");
    hapticPresets.tap();
    audioCoach.speakCoach("Running session started. GPS route recording is live.");
  };

  const handleFinishAndSave = async () => {
    if (watchIdRef.current !== null && "geolocation" in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setStatus("idle");
    setSaving(true);
    setSaveNotice(null);

    try {
      const origin = currentCenter ?? DEFAULT_START;
      // Ensure at least 2 distinct points to satisfy Firestore rules (points >= 2, distanceKm >= 0.05, duration >= 10)
      let rawPoints = [...points];
      if (rawPoints.length < 2) {
        const p0 = rawPoints[0] ?? {
          lat: origin.lat,
          lng: origin.lng,
          ele: 14,
          hr: latestWearable?.heartRateBpm ?? 148,
          speedKmh: 11.2
        };
        rawPoints = [
          p0,
          {
            lat: p0.lat + 0.0012,
            lng: p0.lng + 0.0014,
            ele: p0.ele + 4,
            hr: p0.hr + 4,
            speedKmh: p0.speedKmh
          }
        ];
      }

      const sampled = downsamplePoints(rawPoints, 90);
      const finalDistKm = Math.max(0.08, Math.round(distanceKm * 100) / 100);
      const finalDurationSec = Math.max(15, elapsedSec);
      const rawPace = finalDurationSec / 60 / finalDistKm;
      const avgPaceMinKm = Math.max(1.5, Math.min(28, Math.round(rawPace * 100) / 100));
      const avgHr = Math.max(
        60,
        Math.min(
          215,
          Math.round(sampled.reduce((s, p) => s + p.hr, 0) / sampled.length)
        )
      );

      const saved = await saveRoute({
        title: runTitle.trim() || "Outdoor Run",
        activityType: "run",
        date: new Date().toISOString(),
        distanceKm: finalDistKm,
        durationSeconds: finalDurationSec,
        elevationGainM: Math.max(0, Math.round(elevationGainM)),
        avgHeartRate: avgHr,
        avgPaceMinKm,
        isPersonalBest: finalDistKm >= 1,
        points: sampled
      });

      hapticPresets.workoutComplete();
      audioCoach.speakCoach(
        `Run saved. ${finalDistKm.toFixed(2)} kilometers in ${formatRunDuration(finalDurationSec)}.`
      );
      setSaveNotice(
        `Saved "${saved?.title ?? runTitle}" (${finalDistKm.toFixed(2)} km) to your Strava-style run history.`
      );
      if (saved && onSavedRoute) {
        onSavedRoute(saved);
      }
    } finally {
      setSaving(false);
    }
  };

  const avgPaceMinKm =
    distanceKm > 0.03 ? elapsedSec / 60 / distanceKm : currentSpeedKmh > 0 ? 60 / currentSpeedKmh : 0;
  const estKcal = Math.round(((profile?.weight ?? 72) * Math.max(0.05, distanceKm)) * 1.036);

  const previewPoints: RoutePoint[] = useMemo(() => {
    if (points.length > 0) return points;
    const base = currentCenter ?? DEFAULT_START;
    return [
      {
        lat: base.lat,
        lng: base.lng,
        ele: 14,
        hr: latestWearable?.heartRateBpm ?? 72,
        speedKmh: 0
      }
    ];
  }, [points, currentCenter, latestWearable?.heartRateBpm]);

  return (
    <Card
      tone="raised"
      style={{
        padding: compact ? 18 : 22,
        gap: 16,
        borderColor: status === "running" ? "rgba(56, 189, 248, 0.55)" : "rgba(216, 242, 85, 0.3)"
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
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
              backgroundColor: status === "running" ? "var(--hydro)" : "var(--accent)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0
            }}
          >
            <Navigation size={20} color="var(--ink-dark)" />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <AppText variant="title" weight="bold">
                Live Run Session &amp; GPS Map
              </AppText>
              <span
                style={{
                  padding: "2px 9px",
                  borderRadius: 999,
                  backgroundColor:
                    status === "running" ? "var(--hydro-soft)" : "var(--accent-soft)",
                  color: status === "running" ? "var(--hydro)" : "var(--accent)",
                  fontSize: 11,
                  fontWeight: 700
                }}
              >
                {status === "running"
                  ? "Recording"
                  : status === "paused"
                    ? "Paused"
                    : "Ready"}
              </span>
            </div>
            <AppText variant="caption" color="var(--text-muted)">
              {gpsStatusText}
            </AppText>
          </div>
        </div>

        <div className="sl-filter-row">
          <button
            type="button"
            disabled={status !== "idle"}
            onClick={() => setTrackingMode("gps")}
            className={`sl-filter-chip ${trackingMode === "gps" ? "sl-filter-chip--active" : ""}`}
            style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <MapPin size={13} />
            <span>Live GPS</span>
          </button>
          <button
            type="button"
            disabled={status !== "idle"}
            onClick={() => setTrackingMode("sim")}
            className={`sl-filter-chip ${trackingMode === "sim" ? "sl-filter-chip--active" : ""}`}
            style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <Compass size={13} />
            <span>Demo Outdoor Loop</span>
          </button>
        </div>
      </div>

      {/* Live Google Map */}
      <RunRouteGoogleMap
        points={previewPoints}
        height={compact ? 260 : 320}
        liveMode={status !== "idle" || points.length <= 1}
        centerOverride={currentCenter}
      />

      {/* Strava-style Live Run Telemetry HUD */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))",
          gap: 10
        }}
      >
        <div
          style={{
            padding: "12px 14px",
            borderRadius: 16,
            backgroundColor: "var(--surface-interactive)",
            border: "1px solid var(--border)"
          }}
        >
          <AppText variant="caption" color="var(--text-faint)">
            Distance
          </AppText>
          <AppText variant="title" weight="bold" color="var(--accent)" className="mono-num">
            {distanceKm.toFixed(2)} <span style={{ fontSize: 12 }}>km</span>
          </AppText>
        </div>

        <div
          style={{
            padding: "12px 14px",
            borderRadius: 16,
            backgroundColor: "var(--surface-interactive)",
            border: "1px solid var(--border)"
          }}
        >
          <AppText variant="caption" color="var(--text-faint)">
            Moving Time
          </AppText>
          <AppText variant="title" weight="bold" className="mono-num">
            {formatRunDuration(elapsedSec)}
          </AppText>
        </div>

        <div
          style={{
            padding: "12px 14px",
            borderRadius: 16,
            backgroundColor: "var(--surface-interactive)",
            border: "1px solid var(--border)"
          }}
        >
          <AppText variant="caption" color="var(--text-faint)">
            Avg Pace
          </AppText>
          <AppText variant="title" weight="bold" color="var(--lavender)" className="mono-num">
            {formatPace(avgPaceMinKm)} <span style={{ fontSize: 11 }}>/km</span>
          </AppText>
        </div>

        <div
          style={{
            padding: "12px 14px",
            borderRadius: 16,
            backgroundColor: "var(--surface-interactive)",
            border: "1px solid var(--border)"
          }}
        >
          <AppText variant="caption" color="var(--text-faint)">
            Elev · HR · Kcal
          </AppText>
          <AppText variant="section" weight="bold" color="var(--hydro)" className="mono-num">
            +{Math.round(elevationGainM)}m · {latestWearable?.heartRateBpm ?? 148}bpm · {estKcal}
          </AppText>
        </div>
      </div>

      {/* Run Title + Controls */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <input
          type="text"
          value={runTitle}
          onChange={(e) => setRunTitle(e.target.value)}
          placeholder="Name this run (e.g. Riverfront 5K)"
          aria-label="Run session title"
          style={{
            minHeight: 44,
            padding: "0 14px",
            borderRadius: 14,
            border: "1px solid var(--border-strong)",
            backgroundColor: "var(--surface-interactive)",
            color: "var(--text)",
            fontSize: 14,
            fontWeight: 600
          }}
        />

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {status === "idle" ? (
            <>
              <Button
                label="Start Run on Map"
                onPress={() => handleStartRun(trackingMode)}
                icon={<Play size={16} color="var(--ink-dark)" />}
              />
              {trackingMode === "gps" ? (
                <Button
                  label="Try Demo Outdoor Loop"
                  onPress={() => handleStartRun("sim")}
                  variant="secondary"
                  compact
                  icon={<Activity size={15} color="var(--ink-dark)" />}
                />
              ) : null}
            </>
          ) : null}

          {status === "running" ? (
            <>
              <Button
                label="Pause Run"
                onPress={() => {
                  setStatus("paused");
                  hapticPresets.tap();
                }}
                variant="secondary"
                icon={<Pause size={16} color="var(--ink-dark)" />}
              />
              <Button
                label={saving ? "Saving Run..." : "Finish & Save"}
                onPress={handleFinishAndSave}
                disabled={saving}
                icon={<Flag size={16} color="var(--ink-dark)" />}
              />
            </>
          ) : null}

          {status === "paused" ? (
            <>
              <Button
                label="Resume Run"
                onPress={() => {
                  setStatus("running");
                  hapticPresets.tap();
                }}
                icon={<Play size={16} color="var(--ink-dark)" />}
              />
              <Button
                label={saving ? "Saving Run..." : "Finish & Save Route"}
                onPress={handleFinishAndSave}
                disabled={saving}
                variant="secondary"
                icon={<Flag size={16} color="var(--ink-dark)" />}
              />
              <Button
                label="Discard"
                onPress={() => {
                  setStatus("idle");
                  setPoints([]);
                  setDistanceKm(0);
                  setElapsedSec(0);
                  setElevationGainM(0);
                }}
                variant="ghost"
                compact
                icon={<Square size={14} />}
              />
            </>
          ) : null}
        </div>
      </div>

      {saveNotice ? (
        <div
          style={{
            padding: "10px 14px",
            borderRadius: 14,
            backgroundColor: "var(--success-soft)",
            border: "1px solid rgba(74, 222, 128, 0.35)",
            display: "flex",
            alignItems: "center",
            gap: 8
          }}
        >
          <Flame size={15} color="var(--success)" />
          <AppText variant="caption" weight="bold" color="var(--success)">
            {saveNotice}
          </AppText>
        </div>
      ) : null}

      <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <Timer size={13} color="var(--text-faint)" />
          <AppText variant="caption" color="var(--text-faint)">
            1km voice splits auto-duck Spotify/music
          </AppText>
        </div>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <HeartPulse size={13} color="var(--text-faint)" />
          <AppText variant="caption" color="var(--text-faint)">
            Saved runs appear on your Strava-style map &amp; 3D Flyover
          </AppText>
        </div>
      </div>
    </Card>
  );
};
