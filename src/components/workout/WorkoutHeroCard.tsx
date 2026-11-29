import { ArrowUpRight } from "lucide-react";

import { AppText } from "@/components/ui/AppText";
import { splitStudioMedia } from "@/constants/media";
import { WorkoutPlanType } from "@/types";

interface WorkoutHeroCardProps {
  title: WorkoutPlanType;
  duration: number;
  exercises: number;
  estimatedCalories: number;
  completionPct: number;
  subtitle: string;
  buttonLabel: string;
  onPress: () => void;
}

export const WorkoutHeroCard = ({
  title,
  duration,
  exercises,
  estimatedCalories,
  completionPct,
  subtitle,
  buttonLabel,
  onPress
}: WorkoutHeroCardProps) => {
  const ringR = 22;
  const ringCirc = 2 * Math.PI * ringR;
  const clampedPct = Math.max(0, Math.min(100, completionPct));
  const ringOffset = ringCirc * (1 - clampedPct / 100);

  return (
    <div
      className="sl-card sl-card--volt"
      style={{
        padding: 22,
        gap: 18,
        justifyContent: "space-between",
        overflow: "hidden",
        minHeight: 228
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 16
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
          <AppText
            variant="caption"
            weight="bold"
            color="rgba(13, 14, 18, 0.72)"
            style={{ textTransform: "uppercase", letterSpacing: "0.06em" }}
          >
            Today&apos;s Focus
          </AppText>
          <AppText
            as="h2"
            variant="display"
            weight="bold"
            color="var(--ink-dark)"
            style={{ lineHeight: 1.08 }}
          >
            {title} Day
          </AppText>
          <AppText variant="label" color="rgba(13, 14, 18, 0.78)" style={{ maxWidth: 280 }}>
            {subtitle}
          </AppText>
        </div>

        <div
          style={{
            position: "relative",
            width: 58,
            height: 58,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0
          }}
        >
          <svg
            width="58"
            height="58"
            viewBox="0 0 58 58"
            style={{ transform: "rotate(-90deg)" }}
            aria-hidden="true"
          >
            <circle
              cx="29"
              cy="29"
              r={ringR}
              fill="none"
              stroke="rgba(13, 14, 18, 0.16)"
              strokeWidth="5"
            />
            <circle
              cx="29"
              cy="29"
              r={ringR}
              fill="none"
              stroke="var(--ink-dark)"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={ringCirc}
              strokeDashoffset={ringOffset}
            />
          </svg>
          <AppText
            variant="caption"
            weight="bold"
            color="var(--ink-dark)"
            className="mono-num"
            style={{ position: "absolute", fontSize: 11 }}
          >
            {clampedPct}%
          </AppText>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
          flexWrap: "wrap"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              padding: "10px 16px",
              borderRadius: 16,
              backgroundColor: "var(--ink-dark)",
              color: "#FFFFFF",
              display: "flex",
              flexDirection: "column",
              gap: 1
            }}
          >
            <AppText variant="section" weight="bold" color="#FFFFFF" className="mono-num">
              {estimatedCalories}
            </AppText>
            <AppText
              variant="caption"
              color="rgba(255,255,255,0.68)"
              style={{ fontSize: 10, letterSpacing: "0.08em" }}
            >
              EST. KCAL
            </AppText>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 2,
              paddingLeft: 4
            }}
          >
            <AppText variant="label" weight="bold" color="var(--ink-dark)" className="mono-num">
              {duration} mins
            </AppText>
            <AppText variant="caption" color="rgba(13, 14, 18, 0.72)">
              {exercises} exercises
            </AppText>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <img
            src={splitStudioMedia[title]}
            alt={title}
            referrerPolicy="no-referrer"
            style={{
              width: 52,
              height: 52,
              borderRadius: 14,
              objectFit: "cover",
              border: "2px solid rgba(13, 14, 18, 0.2)"
            }}
          />
          <button
            type="button"
            onClick={onPress}
            style={{
              minHeight: 46,
              padding: "10px 18px",
              borderRadius: 999,
              backgroundColor: "var(--ink-dark)",
              color: "#FFFFFF",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              fontWeight: 700,
              fontSize: 14
            }}
          >
            <span>{buttonLabel}</span>
            <ArrowUpRight size={17} color="var(--accent)" />
          </button>
        </div>
      </div>
    </div>
  );
};
