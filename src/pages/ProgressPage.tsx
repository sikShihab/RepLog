import {
  Activity,
  ChevronDown,
  ChevronUp,
  Download,
  Flag,
  Flame,
  Mountain,
  Navigation,
  Trash2,
  Trophy,
  Upload
} from "lucide-react";
import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";

import { ProgressChart } from "@/components/charts/ProgressChart";
import { ThirtyDaySummaryChart } from "@/components/charts/ThirtyDaySummaryChart";
import { LiveRunTrackerCard } from "@/components/maps/LiveRunTrackerCard";
import { StravaRunFeedCard } from "@/components/maps/StravaRunFeedCard";
import { MuscleMap3D } from "@/components/three/MuscleMap3D";
import { RouteFlyover3D } from "@/components/three/RouteFlyover3D";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Screen } from "@/components/ui/Screen";
import { StatChip } from "@/components/ui/StatChip";
import { GhostRaceModal } from "@/components/workout/GhostRaceModal";
import { useApp } from "@/hooks/useApp";
import { RouteActivity } from "@/types";
import { formatLongDate, formatShortDate } from "@/utils/date";
import {
  buildPersonalRecords,
  buildProgressStats,
  buildVolumeProgression,
  buildWeightProgression,
  calculateStreak,
  getTrackedExerciseNames
} from "@/utils/progress";
import { buildCoastalHillRoute, parseGpxXml } from "@/utils/wearableAdapt";

interface ProgressPageProps {
  onGoToWorkout: () => void;
}

export const ProgressPage = ({ onGoToWorkout }: ProgressPageProps) => {
  const { user, workoutHistory, activeWorkout, routes, deleteWorkout, saveRoute, deleteRoute } =
    useApp();
  const [chartMetric, setChartMetric] = useState<"weight" | "volume">("weight");
  const [selectedExercise, setSelectedExercise] = useState<string>("");
  const [expandedWorkoutId, setExpandedWorkoutId] = useState<string | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [showLiveRunner, setShowLiveRunner] = useState(false);
  const [ghostModalOpen, setGhostModalOpen] = useState(false);
  const [gpxError, setGpxError] = useState<string | null>(null);
  const gpxInputRef = useRef<HTMLInputElement | null>(null);

  const starterRoute = useMemo(
    () => buildCoastalHillRoute(user?.id ?? "guest", "Ridge Tempo 5K", "run"),
    [user?.id]
  );

  const activeRoute: RouteActivity = useMemo(() => {
    if (selectedRouteId) {
      const match = routes.find((r) => r.id === selectedRouteId);
      if (match) return match;
    }
    return routes[0] ?? starterRoute;
  }, [routes, selectedRouteId, starterRoute]);

  const exerciseNames = useMemo(
    () => getTrackedExerciseNames(workoutHistory),
    [workoutHistory]
  );

  useEffect(() => {
    if (!exerciseNames.length) {
      setSelectedExercise("");
      return;
    }
    if (!selectedExercise || !exerciseNames.includes(selectedExercise)) {
      setSelectedExercise(exerciseNames[0]);
    }
  }, [exerciseNames, selectedExercise]);

  const stats = buildProgressStats(workoutHistory);
  const streak = calculateStreak(workoutHistory);
  const records = buildPersonalRecords(workoutHistory);

  const chartData =
    chartMetric === "weight"
      ? buildWeightProgression(workoutHistory, selectedExercise || undefined)
      : buildVolumeProgression(workoutHistory);

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(workoutHistory, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `setlog-history-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportGpx = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setGpxError(null);
    try {
      const xml = await file.text();
      const parsed = parseGpxXml(xml, file.name.replace(/\.gpx$/i, ""));
      const saved = await saveRoute(parsed);
      if (saved) setSelectedRouteId(saved.id);
    } catch (err) {
      setGpxError(err instanceof Error ? err.message : "Could not parse GPX file.");
    }
  };

  return (
    <Screen className="anim-entry">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          gap: 16,
          flexWrap: "wrap"
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <AppText as="h1" variant="display" weight="bold">
            Progress &amp; 3D Analytics
          </AppText>
          <AppText color="var(--text-muted)">
            Interactive 3D muscle readiness, 3D GPS route flyovers, ghost racing, and strength PRs.
          </AppText>
        </div>
        {workoutHistory.length > 0 ? (
          <Button
            label="Export JSON"
            onPress={handleExportJson}
            variant="ghost"
            compact
            icon={<Download size={15} />}
          />
        ) : null}
      </div>

      {/* Last 30 Days Bar Chart Summary */}
      <ThirtyDaySummaryChart workoutHistory={workoutHistory} />

      {/* Interactive 3D Muscle Map */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <AppText variant="title" weight="bold">
            Interactive 3D Muscle Map
          </AppText>
          <AppText variant="caption" color="var(--text-muted)">
            Drag to rotate · Tap any muscle to inspect freshness &amp; recent sets
          </AppText>
        </div>
        <MuscleMap3D workoutHistory={workoutHistory} activeWorkout={activeWorkout} height={450} />
      </div>

      {/* Strava-style Run Activity Feed & From -> To Route Map */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10
          }}
        >
          <div>
            <AppText variant="title" weight="bold">
              Outdoor Runs &amp; Route Map (Strava View)
            </AppText>
            <AppText variant="caption" color="var(--text-muted)">
              Interactive Google Maps route from Start (A) to Finish (B) with kilometer splits.
            </AppText>
          </div>
          <Button
            label={showLiveRunner ? "Hide Live Run Map" : "Start New Run"}
            onPress={() => setShowLiveRunner((v) => !v)}
            variant={showLiveRunner ? "ghost" : "primary"}
            compact
            icon={<Navigation size={14} color={showLiveRunner ? "var(--text)" : "var(--ink-dark)"} />}
          />
        </div>

        {showLiveRunner ? (
          <LiveRunTrackerCard
            compact
            onSavedRoute={(saved) => {
              setSelectedRouteId(saved.id);
              setShowLiveRunner(false);
            }}
          />
        ) : null}

        <StravaRunFeedCard
          routes={routes}
          activeRoute={activeRoute}
          onSelectRoute={(id) => setSelectedRouteId(id)}
          onDeleteRoute={async (id) => {
            await deleteRoute(id);
            if (selectedRouteId === id) setSelectedRouteId(null);
          }}
          onLaunchGhostRace={() => setGhostModalOpen(true)}
        />
      </div>

      {/* 3D Topographic Route Flyovers & Live Ghost Racing */}
      <Card style={{ padding: 20, gap: 14, borderColor: "rgba(56, 189, 248, 0.25)" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                backgroundColor: "var(--hydro-soft)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <Mountain size={18} color="var(--hydro)" />
            </div>
            <div>
              <AppText variant="title" weight="bold">
                3D Topographic Route Flyover
              </AppText>
              <AppText variant="caption" color="var(--text-muted)" className="mono-num">
                {activeRoute.title} · {activeRoute.distanceKm} km · +{activeRoute.elevationGainM}m elev ·{" "}
                {activeRoute.avgHeartRate} bpm avg
              </AppText>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <Button
              label="Launch Ghost Race"
              onPress={() => setGhostModalOpen(true)}
              compact
              icon={<Flag size={14} color="var(--ink-dark)" />}
            />
            <input
              ref={gpxInputRef}
              type="file"
              accept=".gpx,application/gpx+xml"
              onChange={handleImportGpx}
              style={{ display: "none" }}
            />
            <Button
              label="Import GPX"
              onPress={() => gpxInputRef.current?.click()}
              variant="ghost"
              compact
              icon={<Upload size={14} />}
            />
            {routes.length === 0 ? (
              <Button
                label="Save Sample Ride"
                onPress={async () => {
                  const ride = buildCoastalHillRoute(user?.id ?? "guest", "Coastal Climb Ride", "ride");
                  const saved = await saveRoute({
                    title: ride.title,
                    activityType: ride.activityType,
                    date: ride.date,
                    distanceKm: ride.distanceKm,
                    durationSeconds: ride.durationSeconds,
                    elevationGainM: ride.elevationGainM,
                    avgHeartRate: ride.avgHeartRate,
                    avgPaceMinKm: ride.avgPaceMinKm,
                    isPersonalBest: true,
                    points: ride.points
                  });
                  if (saved) setSelectedRouteId(saved.id);
                }}
                variant="secondary"
                compact
              />
            ) : null}
          </div>
        </div>

        {routes.length > 0 ? (
          <div className="sl-filter-row">
            {routes.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedRouteId(r.id)}
                className={`sl-filter-chip ${activeRoute.id === r.id ? "sl-filter-chip--active" : ""}`}
              >
                {r.title} ({r.distanceKm} km)
              </button>
            ))}
          </div>
        ) : null}

        {gpxError ? (
          <AppText variant="caption" color="var(--warning)">
            {gpxError}
          </AppText>
        ) : null}

        <RouteFlyover3D route={activeRoute} height={380} />
      </Card>

      {!workoutHistory.length ? (
        <EmptyState
          title="Start your first strength session to unlock lift charts"
          body="Your 3D Muscle Map and 3D Route Flyovers are already active. Complete one workout to populate weight progression and PRs."
          actionLabel="Start Workout"
          onAction={onGoToWorkout}
        />
      ) : (
        <>
          <div className="grid-stats-3">
            <StatChip
              label="Current Streak"
              value={String(streak)}
              subtitle={streak === 1 ? "day active" : "days active"}
              tone="lavender"
              icon={<Flame size={18} color="var(--lavender)" />}
            />
            <StatChip
              label="Personal Records"
              value={String(stats.personalRecords)}
              subtitle="lifts tracked"
              tone="success"
              icon={<Trophy size={18} color="var(--success)" />}
            />
            <StatChip
              label="Total Volume"
              value={`${Math.round(stats.totalVolume).toLocaleString()} kg`}
              subtitle={`across ${stats.totalWorkouts} sessions`}
              tone="accent"
              icon={<Activity size={18} color="var(--accent)" />}
            />
          </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap"
          }}
        >
          <div className="sl-segmented">
            <button
              type="button"
              onClick={() => setChartMetric("weight")}
              className={`sl-segmented-btn ${chartMetric === "weight" ? "sl-segmented-btn--active" : ""}`}
            >
              Max Weight
            </button>
            <button
              type="button"
              onClick={() => setChartMetric("volume")}
              className={`sl-segmented-btn ${chartMetric === "volume" ? "sl-segmented-btn--active" : ""}`}
            >
              Session Volume
            </button>
          </div>

          {chartMetric === "weight" && exerciseNames.length > 0 ? (
            <select
              aria-label="Filter chart by exercise"
              value={selectedExercise}
              onChange={(e) => setSelectedExercise(e.target.value)}
              style={{
                minHeight: 44,
                padding: "8px 16px",
                borderRadius: 999,
                border: "1px solid var(--border-strong)",
                backgroundColor: "var(--surface-raised)",
                color: "var(--text)",
                fontSize: 14,
                fontWeight: 600
              }}
            >
              {exerciseNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          ) : null}
        </div>

        <ProgressChart
          title={
            chartMetric === "weight"
              ? `${selectedExercise || "Lift"} Progression`
              : "Total Session Volume"
          }
          subtitle={
            chartMetric === "weight"
              ? "Heaviest set logged per session."
              : "Combined weight × reps per workout."
          }
          unit="kg"
          data={chartData}
        />
      </div>

      {records.length > 0 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <AppText variant="title" weight="bold">
            Personal Records
          </AppText>
          <Card style={{ padding: 0, overflow: "hidden" }}>
            {records.slice(0, 8).map((rec) => (
              <div
                key={rec.exerciseName}
                className="sl-divider-row"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 16,
                  padding: "14px 20px"
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  <AppText variant="label" weight="bold">
                    {rec.exerciseName}
                  </AppText>
                  <AppText variant="caption" color="var(--text-faint)">
                    {formatShortDate(rec.date)}
                  </AppText>
                </div>
                <div style={{ textAlign: "right", display: "flex", flexDirection: "column", gap: 2 }}>
                  <AppText variant="section" weight="bold" color="var(--accent)" className="mono-num">
                    {rec.bestWeight} kg × {rec.bestReps}
                  </AppText>
                  <AppText variant="caption" color="var(--text-muted)" className="mono-num">
                    Est. 1RM {rec.estimated1RM} kg
                  </AppText>
                </div>
              </div>
            ))}
          </Card>
        </div>
      ) : null}

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <AppText variant="title" weight="bold">
          Recent Workouts
        </AppText>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {workoutHistory.map((workout) => {
            const expanded = expandedWorkoutId === workout.id;
            return (
              <Card key={workout.id} style={{ padding: 0, overflow: "hidden" }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    padding: "16px 20px"
                  }}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedWorkoutId((curr) => (curr === workout.id ? null : workout.id))
                    }
                    style={{
                      flex: 1,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                      textAlign: "left",
                      minHeight: 44
                    }}
                  >
                    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      <AppText variant="section" weight="bold">
                        {workout.planType} Day
                      </AppText>
                      <AppText variant="caption" color="var(--text-muted)" className="tabular">
                        {formatLongDate(workout.date)} · {workout.durationMinutes} min ·{" "}
                        {workout.caloriesBurned ?? 0} kcal
                      </AppText>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <AppText variant="section" weight="bold" color="var(--accent)" className="mono-num">
                        {Math.round(workout.totalVolume).toLocaleString()} kg
                      </AppText>
                      {expanded ? (
                        <ChevronUp size={18} color="var(--text-muted)" />
                      ) : (
                        <ChevronDown size={18} color="var(--text-muted)" />
                      )}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTargetId(workout.id)}
                    aria-label={`Delete ${workout.planType} workout`}
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "var(--text-faint)"
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                {expanded ? (
                  <div
                    style={{
                      borderTop: "1px solid var(--border)",
                      padding: "14px 20px",
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                      backgroundColor: "var(--surface-interactive)"
                    }}
                  >
                    {workout.exercises.map((ex) => {
                      const logged = ex.sets.filter((s) => s.reps > 0);
                      return (
                        <div
                          key={ex.exerciseId}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "baseline",
                            gap: 12,
                            flexWrap: "wrap"
                          }}
                        >
                          <AppText variant="label" weight="bold">
                            {ex.exerciseName}
                          </AppText>
                          <AppText variant="caption" color="var(--text-muted)" className="mono-num">
                            {logged.length
                              ? logged.map((s) => `${s.weight}×${s.reps}`).join(" · ")
                              : "No sets logged"}
                          </AppText>
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      </div>
        </>
      )}

      <GhostRaceModal
        visible={ghostModalOpen}
        ghostRoute={activeRoute}
        onClose={() => setGhostModalOpen(false)}
        onSavedRoute={(saved) => setSelectedRouteId(saved.id)}
      />

      <ConfirmDialog
        visible={Boolean(deleteTargetId)}
        title="Delete workout log?"
        message="This session will be removed from your history and stats."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        onConfirm={async () => {
          if (deleteTargetId) {
            await deleteWorkout(deleteTargetId);
          }
          setDeleteTargetId(null);
        }}
        onCancel={() => setDeleteTargetId(null)}
      />
    </Screen>
  );
};
