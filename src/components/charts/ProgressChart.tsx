import { useState } from "react";

import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProgressPoint } from "@/types";

interface ProgressChartProps {
  title?: string;
  subtitle?: string;
  unit?: string;
  data: ProgressPoint[];
}

export const ProgressChart = ({
  title = "Weight Progression",
  subtitle = "Top set trend across recent sessions.",
  unit = "kg",
  data
}: ProgressChartProps) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (!data.length) {
    return (
      <Card>
        <EmptyState
          title="No trend data for this view yet"
          body="Complete a session logging this movement to chart your progression."
        />
      </Card>
    );
  }

  const width = 560;
  const height = 210;
  const padLeft = 44;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const rawMax = Math.max(...data.map((d) => d.value), 10);
  const rawMin = Math.min(...data.map((d) => d.value));
  const spread = Math.max(rawMax - rawMin, 10);
  const minVal = Math.max(0, Math.floor((rawMin - spread * 0.25) / 5) * 5);
  const maxVal = Math.ceil((rawMax + spread * 0.18) / 5) * 5;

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

  const yTicks = [
    minVal,
    Math.round(minVal + (maxVal - minVal) / 3),
    Math.round(minVal + ((maxVal - minVal) * 2) / 3),
    maxVal
  ];
  const activePoint =
    hoveredIndex !== null && points[hoveredIndex]
      ? points[hoveredIndex]
      : points[points.length - 1];

  return (
    <Card style={{ gap: 16 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 16,
          flexWrap: "wrap"
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <AppText variant="title" weight="bold">
            {title}
          </AppText>
          <AppText variant="caption" color="var(--text-muted)">
            {subtitle}
          </AppText>
        </div>
        {activePoint ? (
          <div style={{ textAlign: "right", display: "flex", flexDirection: "column", gap: 2 }}>
            <AppText variant="title" weight="bold" color="var(--accent)" className="mono-num">
              {activePoint.value} {unit}
            </AppText>
            <AppText variant="caption" color="var(--text-faint)">
              {activePoint.label}
            </AppText>
          </div>
        ) : null}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: "100%", height: "auto", overflow: "visible" }}
        role="img"
        aria-label={title}
      >
        <defs>
          <linearGradient id="slChartFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(216, 242, 85, 0.28)" />
            <stop offset="100%" stopColor="rgba(216, 242, 85, 0.01)" />
          </linearGradient>
        </defs>

        {yTicks.map((tick) => {
          const y = padTop + plotH - ((tick - minVal) / (maxVal - minVal || 1)) * plotH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={padLeft + plotW}
                y2={y}
                stroke="rgba(255,255,255,0.06)"
                strokeDasharray="3 4"
                strokeWidth="1"
              />
              <text
                x={padLeft - 10}
                y={y + 4}
                textAnchor="end"
                fill="rgba(248,250,252,0.46)"
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
              >
                {tick}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="url(#slChartFill)" />
        <path
          d={linePath}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {hoveredIndex !== null && points[hoveredIndex] ? (
          <line
            x1={points[hoveredIndex].x}
            y1={padTop}
            x2={points[hoveredIndex].x}
            y2={baseY}
            stroke="rgba(197, 180, 251, 0.45)"
            strokeWidth="1"
          />
        ) : null}

        {points.map((pt, index) => {
          const isSelected =
            hoveredIndex === index || (hoveredIndex === null && index === points.length - 1);
          return (
            <g
              key={`${pt.label}-${index}`}
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
              onClick={() => setHoveredIndex(index)}
              style={{ cursor: "pointer" }}
            >
              <circle cx={pt.x} cy={pt.y} r={16} fill="transparent" />
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isSelected ? 5.5 : 3.5}
                fill={isSelected ? "var(--lavender)" : "var(--bg)"}
                stroke={isSelected ? "var(--accent)" : "var(--accent)"}
                strokeWidth={2}
              />
              <text
                x={pt.x}
                y={height - 6}
                textAnchor="middle"
                fill={isSelected ? "var(--text)" : "rgba(248,250,252,0.58)"}
                fontSize="11"
                fontWeight={isSelected ? "700" : "500"}
              >
                {pt.label}
              </text>
            </g>
          );
        })}
      </svg>
    </Card>
  );
};
