import {
  Activity,
  Award,
  Flame,
  HeartPulse,
  MapPin,
  Mountain,
  Trash2,
  Trophy
} from "lucide-react";
import { useMemo } from "react";

import { RunRouteGoogleMap } from "@/components/maps/RunRouteGoogleMap";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useApp } from "@/hooks/useApp";
import { RouteActivity } from "@/types";
import { formatLongDate } from "@/utils/date";

interface StravaRunFeedCardProps {
  routes: RouteActivity[];
  activeRoute: RouteActivity;
  onSelectRoute: (routeId: string) => void;
  onDeleteRoute?: (routeId: string) => Promise<void>;
  onLaunchGhostRace?: () => void;
}

const formatElapsed = (totalSec: number) => {
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, "0")}m`;
  }
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
};

const formatPaceMinKm = (pace: number) => {
  if (!Number.isFinite(pace) || pace <= 0) return "--:--";
  const mins = Math.floor(pace);
  const secs = Math.round((pace - mins) * 60);
  if (secs === 60) return `${mins + 1}:00`;
  return `${mins}:${String(secs).padStart(2, "0")}`;
};

export const StravaRunFeedCard = ({
  routes,
  activeRoute,
  onSelectRoute,
  onDeleteRoute,
  onLaunchGhostRace
}: StravaRunFeedCardProps) => {
  const { profile } = useApp();
  const isSavedRoute = routes.some((r) => r.id === activeRoute.id);

  // Derive realistic per-km split bars from route points or overall pace
  const splits = useMemo(() => {
    const kmCount = Math.max(1, Math.min(8, Math.ceil(activeRoute.distanceKm)));
    const pts = activeRoute.points;
    const chunkSize = Math.max(1, Math.floor(pts.length / kmCount));

    const items = Array.from({ length: kmCount }, (_, idx) => {
      const slice = pts.slice(idx * chunkSize, (idx + 1) * chunkSize);
      const avgSpeed = slice.length
        ? slice.reduce((sum, p) => sum + (p.speedKmh || 10), 0) / slice.length
        : 60 / Math.max(1.5, activeRoute.avgPaceMinKm);
      const pace = Math.max(1.5, Math.min(20, 60 / Math.max(3, avgSpeed)));
      const isPartial = idx === kmCount - 1 && activeRoute.distanceKm % 1 > 0.05;
      const distLabel = isPartial
        ? `${(activeRoute.distanceKm % 1).toFixed(2)} km`
        : `KM ${idx + 1}`;
      return { label: distLabel, pace };
    });

    const fastest = Math.min(...items.map((i) => i.pace));
    const slowest = Math.max(...items.map((i) => i.pace), fastest + 0.5);

    return items.map((item) => ({
      ...item,
      isBest: item.pace === fastest,
      widthPct: Math.max(
        35,
        Math.min(100, Math.round((1 - (item.pace - fastest) / (slowest - fastest + 1.2)) * 100))
      )
    }));
  }, [activeRoute]);

  const startPt = activeRoute.points[0];
  const endPt = activeRoute.points[activeRoute.points.length - 1];
  const avgSpeedKmh =
    activeRoute.durationSeconds > 0
      ? (activeRoute.distanceKm / (activeRoute.durationSeconds / 3600)).toFixed(1)
      : "0.0";
  const estCalories = Math.round(
    (profile?.weight ?? 72) * activeRoute.distanceKm * (activeRoute.activityType === "ride" ? 0.55 : 1.04)
  );

  return (
    <Card style={{ padding: 20, gap: 16, borderColor: "rgba(216, 242, 85, 0.25)" }}>
      {/* Strava-style Activity Header */}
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
              width: 44,
              height: 44,
              borderRadius: 999,
              backgroundColor: "var(--accent)",
              color: "var(--ink-dark)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 800,
              fontSize: 15,
              flexShrink: 0
            }}
          >
            {(profile?.name || "SL")
              .split(" ")
              .map((p) => p[0])
              .join("")
              .slice(0, 2)
              .toUpperCase()}
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <AppText variant="title" weight="bold">
                {activeRoute.title}
              </AppText>
              <span
                style={{
                  padding: "2px 9px",
                  borderRadius: 999,
                  backgroundColor: "var(--accent-soft)",
                  color: "var(--accent)",
                  fontSize: 11,
                  fontWeight: 700,
                  textTransform: "uppercase"
                }}
              >
                {activeRoute.activityType === "ride" ? "Ride" : "Run"}
              </span>
              {activeRoute.isPersonalBest ? (
                <span
                  style={{
                    padding: "2px 9px",
                    borderRadius: 999,
                    backgroundColor: "var(--lavender-soft)",
                    color: "var(--lavender)",
                    fontSize: 11,
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4
                  }}
                >
                  <Trophy size={11} /> PB
                </span>
              ) : null}
              {!isSavedRoute ? (
                <span
                  style={{
                    padding: "2px 9px",
                    borderRadius: 999,
                    backgroundColor: "rgba(255,255,255,0.08)",
                    color: "var(--text-faint)",
                    fontSize: 11,
                    fontWeight: 600
                  }}
                >
                  Sample Route
                </span>
              ) : null}
            </div>
            <AppText variant="caption" color="var(--text-muted)">
              {profile?.name || "Athlete"} · {formatLongDate(activeRoute.date)}
            </AppText>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          {onLaunchGhostRace ? (
            <Button label="Ghost Race" onPress={onLaunchGhostRace} compact />
          ) : null}
          {isSavedRoute && onDeleteRoute ? (
            <button
              type="button"
              onClick={() => void onDeleteRoute(activeRoute.id)}
              aria-label={`Delete ${activeRoute.title}`}
              style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                border: "1px solid var(--border)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--text-faint)"
              }}
            >
              <Trash2 size={15} />
            </button>
          ) : null}
        </div>
      </div>

      {/* Saved Runs Selector Pills */}
      {routes.length > 0 ? (
        <div className="sl-filter-row">
          {routes.map((route) => (
            <button
              key={route.id}
              type="button"
              onClick={() => onSelectRoute(route.id)}
              className={`sl-filter-chip ${activeRoute.id === route.id ? "sl-filter-chip--active" : ""}`}
            >
              {route.title} · {route.distanceKm.toFixed(2)} km
            </button>
          ))}
        </div>
      ) : null}

      {/* Strava-style Primary KPI Strip */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(115px, 1fr))",
          gap: 10
        }}
      >
        <div
          style={{
            padding: "12px 14px",
            borderRadius: 14,
            backgroundColor: "var(--surface-interactive)",
            border: "1px solid var(--border)"
          }}
        >
          <AppText variant="caption" color="var(--text-faint)">
            Distance
          </AppText>
          <AppText variant="title" weight="bold" color="var(--accent)" className="mono-num">
            {activeRoute.distanceKm.toFixed(2)} km
          </AppText>
        </div>

        <div
          style={{
            padding: "12px 14px",
            borderRadius: 14,
            backgroundColor: "var(--surface-interactive)",
            border: "1px solid var(--border)"
          }}
        >
          <AppText variant="caption" color="var(--text-faint)">
            Avg Pace
          </AppText>
          <AppText variant="title" weight="bold" color="var(--lavender)" className="mono-num">
            {formatPaceMinKm(activeRoute.avgPaceMinKm)} /km
          </AppText>
        </div>

        <div
          style={{
            padding: "12px 14px",
            borderRadius: 14,
            backgroundColor: "var(--surface-interactive)",
            border: "1px solid var(--border)"
          }}
        >
          <AppText variant="caption" color="var(--text-faint)">
            Moving Time
          </AppText>
          <AppText variant="title" weight="bold" className="mono-num">
            {formatElapsed(activeRoute.durationSeconds)}
          </AppText>
        </div>

        <div
          style={{
            padding: "12px 14px",
            borderRadius: 14,
            backgroundColor: "var(--surface-interactive)",
            border: "1px solid var(--border)"
          }}
        >
          <AppText variant="caption" color="var(--text-faint)">
            Elev Gain
          </AppText>
          <AppText variant="title" weight="bold" color="var(--hydro)" className="mono-num">
            +{activeRoute.elevationGainM} m
          </AppText>
        </div>
      </div>

      {/* From -> To Google Map */}
      <RunRouteGoogleMap points={activeRoute.points} height={320} />

      {/* Start (A) -> Finish (B) GPS Metadata + Heart Rate / Speed */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          padding: "10px 14px",
          borderRadius: 14,
          backgroundColor: "var(--surface-interactive)",
          border: "1px solid var(--border)"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <MapPin size={14} color="var(--accent)" />
            <AppText variant="caption" color="var(--text-muted)" className="mono-num">
              From A: {startPt ? `${startPt.lat.toFixed(4)}, ${startPt.lng.toFixed(4)}` : "--"}
            </AppText>
          </div>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <MapPin size={14} color="var(--lavender)" />
            <AppText variant="caption" color="var(--text-muted)" className="mono-num">
              To B: {endPt ? `${endPt.lat.toFixed(4)}, ${endPt.lng.toFixed(4)}` : "--"}
            </AppText>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <HeartPulse size={14} color="var(--danger)" />
            <AppText variant="caption" weight="bold" className="mono-num">
              {activeRoute.avgHeartRate} bpm
            </AppText>
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <Activity size={14} color="var(--hydro)" />
            <AppText variant="caption" weight="bold" className="mono-num">
              {avgSpeedKmh} km/h
            </AppText>
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <Flame size={14} color="var(--accent)" />
            <AppText variant="caption" weight="bold" className="mono-num">
              {estCalories} kcal
            </AppText>
          </span>
        </div>
      </div>

      {/* Strava-style Kilometer Splits */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <Mountain size={14} color="var(--accent)" />
            <AppText variant="label" weight="bold">
              Kilometer Splits
            </AppText>
          </div>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <Award size={13} color="var(--accent)" />
            <AppText variant="caption" color="var(--text-faint)">
              Fastest split highlighted
            </AppText>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {splits.map((s) => (
            <div
              key={s.label}
              style={{
                display: "grid",
                gridTemplateColumns: "64px 1fr 68px",
                alignItems: "center",
                gap: 10
              }}
            >
              <AppText variant="caption" color="var(--text-muted)" className="mono-num">
                {s.label}
              </AppText>
              <div
                style={{
                  height: 10,
                  borderRadius: 999,
                  backgroundColor: "rgba(255,255,255,0.06)",
                  overflow: "hidden"
                }}
              >
                <div
                  style={{
                    width: `${s.widthPct}%`,
                    height: "100%",
                    borderRadius: 999,
                    backgroundColor: s.isBest ? "var(--accent)" : "var(--lavender)"
                  }}
                />
              </div>
              <AppText
                variant="caption"
                weight="bold"
                color={s.isBest ? "var(--accent)" : "var(--text)"}
                className="mono-num"
                style={{ textAlign: "right" }}
              >
                {formatPaceMinKm(s.pace)}/km
              </AppText>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
};
