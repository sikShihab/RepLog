import { useState } from "react";

import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProgressPoint } from "@/types";

interface ProgressChartProps {
  data: ProgressPoint[];
}

export const ProgressChart = ({ data }: ProgressChartProps) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (!data.length) {
    return (
      <Card tone="raised">
        <EmptyState
          title="Start your first workout to unlock progress"
          body="Your strength trend will appear here once you log a session."
        />
      </Card>
    );
  }

  const width = 420;
  const height = 190;
  const padLeft = 36;
  const padRight = 16;
  const padTop = 20;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const rawMax = Math.max(...data.map((d) => d.value), 10);
  const maxVal = Math.ceil((rawMax + 5) / 5) * 5;
  const minVal = 0;

  const points = data.map((point, index) => {
    const x =
      data.length === 1
        ? padLeft + plotW / 2
        : padLeft + (index / (data.length - 1)) * plotW;
    const y = padTop + plotH - ((point.value - minVal) / (maxVal - minVal || 1)) * plotH;
    return { x, y, ...point };
  });

  const buildSmoothPath = (pts: typeof points) => {
    if (pts.length === 1) {
      return `M ${padLeft} ${pts[0].y} L ${padLeft + plotW} ${pts[0].y}`;
    }

    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cpX = (p0.x + p1.x) / 2;
      d += ` C ${cpX} ${p0.y}, ${cpX} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  };

  const linePath = buildSmoothPath(points);
  const firstX = points.length === 1 ? padLeft : points[0].x;
  const lastX = points.length === 1 ? padLeft + plotW : points[points.length - 1].x;
  const baseY = padTop + plotH;
  const areaPath = `${linePath} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;

  const yTicks = [0, Math.round(maxVal / 3), Math.round((maxVal * 2) / 3), maxVal];
  const activePoint = hoveredIndex !== null ? points[hoveredIndex] : null;

  return (
    <Card tone="raised" style={{ gap: 16 }}>
      <div
        className="halo-orb"
        style={{ top: -60, right: -30, width: 200, height: 200 }}
        aria-hidden="true"
      />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <AppText variant="title" weight="bold">
            Weight Progression
          </AppText>
          <AppText variant="caption" color="var(--text-muted)">
            Smooth, minimal, and focused on strength trend.
          </AppText>
        </div>
        {activePoint ? (
          <div
            style={{
              padding: "6px 12px",
              borderRadius: 999,
              backgroundColor: "var(--accent-soft)",
              border: "1px solid rgba(56, 189, 248, 0.25)"
            }}
          >
            <AppText variant="caption" weight="bold" color="var(--accent)">
              {activePoint.label}: {activePoint.value} kg
            </AppText>
          </div>
        ) : null}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: "100%", height: "auto", overflow: "visible" }}
        role="img"
        aria-label="Weight progression chart"
      >
        <defs>
          <linearGradient id="slChartFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(56, 189, 248, 0.24)" />
            <stop offset="100%" stopColor="rgba(59, 130, 246, 0.02)" />
          </linearGradient>
        </defs>

        {yTicks.map((tick) => {
          const y = padTop + plotH - (tick / (maxVal || 1)) * plotH;
          return (
            <text
              key={tick}
              x={padLeft - 8}
              y={y + 4}
              textAnchor="end"
              fill="rgba(255,255,255,0.44)"
              fontSize="11"
              fontWeight="500"
            >
              {tick}
            </text>
          );
        })}

        <line
          x1={padLeft}
          y1={baseY}
          x2={padLeft + plotW}
          y2={baseY}
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="1"
        />

        <path d={areaPath} fill="url(#slChartFill)" />
        <path
          d={linePath}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {points.map((pt, index) => (
          <g
            key={`${pt.label}-${index}`}
            onMouseEnter={() => setHoveredIndex(index)}
            onMouseLeave={() => setHoveredIndex(null)}
            style={{ cursor: "pointer" }}
          >
            <circle cx={pt.x} cy={pt.y} r={14} fill="transparent" />
            {hoveredIndex === index || points.length === 1 ? (
              <circle
                cx={pt.x}
                cy={pt.y}
                r={5}
                fill="var(--accent)"
                stroke="var(--bg)"
                strokeWidth="2"
              />
            ) : null}
            <text
              x={pt.x}
              y={height - 6}
              textAnchor="middle"
              fill="rgba(255,255,255,0.70)"
              fontSize="11"
              fontWeight="500"
            >
              {pt.label}
            </text>
          </g>
        ))}
      </svg>
    </Card>
  );
};
