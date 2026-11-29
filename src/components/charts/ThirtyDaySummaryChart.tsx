import { useMemo, useState } from "react";

import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { WorkoutRecord } from "@/types";
import { buildLast30DaysSummary } from "@/utils/progress";

interface ThirtyDaySummaryChartProps {
  workoutHistory: WorkoutRecord[];
}

type BarChartView = "combined" | "volume" | "workouts";

export const ThirtyDaySummaryChart = ({ workoutHistory }: ThirtyDaySummaryChartProps) => {
  const [view, setView] = useState<BarChartView>("combined");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const summary = useMemo(() => buildLast30DaysSummary(workoutHistory), [workoutHistory]);

  const defaultActiveIdx = useMemo(() => {
    for (let i = summary.days.length - 1; i >= 0; i -= 1) {
      if (summary.days[i].workouts > 0 || summary.days[i].volume > 0) {
        return i;
      }
    }
    return summary.days.length - 1;
  }, [summary.days]);

  const focusedIdx = selectedIndex ?? defaultActiveIdx;
  const focusedDay = summary.days[focusedIdx] ?? summary.days[summary.days.length - 1];

  // SVG coordinate system
  const svgW = 680;
  const svgH = 224;
  const padLeft = 48;
  const padRight = view === "combined" ? 36 : 18;
  const padTop = 18;
  const padBottom = 30;
  const plotW = svgW - padLeft - padRight;
  const plotH = svgH - padTop - padBottom;
  const baseY = padTop + plotH;

  const maxVol = Math.max(500, Math.ceil(summary.peakDailyVolume / 500) * 500);
  const maxWorkouts = Math.max(2, summary.peakDailyWorkouts);

  const slotW = plotW / summary.days.length;
  const volTicks = [0, Math.round(maxVol * 0.5), maxVol];
  const workoutTicks = [0, Math.ceil(maxWorkouts / 2), maxWorkouts];

  return (
    <Card style={{ padding: 22, gap: 18 }}>
      {/* Header + Segmented View Selector */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 14,
          flexWrap: "wrap"
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <AppText variant="title" weight="bold">
            30-Day Training Summary
          </AppText>
          <AppText variant="caption" color="var(--text-muted)">
            Daily volume lifted and workouts completed across the past 30 days.
          </AppText>
        </div>

        <div className="sl-segmented" role="tablist" aria-label="30-day bar chart metric">
          <button
            type="button"
            role="tab"
            aria-selected={view === "combined"}
            onClick={() => setView("combined")}
            className={`sl-segmented-btn ${view === "combined" ? "sl-segmented-btn--active" : ""}`}
          >
            Both
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === "volume"}
            onClick={() => setView("volume")}
            className={`sl-segmented-btn ${view === "volume" ? "sl-segmented-btn--active" : ""}`}
          >
            Volume (kg)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === "workouts"}
            onClick={() => setView("workouts")}
            className={`sl-segmented-btn ${view === "workouts" ? "sl-segmented-btn--active" : ""}`}
          >
            Workouts
          </button>
        </div>
      </div>

      {/* Unboxed Quantitative Summary Strip */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
          gap: 14,
          paddingBottom: 14,
          borderBottom: "1px solid var(--border)"
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <AppText variant="caption" color="var(--text-faint)">
            Volume Lifted (30d)
          </AppText>
          <AppText variant="title" weight="bold" color="var(--accent)" className="mono-num">
            {summary.totalVolume.toLocaleString()} kg
          </AppText>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <AppText variant="caption" color="var(--text-faint)">
            Workouts Completed (30d)
          </AppText>
          <AppText variant="title" weight="bold" color="var(--lavender)" className="mono-num">
            {summary.totalWorkouts}
          </AppText>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <AppText variant="caption" color="var(--text-faint)">
            Active Days · Time
          </AppText>
          <AppText variant="section" weight="bold" className="mono-num">
            {summary.activeDays}/30 days · {summary.totalMinutes} min
          </AppText>
        </div>
      </div>

      {/* Focused Day Inspector + Legend */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap"
        }}
      >
        <AppText variant="label" weight="bold" className="mono-num">
          {focusedDay.fullLabel} ·{" "}
          <span style={{ color: "var(--accent)" }}>
            {focusedDay.volume.toLocaleString()} kg
          </span>{" "}
          ·{" "}
          <span style={{ color: "var(--lavender)" }}>
            {focusedDay.workouts} {focusedDay.workouts === 1 ? "workout" : "workouts"}
          </span>
        </AppText>

        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 12, color: "var(--text-muted)" }}>
          {view !== "workouts" ? (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 3,
                  backgroundColor: "var(--accent)",
                  display: "inline-block"
                }}
              />
              Volume (kg)
            </span>
          ) : null}
          {view !== "volume" ? (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 3,
                  backgroundColor: "var(--lavender)",
                  display: "inline-block"
                }}
              />
              Workouts
            </span>
          ) : null}
        </div>
      </div>

      {/* Interactive 30-Day Bar Chart SVG */}
      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        style={{ width: "100%", height: "auto", overflow: "visible" }}
        role="img"
        aria-label="30-day workout volume and sessions bar chart"
      >
        {/* Horizontal guide lines */}
        {(view === "workouts" ? workoutTicks : volTicks).map((tick, idx) => {
          const denom = view === "workouts" ? maxWorkouts : maxVol;
          const y = baseY - (tick / (denom || 1)) * plotH;
          return (
            <g key={`y-left-${idx}`}>
              <line
                x1={padLeft}
                y1={y}
                x2={padLeft + plotW}
                y2={y}
                stroke="rgba(255,255,255,0.07)"
                strokeDasharray={tick === 0 ? undefined : "3 4"}
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fill="rgba(248,250,252,0.52)"
                fontSize="10.5"
                fontFamily="JetBrains Mono, monospace"
              >
                {view === "workouts"
                  ? tick
                  : tick >= 1000
                    ? `${(tick / 1000).toFixed(tick % 1000 === 0 ? 0 : 1)}k`
                    : tick}
              </text>
            </g>
          );
        })}

        {/* Right axis ticks when showing combined view */}
        {view === "combined"
          ? workoutTicks.map((tick, idx) => {
              const y = baseY - (tick / (maxWorkouts || 1)) * plotH;
              return (
                <text
                  key={`y-right-${idx}`}
                  x={padLeft + plotW + 8}
                  y={y + 4}
                  textAnchor="start"
                  fill="rgba(197, 180, 251, 0.78)"
                  fontSize="10.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {tick}w
                </text>
              );
            })
          : null}

        {/* 30 daily bars */}
        {summary.days.map((day, idx) => {
          const slotX = padLeft + idx * slotW;
          const isFocused = idx === focusedIdx;

          const volH = day.volume > 0 ? Math.max(4, (day.volume / (maxVol || 1)) * plotH) : 0;
          const wktH =
            day.workouts > 0 ? Math.max(6, (day.workouts / (maxWorkouts || 1)) * plotH) : 0;

          const singleBarW = Math.max(6, slotW * 0.56);
          const dualBarW = Math.max(4, slotW * 0.34);

          const showXTick = idx === 0 || idx === 7 || idx === 14 || idx === 21 || idx === 29;

          return (
            <g
              key={day.dateKey}
              onMouseEnter={() => setSelectedIndex(idx)}
              onClick={() => setSelectedIndex(idx)}
              style={{ cursor: "pointer" }}
            >
              {/* Invisible generous hit target */}
              <rect
                x={slotX}
                y={padTop}
                width={slotW}
                height={plotH + 16}
                fill={isFocused ? "rgba(255,255,255,0.035)" : "transparent"}
                rx={4}
              />

              {/* Baseline tiny tick for empty days */}
              {day.volume === 0 && day.workouts === 0 ? (
                <rect
                  x={slotX + slotW / 2 - 2}
                  y={baseY - 2}
                  width={4}
                  height={2}
                  rx={1}
                  fill="rgba(255,255,255,0.16)"
                />
              ) : null}

              {/* Volume Bar */}
              {view !== "workouts" && volH > 0 ? (
                <rect
                  x={
                    view === "combined"
                      ? slotX + slotW / 2 - dualBarW - 1
                      : slotX + (slotW - singleBarW) / 2
                  }
                  y={baseY - volH}
                  width={view === "combined" ? dualBarW : singleBarW}
                  height={volH}
                  rx={3}
                  fill="var(--accent)"
                  opacity={isFocused ? 1 : 0.84}
                />
              ) : null}

              {/* Workouts Completed Bar */}
              {view !== "volume" && wktH > 0 ? (
                <rect
                  x={
                    view === "combined"
                      ? slotX + slotW / 2 + 1
                      : slotX + (slotW - singleBarW) / 2
                  }
                  y={baseY - wktH}
                  width={view === "combined" ? dualBarW : singleBarW}
                  height={wktH}
                  rx={3}
                  fill="var(--lavender)"
                  opacity={isFocused ? 1 : 0.88}
                />
              ) : null}

              {showXTick ? (
                <text
                  x={slotX + slotW / 2}
                  y={svgH - 6}
                  textAnchor="middle"
                  fill={isFocused ? "var(--text)" : "rgba(248,250,252,0.52)"}
                  fontSize="10.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {idx === 29 ? "Today" : day.shortLabel}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </Card>
  );
};
