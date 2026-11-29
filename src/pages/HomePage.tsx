import {
  Award,
  Camera,
  ChevronRight,
  Dumbbell,
  Flame,
  Music2,
  Navigation,
  SlidersHorizontal,
  Watch,
  Zap
} from "lucide-react";
import { useMemo, useState } from "react";

import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { GlowingActivityRing } from "@/components/ui/LiquidRing";
import { Screen } from "@/components/ui/Screen";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { StatChip } from "@/components/ui/StatChip";
import { ReadinessHeroCard } from "@/components/wearables/ReadinessHeroCard";
import { WearableSyncCard } from "@/components/wearables/WearableSyncCard";
import { StreakCard } from "@/components/workout/StreakCard";
import { WorkoutHeroCard } from "@/components/workout/WorkoutHeroCard";
import { goalLabels, levelLabels, workoutTaglines } from "@/constants/copy";
import { splitStudioMedia } from "@/constants/media";
import { workoutPlans } from "@/constants/plans";
import { useApp } from "@/hooks/useApp";
import { toDateKey } from "@/lib/repositories/hydrationRepository";
import { WorkoutPlanType } from "@/types";
import { getCurrentWeekDays, getWorkoutOfTheDay } from "@/utils/date";
import { computeNutritionTargets } from "@/utils/nutrition";
import { buildProgressStats, calculateStreak } from "@/utils/progress";
import { adaptPlanForWearable } from "@/utils/wearableAdapt";

interface HomePageProps {
  onGoToWorkout: () => void;
  onGoToRunSession: () => void;
  onGoToMeals: () => void;
  onGoToProfile: () => void;
  onOpenPlanSetup: () => void;
}

type SplitFilter = "All" | "Upper" | "Lower" | "Full Body";

export const HomePage = ({
  onGoToWorkout,
  onGoToRunSession,
  onGoToMeals,
  onGoToProfile,
  onOpenPlanSetup
}: HomePageProps) => {
  const {
    profile,
    workoutHistory,
    activeWorkout,
    meals,
    hydrationLogs,
    routes,
    adaptiveStatus,
    readinessBreakdown,
    connectorPrefs,
    spotifyStatus,
    connectSpotify,
    startWorkout
  } = useApp();
  const [selectedDayKey, setSelectedDayKey] = useState(() => new Date().toDateString());
  const [splitFilter, setSplitFilter] = useState<SplitFilter>("All");
  const [avatarFailed, setAvatarFailed] = useState(false);

  const weekDays = useMemo(() => getCurrentWeekDays(), []);
  const workoutDateKeys = useMemo(
    () => new Set(workoutHistory.map((item) => new Date(item.date).toDateString())),
    [workoutHistory]
  );

  const todayKey = new Date().toDateString();
  const todayPlanType = activeWorkout?.planType ?? getWorkoutOfTheDay();
  const baseTodayPlan = workoutPlans.find((item) => item.type === todayPlanType) ?? workoutPlans[0];
  const todayPlan = useMemo(
    () => adaptPlanForWearable(baseTodayPlan, adaptiveStatus),
    [baseTodayPlan, adaptiveStatus]
  );
  const streak = calculateStreak(workoutHistory);
  const stats = buildProgressStats(workoutHistory);

  const weeklyWorkoutCount = useMemo(
    () => weekDays.filter((day) => workoutDateKeys.has(day.key)).length,
    [weekDays, workoutDateKeys]
  );

  const selectedDayWorkouts = useMemo(
    () => workoutHistory.filter((item) => new Date(item.date).toDateString() === selectedDayKey),
    [workoutHistory, selectedDayKey]
  );

  const todayBurned = useMemo(() => {
    const loggedBurn = workoutHistory
      .filter((item) => new Date(item.date).toDateString() === todayKey)
      .reduce((sum, item) => sum + (item.caloriesBurned ?? Math.round(item.durationMinutes * 7)), 0);

    const activeSets = activeWorkout
      ? activeWorkout.exercises.reduce(
          (sum, ex) => sum + ex.sets.filter((s) => s.reps > 0).length,
          0
        )
      : 0;

    return loggedBurn + activeSets * 12;
  }, [workoutHistory, activeWorkout, todayKey]);

  const todayMealSummary = useMemo(
    () =>
      meals
        .filter((m) => new Date(m.date).toDateString() === todayKey)
        .reduce(
          (acc, m) => ({
            calories: acc.calories + m.calories,
            protein: acc.protein + m.protein,
            count: acc.count + 1
          }),
          { calories: 0, protein: 0, count: 0 }
        ),
    [meals, todayKey]
  );

  const nutritionTargets = useMemo(
    () =>
      computeNutritionTargets({
        age: profile?.age ?? 26,
        weight: profile?.weight ?? 75,
        height: profile?.height ?? 175,
        goal: profile?.goal ?? "muscle_gain",
        level: profile?.level ?? "intermediate"
      }),
    [profile]
  );

  const todayHydration = useMemo(() => {
    const key = toDateKey();
    return hydrationLogs.find((h) => h.dateKey === key) ?? { glasses: 0, goalGlasses: 8 };
  }, [hydrationLogs]);

  if (!profile) {
    return (
      <Screen>
        <SkeletonBlock height={100} />
        <SkeletonBlock height={220} />
        <SkeletonBlock height={140} />
      </Screen>
    );
  }

  const dailyTarget = Math.max(100, profile.dailyCalorieTarget || 600);
  const remainingKcal = Math.max(0, dailyTarget - todayBurned);
  const burnRatio = Math.min(1, todayBurned / dailyTarget);
  const burnPct = Math.round(burnRatio * 100);

  const activeDraftPct = activeWorkout
    ? Math.round(
        (activeWorkout.exercises.reduce(
          (acc, ex) => acc + ex.sets.filter((s) => s.reps > 0).length,
          0
        ) /
          Math.max(
            1,
            activeWorkout.exercises.reduce((acc, ex) => acc + ex.sets.length, 0)
          )) *
          100
      )
    : burnPct;

  const filteredPlans = workoutPlans.filter((plan) => {
    if (splitFilter === "All") return true;
    if (splitFilter === "Upper") return plan.type === "Push" || plan.type === "Pull";
    if (splitFilter === "Lower") return plan.type === "Legs";
    return plan.type === "Full Body";
  });

  const handleStart = async (type: WorkoutPlanType = todayPlan.type) => {
    if (!activeWorkout || activeWorkout.planType !== type) {
      await startWorkout(type);
    }
    onGoToWorkout();
  };

  const firstName = profile.name.split(" ")[0]?.toUpperCase() || "ATHLETE";
  const initials =
    profile.name
      .split(" ")
      .filter(Boolean)
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "SL";

  const latestRun = routes[0] ?? null;

  return (
    <Screen className="anim-entry">
      {/* Top Athlete Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 16,
          flexWrap: "wrap"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 999,
              overflow: "hidden",
              backgroundColor: "var(--lavender-soft)",
              border: "2px solid var(--accent)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0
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
              <AppText variant="section" weight="bold" color="var(--lavender)">
                {initials}
              </AppText>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <AppText as="h1" variant="title" weight="bold" style={{ letterSpacing: "0.02em" }}>
              HI {firstName}
            </AppText>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Zap size={14} color="var(--accent)" />
              <AppText variant="caption" color="var(--text-muted)">
                {goalLabels[profile.goal]} · {levelLabels[profile.level]}
              </AppText>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button
            type="button"
            onClick={onOpenPlanSetup}
            style={{
              minHeight: 40,
              padding: "8px 14px",
              borderRadius: 999,
              backgroundColor: "var(--surface-default)",
              border: "1px solid var(--border-strong)",
              display: "inline-flex",
              alignItems: "center",
              gap: 8
            }}
          >
            <SlidersHorizontal size={14} color="var(--lavender)" />
            <AppText variant="caption" weight="bold">
              Goal &amp; Level
            </AppText>
          </button>

          <div
            style={{
              padding: "8px 14px",
              borderRadius: 999,
              backgroundColor: "var(--surface-default)",
              border: "1px solid var(--border)",
              display: "inline-flex",
              alignItems: "center",
              gap: 6
            }}
          >
            <Flame size={15} color="var(--accent)" />
            <AppText variant="caption" weight="bold" className="mono-num">
              {streak}d
            </AppText>
          </div>
        </div>
      </div>

      {/* Interactive Weekly Activity Strip */}
      <Card style={{ padding: "14px 16px", gap: 12 }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
            gap: 6
          }}
        >
          {weekDays.map((day) => {
            const isSelected = selectedDayKey === day.key;
            const hasWorkout = workoutDateKeys.has(day.key);
            return (
              <button
                key={day.key}
                type="button"
                onClick={() => setSelectedDayKey(day.key)}
                style={{
                  minHeight: 62,
                  borderRadius: 999,
                  padding: "8px 4px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                  backgroundColor: isSelected
                    ? "var(--accent)"
                    : day.isToday
                      ? "rgba(216, 242, 85, 0.12)"
                      : "transparent",
                  color: isSelected ? "var(--ink-dark)" : "var(--text)",
                  transition: "background-color 0.15s ease"
                }}
              >
                <AppText
                  variant="caption"
                  weight="bold"
                  color={isSelected ? "rgba(13,14,18,0.75)" : "var(--text-faint)"}
                  style={{ fontSize: 11 }}
                >
                  {day.shortLabel}
                </AppText>
                <AppText
                  variant="label"
                  weight="bold"
                  color={isSelected ? "var(--ink-dark)" : "var(--text)"}
                  className="mono-num"
                >
                  {day.dayNumber}
                </AppText>
                <span
                  style={{
                    width: 5,
                    height: 5,
                    borderRadius: 999,
                    backgroundColor: hasWorkout
                      ? isSelected
                        ? "var(--ink-dark)"
                        : "var(--lavender)"
                      : "transparent"
                  }}
                />
              </button>
            );
          })}
        </div>

        {selectedDayWorkouts.length > 0 ? (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              paddingTop: 10,
              borderTop: "1px solid var(--border)",
              gap: 10,
              flexWrap: "wrap"
            }}
          >
            <AppText variant="caption" color="var(--text-muted)">
              Logged:{" "}
              <strong style={{ color: "var(--accent)" }}>
                {selectedDayWorkouts.map((w) => `${w.planType} (${w.durationMinutes}m)`).join(", ")}
              </strong>
            </AppText>
            <AppText variant="caption" weight="bold" color="var(--lavender)" className="mono-num">
              {selectedDayWorkouts.reduce((acc, w) => acc + Math.round(w.totalVolume), 0).toLocaleString()}{" "}
              kg
            </AppText>
          </div>
        ) : null}
      </Card>

      {/* Auto-Synced Sleep Readiness Score Hero */}
      <ReadinessHeroCard />

      {/* Hero Volt Banner + Streak Card */}
      <div className="grid-home">
        <WorkoutHeroCard
          title={todayPlan.type}
          duration={todayPlan.durationMinutes}
          exercises={todayPlan.exercises.length}
          estimatedCalories={Math.round(todayPlan.durationMinutes * 7.5 * adaptiveStatus.intensityScale)}
          completionPct={activeDraftPct}
          subtitle={
            activeWorkout
              ? `Active ${activeWorkout.planType} session in progress.`
              : `${readinessBreakdown.intensityTag} · ${workoutTaglines[todayPlan.type]}`
          }
          buttonLabel={activeWorkout ? "Resume" : "Start"}
          onPress={() => handleStart(todayPlan.type)}
        />

        <StreakCard
          streak={streak}
          weeklyCount={weeklyWorkoutCount}
          message={
            streak > 0
              ? "Consistency wins. Keep your training streak moving forward."
              : "Finish one session today to ignite your streak."
          }
        />
      </div>

      {/* Outdoor GPS Run Launcher + Connected Apps Quick Row */}
      <div className="grid-2">
        <button type="button" onClick={onGoToRunSession} style={{ textAlign: "left", width: "100%" }}>
          <Card
            tone="raised"
            style={{
              padding: 18,
              height: "100%",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 14,
              borderColor: "rgba(56, 189, 248, 0.35)"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 15,
                  backgroundColor: "var(--hydro)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0
                }}
              >
                <Navigation size={20} color="var(--ink-dark)" />
              </div>
              <div>
                <AppText variant="section" weight="bold">
                  Start Outdoor Run (GPS Map)
                </AppText>
                <AppText variant="caption" color="var(--text-muted)" className="mono-num">
                  {latestRun
                    ? `Last: ${latestRun.title} · ${latestRun.distanceKm.toFixed(2)} km`
                    : "Live Google Maps route tracking & Strava splits"}
                </AppText>
              </div>
            </div>
            <ChevronRight size={18} color="var(--hydro)" />
          </Card>
        </button>

        <Card
          style={{
            padding: 18,
            gap: 12,
            justifyContent: "center",
            borderColor: "rgba(255,255,255,0.12)"
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <AppText variant="section" weight="bold">
              Connected Apps
            </AppText>
            <button type="button" onClick={onGoToProfile}>
              <AppText variant="caption" weight="bold" color="var(--accent)">
                Manage
              </AppText>
            </button>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => {
                if (!spotifyStatus.connected) {
                  void connectSpotify().then((r) => {
                    if (!r.ok) onGoToProfile();
                  });
                } else {
                  onGoToProfile();
                }
              }}
              className={`sl-filter-chip ${spotifyStatus.connected ? "sl-filter-chip--active" : ""}`}
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <Music2 size={13} />
              <span>
                {spotifyStatus.connected
                  ? `Spotify · ${spotifyStatus.displayName || "Connected"}`
                  : "Connect Spotify"}
              </span>
            </button>

            <button
              type="button"
              onClick={onGoToProfile}
              className={`sl-filter-chip ${connectorPrefs.appleFitnessConnected ? "sl-filter-chip--active" : ""}`}
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <Watch size={13} />
              <span>
                {connectorPrefs.appleFitnessConnected
                  ? "Apple Fitness · Auto-Sync"
                  : "Connect Apple Fitness"}
              </span>
            </button>
          </div>
        </Card>
      </div>

      {/* Daily Meals Quick AI Camera Card */}
      <button
        type="button"
        onClick={onGoToMeals}
        style={{ textAlign: "left", width: "100%" }}
      >
        <Card
          tone="raised"
          style={{
            padding: 20,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            borderColor: "rgba(197, 180, 251, 0.3)"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 16,
                backgroundColor: "var(--accent)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0
              }}
            >
              <Camera size={22} color="var(--ink-dark)" />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <AppText variant="section" weight="bold">
                Daily Meals, Hydration &amp; AI Scanner
              </AppText>
              <AppText variant="caption" color="var(--text-muted)" className="mono-num">
                {todayMealSummary.calories} / {nutritionTargets.dailyIntakeCalories} kcal ·{" "}
                {todayMealSummary.protein}g protein · {todayHydration.glasses}/
                {todayHydration.goalGlasses} glasses water
              </AppText>
            </div>
          </div>

          <div style={{ display: "inline-flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
            <AppText variant="label" weight="bold" color="var(--accent)">
              Scan Meal
            </AppText>
            <ChevronRight size={18} color="var(--accent)" />
          </div>
        </Card>
      </button>

      {/* Daily Target Donut Card + Stat Chips */}
      <div className="grid-home">
        <Card
          style={{
            padding: 22,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 20,
            flexWrap: "wrap"
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 14, flex: 1, minWidth: 170 }}>
            <AppText
              variant="caption"
              weight="bold"
              color="var(--text-faint)"
              style={{ textTransform: "uppercase", letterSpacing: "0.06em" }}
            >
              Workout Burn Target
            </AppText>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: "var(--accent)" }} />
                <AppText variant="label" color="var(--text-muted)">
                  <strong style={{ color: "var(--text)" }} className="mono-num">
                    {dailyTarget} Kcal
                  </strong>{" "}
                  Target
                </AppText>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: "var(--lavender)" }} />
                <AppText variant="label" color="var(--text-muted)">
                  <strong style={{ color: "var(--text)" }} className="mono-num">
                    {todayBurned} Kcal
                  </strong>{" "}
                  Burned Today
                </AppText>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.22)" }} />
                <AppText variant="label" color="var(--text-muted)">
                  <strong style={{ color: "var(--text)" }} className="mono-num">
                    {remainingKcal} Kcal
                  </strong>{" "}
                  Remaining
                </AppText>
              </div>
            </div>
          </div>

          <GlowingActivityRing
            ratio={Math.min(burnRatio, 0.72)}
            secondaryRatio={Math.max(0, burnRatio - 0.72)}
            size={128}
            strokeWidth={14}
            primaryColor="#D8F255"
            secondaryColor="#C5B4FB"
            centerLabel={`${burnPct}%`}
            centerSublabel="daily burn"
          />
        </Card>

        <div className="grid-stats-2">
          <StatChip
            label="Sessions"
            value={String(stats.totalWorkouts)}
            subtitle="workouts saved"
            tone="accent"
            icon={<Dumbbell size={17} color="var(--accent)" />}
          />
          <StatChip
            label="Personal Records"
            value={String(stats.personalRecords)}
            subtitle={`${Math.round(stats.totalVolume).toLocaleString()} kg lifted`}
            tone="lavender"
            icon={<Award size={17} color="var(--lavender)" />}
          />
        </div>
      </div>

      {/* Wearable Readiness & Auto-Adapt Sync */}
      <WearableSyncCard compact />

      {/* Your Plan — Lavender & Dark Split Cards */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap"
          }}
        >
          <AppText variant="title" weight="bold">
            Your Plan
          </AppText>
          <div className="sl-filter-row">
            {(["All", "Upper", "Lower", "Full Body"] as SplitFilter[]).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setSplitFilter(filter)}
                className={`sl-filter-chip ${splitFilter === filter ? "sl-filter-chip--active" : ""}`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        <div className="grid-2">
          {filteredPlans.map((plan, idx) => {
            const isLavender = idx % 2 === 0;
            return (
              <button
                key={plan.type}
                type="button"
                onClick={() => handleStart(plan.type)}
                style={{ textAlign: "left", width: "100%" }}
              >
                <div
                  className={`sl-card ${isLavender ? "sl-card--lavender" : ""}`}
                  style={{
                    padding: 18,
                    gap: 14,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    minHeight: 148,
                    overflow: "hidden"
                  }}
                >
                  <img
                    src={splitStudioMedia[plan.type]}
                    alt={`${plan.type} workout`}
                    referrerPolicy="no-referrer"
                    style={{
                      width: 92,
                      height: 112,
                      borderRadius: 18,
                      objectFit: "cover",
                      flexShrink: 0,
                      border: isLavender
                        ? "2px solid rgba(13,14,18,0.14)"
                        : "1px solid var(--border-strong)"
                    }}
                  />

                  <div
                    style={{
                      flex: 1,
                      minWidth: 0,
                      display: "flex",
                      flexDirection: "column",
                      gap: 8
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                      <AppText
                        variant="title"
                        weight="bold"
                        color={isLavender ? "var(--ink-dark)" : "var(--text)"}
                      >
                        {plan.type}
                      </AppText>
                      <span
                        style={{
                          padding: "5px 10px",
                          borderRadius: 999,
                          backgroundColor: "#FFFFFF",
                          color: "var(--ink-dark)",
                          fontSize: 12,
                          fontWeight: 700,
                          whiteSpace: "nowrap"
                        }}
                        className="mono-num"
                      >
                        {plan.durationMinutes}m
                      </span>
                    </div>

                    <AppText
                      variant="caption"
                      color={isLavender ? "rgba(13,14,18,0.74)" : "var(--text-muted)"}
                    >
                      {plan.exercises.slice(0, 3).map((e) => e.name).join(" / ")}
                    </AppText>

                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 2 }}>
                      <span
                        style={{
                          padding: "4px 10px",
                          borderRadius: 999,
                          backgroundColor: isLavender
                            ? "rgba(13, 14, 18, 0.14)"
                            : "var(--accent-soft)",
                          color: isLavender ? "var(--ink-dark)" : "var(--accent)",
                          fontSize: 11,
                          fontWeight: 700
                        }}
                      >
                        {plan.exercises.length} exercises
                      </span>
                      <ChevronRight
                        size={18}
                        color={isLavender ? "var(--ink-dark)" : "var(--accent)"}
                      />
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </Screen>
  );
};
