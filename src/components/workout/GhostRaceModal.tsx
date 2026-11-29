import { Flag, Navigation, Play, Square, Trophy, Volume2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useApp } from "@/hooks/useApp";
import { RouteActivity, RoutePoint } from "@/types";
import { audioCoach } from "@/utils/audioCoach";
import { hapticPresets } from "@/utils/haptics";
import { downsamplePoints, haversineKm } from "@/utils/wearableAdapt";

interface GhostRaceModalProps {
  visible: boolean;
  ghostRoute: RouteActivity;
  onClose: () => void;
  onSavedRoute: (route: RouteActivity) => void;
}

export const GhostRaceModal = ({
  visible,
  ghostRoute,
  onClose,
  onSavedRoute
}: GhostRaceModalProps) => {
  const { saveRoute, latestWearable } = useApp();

  const [mode, setMode] = useState<"gps" | "indoor">("indoor");
  const [racing, setRacing] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [myDistanceKm, setMyDistanceKm] = useState(0);
  const [indoorSpeedKmh, setIndoorSpeedKmh] = useState(() =>
    ghostRoute.activityType === "ride" ? 29.0 : 12.6
  );
  const [gpsStatus, setGpsStatus] = useState<string>("Ready");
  const [recordedPoints, setRecordedPoints] = useState<RoutePoint[]>([]);
  const [saving, setSaving] = useState(false);

  const watchIdRef = useRef<number | null>(null);
  const lastGeoRef = useRef<{ lat: number; lng: number } | null>(null);
  const lastAudioMilestoneRef = useRef<number>(0);

  const stopTracking = () => {
    if (watchIdRef.current !== null && "geolocation" in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setRacing(false);
  };

  useEffect(() => {
    if (!visible) {
      stopTracking();
      return;
    }
    setElapsedSec(0);
    setMyDistanceKm(0);
    setRecordedPoints([]);
    lastGeoRef.current = null;
    lastAudioMilestoneRef.current = 0;
  }, [visible, ghostRoute.id]);

  // Ghost target progression at current elapsed time
  const ghostSpeedKmPerSec = useMemo(
    () => ghostRoute.distanceKm / Math.max(60, ghostRoute.durationSeconds),
    [ghostRoute]
  );
  const ghostDistanceKm = Math.min(ghostRoute.distanceKm, elapsedSec * ghostSpeedKmPerSec);
  const deltaMeters = Math.round((myDistanceKm - ghostDistanceKm) * 1000);
  const myPaceMinKm =
    myDistanceKm > 0.03 ? elapsedSec / 60 / myDistanceKm : ghostRoute.avgPaceMinKm;

  // Timer + indoor pacer tick
  useEffect(() => {
    if (!racing) return;

    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);

      if (mode === "indoor") {
        setMyDistanceKm((prevDist) => {
          const nextDist = prevDist + indoorSpeedKmh / 3600;
          const progressRatio = Math.min(0.999, nextDist / Math.max(0.2, ghostRoute.distanceKm));
          const ghostIdx = Math.min(
            ghostRoute.points.length - 1,
            Math.floor(progressRatio * (ghostRoute.points.length - 1))
          );
          const refPt = ghostRoute.points[ghostIdx] ?? ghostRoute.points[0];
          if (refPt) {
            setRecordedPoints((pts) => [
              ...pts.slice(-115),
              {
                lat: refPt.lat + 0.00018,
                lng: refPt.lng + 0.00018,
                ele: refPt.ele,
                hr: Math.min(
                  198,
                  Math.round(
                    (latestWearable?.heartRateBpm ?? refPt.hr) + (indoorSpeedKmh - 12) * 1.4
                  )
                ),
                speedKmh: Math.round(indoorSpeedKmh * 10) / 10
              }
            ]);
          }
          return nextDist;
        });
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [racing, mode, indoorSpeedKmh, ghostRoute, latestWearable?.heartRateBpm]);

  // Real GPS watch
  useEffect(() => {
    if (!racing || mode !== "gps") return;
    if (!("geolocation" in navigator)) {
      setGpsStatus("Geolocation unavailable. Switch to Indoor Pacer.");
      return;
    }

    setGpsStatus("Acquiring GPS signal...");
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, altitude, speed } = pos.coords;
        setGpsStatus("GPS Locked");
        const speedKmh =
          typeof speed === "number" && speed >= 0 ? Math.round(speed * 3.6 * 10) / 10 : 10.8;
        const ele = typeof altitude === "number" ? Math.round(altitude * 10) / 10 : 24;

        if (lastGeoRef.current) {
          const seg = haversineKm(
            lastGeoRef.current.lat,
            lastGeoRef.current.lng,
            latitude,
            longitude
          );
          if (seg > 0.002 && seg < 0.25) {
            setMyDistanceKm((d) => d + seg);
          }
        }
        lastGeoRef.current = { lat: latitude, lng: longitude };

        setRecordedPoints((pts) => [
          ...pts.slice(-115),
          {
            lat: latitude,
            lng: longitude,
            ele,
            hr: latestWearable?.heartRateBpm ?? 154,
            speedKmh
          }
        ]);
      },
      () => {
        setGpsStatus("GPS blocked — switched recommended to Indoor Pacer");
      },
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 10000 }
    );

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [racing, mode, latestWearable?.heartRateBpm]);

  // Headphone voice coach Ghost Racing updates every 20 seconds
  useEffect(() => {
    if (!racing || elapsedSec < 5) return;
    if (elapsedSec - lastAudioMilestoneRef.current >= 20) {
      lastAudioMilestoneRef.current = elapsedSec;
      const absDelta = Math.abs(deltaMeters);
      if (deltaMeters >= 5) {
        hapticPresets.ghostLead();
        audioCoach.speakCoach(
          `Ghost update. You are ${absDelta} meters ahead of your personal best. Hold this pace.`
        );
      } else if (deltaMeters <= -5) {
        audioCoach.speakCoach(
          `Ghost update. ${absDelta} meters behind your personal best. Lift your cadence.`
        );
      } else {
        audioCoach.speakCoach("Dead even with your personal best. Stay smooth.");
      }
    }
  }, [racing, elapsedSec, deltaMeters]);

  const handleFinishAndSave = async () => {
    stopTracking();
    setSaving(true);
    try {
      const pts =
        recordedPoints.length >= 2
          ? downsamplePoints(recordedPoints, 80)
          : ghostRoute.points.map((pt) => ({
              ...pt,
              speedKmh: Math.round(indoorSpeedKmh * 10) / 10
            }));

      const finalDist = Math.max(0.25, Math.round(myDistanceKm * 100) / 100);
      const finalDuration = Math.max(30, elapsedSec);
      const beatGhost = deltaMeters >= 0 && myDistanceKm >= ghostRoute.distanceKm * 0.25;

      const saved = await saveRoute({
        title: `Ghost Race · ${ghostRoute.title}`,
        activityType: ghostRoute.activityType,
        date: new Date().toISOString(),
        distanceKm: finalDist,
        durationSeconds: finalDuration,
        elevationGainM: ghostRoute.elevationGainM,
        avgHeartRate: Math.round(pts.reduce((s, p) => s + p.hr, 0) / pts.length),
        avgPaceMinKm: Math.round((finalDuration / 60 / finalDist) * 100) / 100,
        isPersonalBest: beatGhost,
        points: pts
      });

      audioCoach.speakCoach(
        beatGhost
          ? "Race complete. New personal best locked in!"
          : "Race saved to your 3D topographic library."
      );
      if (saved) onSavedRoute(saved);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  if (!visible) return null;

  const isAhead = deltaMeters >= 0;
  const mins = Math.floor(elapsedSec / 60);
  const secs = elapsedSec % 60;

  return (
    <div className="sl-modal-overlay" role="dialog" aria-modal="true" aria-label="Live Ghost Racing">
      <div className="sl-modal-inner" style={{ maxWidth: 600 }}>
        <Card tone="raised" style={{ padding: 22, gap: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  backgroundColor: "var(--accent)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center"
                }}
              >
                <Flag size={18} color="var(--ink-dark)" />
              </div>
              <div>
                <AppText variant="section" weight="bold">
                  Live Ghost Racing
                </AppText>
                <AppText variant="caption" color="var(--text-muted)">
                  VS PB: {ghostRoute.title} ({ghostRoute.distanceKm} km · {ghostRoute.avgPaceMinKm} min/km)
                </AppText>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                stopTracking();
                onClose();
              }}
              aria-label="Close Ghost Race"
              style={{
                width: 36,
                height: 36,
                borderRadius: 999,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "rgba(255,255,255,0.07)"
              }}
            >
              <X size={18} color="var(--text-muted)" />
            </button>
          </div>

          <div className="sl-filter-row">
            <button
              type="button"
              disabled={racing}
              onClick={() => setMode("indoor")}
              className={`sl-filter-chip ${mode === "indoor" ? "sl-filter-chip--active" : ""}`}
            >
              Indoor Pacer / Treadmill
            </button>
            <button
              type="button"
              disabled={racing}
              onClick={() => setMode("gps")}
              className={`sl-filter-chip ${mode === "gps" ? "sl-filter-chip--active" : ""}`}
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <Navigation size={13} />
              <span>Outdoor Live GPS</span>
            </button>
          </div>

          {/* Live Ghost Lead/Lag Hero Box */}
          <div
            style={{
              padding: 18,
              borderRadius: 20,
              backgroundColor: "var(--surface-interactive)",
              border: `1.5px solid ${isAhead ? "var(--accent)" : "var(--warning)"}`,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 16,
              flexWrap: "wrap"
            }}
          >
            <div>
              <AppText variant="caption" color="var(--text-faint)">
                VS YOUR GHOST PB
              </AppText>
              <div
                className="poster-num"
                style={{
                  fontSize: 52,
                  lineHeight: "48px",
                  color: isAhead ? "var(--accent)" : "var(--warning)"
                }}
              >
                {deltaMeters >= 0 ? `+${deltaMeters}m` : `${deltaMeters}m`}
              </div>
              <AppText variant="caption" color={isAhead ? "var(--accent)" : "var(--warning)"}>
                {isAhead ? "Ahead of Ghost Pacer" : "Behind Ghost Pacer"}
              </AppText>
            </div>

            <div style={{ textAlign: "right", display: "flex", flexDirection: "column", gap: 4 }}>
              <AppText variant="title" weight="bold" className="mono-num">
                {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
              </AppText>
              <AppText variant="caption" color="var(--lavender)" className="mono-num">
                You {myDistanceKm.toFixed(2)} km · Ghost {ghostDistanceKm.toFixed(2)} km
              </AppText>
              <AppText variant="caption" color="var(--text-muted)" className="mono-num">
                Pace {myPaceMinKm.toFixed(2)} min/km
              </AppText>
            </div>
          </div>

          {mode === "indoor" ? (
            <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <AppText variant="label" weight="bold">
                  Live Treadmill / Trainer Speed
                </AppText>
                <AppText variant="label" weight="bold" color="var(--accent)" className="mono-num">
                  {indoorSpeedKmh.toFixed(1)} km/h
                </AppText>
              </div>
              <input
                type="range"
                min={5}
                max={42}
                step={0.5}
                value={indoorSpeedKmh}
                onChange={(e) => setIndoorSpeedKmh(Number(e.target.value))}
                style={{ accentColor: "var(--accent)" }}
              />
            </label>
          ) : (
            <AppText variant="caption" color="var(--hydro)">
              GPS Status: {gpsStatus}
            </AppText>
          )}

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {!racing ? (
              <Button
                label={elapsedSec > 0 ? "Resume Race" : "Start Ghost Race"}
                onPress={() => {
                  hapticPresets.tap();
                  setRacing(true);
                  audioCoach.speakCoach("Ghost race started. Lock into your rhythm.");
                }}
                icon={<Play size={16} color="var(--ink-dark)" />}
              />
            ) : (
              <Button
                label="Pause Race"
                onPress={() => setRacing(false)}
                variant="secondary"
                icon={<Square size={15} color="var(--ink-dark)" />}
              />
            )}

            <Button
              label="Audio Split Cue"
              onPress={() => {
                const abs = Math.abs(deltaMeters);
                audioCoach.speakCoach(
                  deltaMeters >= 0
                    ? `You lead your ghost by ${abs} meters.`
                    : `Ghost leads by ${abs} meters. Push harder!`
                );
              }}
              variant="ghost"
              compact
              icon={<Volume2 size={15} color="var(--lavender)" />}
            />
          </div>

          {elapsedSec > 0 ? (
            <Button
              label={saving ? "Saving Race..." : "Finish & Save to 3D Flyover"}
              onPress={handleFinishAndSave}
              disabled={saving}
              variant="secondary"
              icon={<Trophy size={16} color="var(--ink-dark)" />}
            />
          ) : null}
        </Card>
      </div>
    </div>
  );
};
