import { useId } from "react";

interface LiquidGaugeProps {
  ratio: number; // 0..1+
  size?: number;
  primaryColor?: string;
  secondaryColor?: string;
  label: string;
  sublabel?: string;
}

export const LiquidGauge = ({
  ratio,
  size = 156,
  primaryColor = "#38BDF8",
  secondaryColor = "#0284C7",
  label,
  sublabel
}: LiquidGaugeProps) => {
  const uid = useId().replace(/:/g, "");
  const clamped = Math.max(0, Math.min(1, ratio));
  // 0% -> y=104 (below circle), 100% -> y=-6 (full circle)
  const fillTopY = 104 - clamped * 110;

  return (
    <div
      className="sl-liquid-wrap"
      style={{ width: size, height: size }}
      aria-label={`${label} ${sublabel ?? ""}`.trim()}
    >
      <svg viewBox="0 0 120 120" width={size} height={size} style={{ display: "block" }}>
        <defs>
          <clipPath id={`clip-${uid}`}>
            <circle cx="60" cy="60" r="52" />
          </clipPath>
          <linearGradient id={`grad-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={primaryColor} stopOpacity="0.95" />
            <stop offset="100%" stopColor={secondaryColor} stopOpacity="0.92" />
          </linearGradient>
        </defs>

        {/* Outer metallic track */}
        <circle
          cx="60"
          cy="60"
          r="56"
          fill="#090B0F"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="2"
        />

        {/* Progress arc halo */}
        <circle
          cx="60"
          cy="60"
          r="56"
          fill="none"
          stroke={primaryColor}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={2 * Math.PI * 56}
          strokeDashoffset={2 * Math.PI * 56 * (1 - clamped)}
          transform="rotate(-90 60 60)"
          style={{
            transition: "stroke-dashoffset 0.55s cubic-bezier(0.16, 1, 0.3, 1)",
            filter: `drop-shadow(0 0 8px ${primaryColor}66)`
          }}
        />

        {/* Clipped animated liquid wave */}
        <g clipPath={`url(#clip-${uid})`}>
          <rect x="0" y="0" width="120" height="120" fill="#0B111A" />
          <g
            style={{
              transform: `translateY(${fillTopY}px)`,
              transition: "transform 0.65s cubic-bezier(0.16, 1, 0.3, 1)"
            }}
          >
            {/* Back secondary wave */}
            <path
              className="sl-wave-back"
              d="M -120 8 Q -90 0 -60 8 T 0 8 T 60 8 T 120 8 T 180 8 T 240 8 L 240 130 L -120 130 Z"
              fill={secondaryColor}
              opacity="0.45"
            />
            {/* Front luminous wave */}
            <path
              className="sl-wave-front"
              d="M -120 10 Q -90 18 -60 10 T 0 10 T 60 10 T 120 10 T 180 10 T 240 10 L 240 130 L -120 130 Z"
              fill={`url(#grad-${uid})`}
            />
          </g>
        </g>

        {/* Glass specular rim */}
        <circle
          cx="60"
          cy="60"
          r="52"
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="1"
        />
      </svg>

      <div className="sl-liquid-center">
        <span className="poster-num" style={{ fontSize: 28, lineHeight: "26px", color: "#FFFFFF" }}>
          {label}
        </span>
        {sublabel ? (
          <span
            className="mono-num"
            style={{ fontSize: 11, fontWeight: 700, color: "rgba(248, 250, 252, 0.84)" }}
          >
            {sublabel}
          </span>
        ) : null}
      </div>
    </div>
  );
};

interface GlowingActivityRingProps {
  ratio: number;
  secondaryRatio?: number;
  size?: number;
  strokeWidth?: number;
  primaryColor?: string;
  secondaryColor?: string;
  centerLabel: string;
  centerSublabel?: string;
}

export const GlowingActivityRing = ({
  ratio,
  secondaryRatio = 0,
  size = 132,
  strokeWidth = 13,
  primaryColor = "#D8F255",
  secondaryColor = "#C5B4FB",
  centerLabel,
  centerSublabel
}: GlowingActivityRingProps) => {
  const uid = useId().replace(/:/g, "");
  const r = (size - strokeWidth * 2) / 2;
  const circ = 2 * Math.PI * r;
  const clampedPrimary = Math.max(0, Math.min(1, ratio));
  const clampedSecondary = Math.max(0, Math.min(1 - clampedPrimary, secondaryRatio));
  const primaryDash = circ * clampedPrimary;
  const secondaryDash = circ * clampedSecondary;

  return (
    <div
      style={{
        position: "relative",
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={{ transform: "rotate(-90deg)", overflow: "visible" }}
      >
        <defs>
          <filter id={`ring-glow-${uid}`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={strokeWidth}
        />

        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={primaryColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${primaryDash} ${circ}`}
          filter={`url(#ring-glow-${uid})`}
          style={{ transition: "stroke-dasharray 0.55s cubic-bezier(0.16, 1, 0.3, 1)" }}
        />

        {secondaryDash > 0 ? (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={secondaryColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${secondaryDash} ${circ}`}
            strokeDashoffset={-primaryDash}
            filter={`url(#ring-glow-${uid})`}
            style={{ transition: "stroke-dasharray 0.55s cubic-bezier(0.16, 1, 0.3, 1)" }}
          />
        ) : null}
      </svg>

      <div
        style={{
          position: "absolute",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center"
        }}
      >
        <span className="poster-num" style={{ fontSize: 28, lineHeight: "26px", color: "#FFFFFF" }}>
          {centerLabel}
        </span>
        {centerSublabel ? (
          <span style={{ fontSize: 10, fontWeight: 700, color: "var(--text-muted)" }}>
            {centerSublabel}
          </span>
        ) : null}
      </div>
    </div>
  );
};
