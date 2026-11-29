import { Volume2, VolumeX } from "lucide-react";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";

interface RestTimerModalProps {
  visible: boolean;
  seconds: number;
  totalSeconds: number;
  muted: boolean;
  onToggleMute: () => void;
  nextExerciseLabel?: string | null;
  onSkip: () => void;
  onAdjustTime: (delta: number) => void;
}

export const RestTimerModal = ({
  visible,
  seconds,
  totalSeconds,
  muted,
  onToggleMute,
  nextExerciseLabel,
  onSkip,
  onAdjustTime
}: RestTimerModalProps) => {
  if (!visible) {
    return null;
  }

  const radius = 98;
  const circumference = 2 * Math.PI * radius;
  const ratio = totalSeconds > 0 ? Math.max(0, Math.min(1, seconds / totalSeconds)) : 0;
  const dashOffset = circumference * (1 - ratio);

  return (
    <div className="sl-modal-overlay" role="dialog" aria-modal="true" aria-label="Rest timer">
      <div
        className="sl-modal-inner sl-card sl-card--raised"
        style={{
          padding: "28px 24px",
          gap: 24,
          alignItems: "center",
          textAlign: "center",
          borderColor: "rgba(216, 242, 85, 0.25)",
          background: "linear-gradient(180deg, #171920 0%, #0E1015 100%)"
        }}
      >
        <div
          style={{
            width: "100%",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center"
          }}
        >
          <AppText
            variant="caption"
            weight="bold"
            color="var(--accent)"
            style={{ textTransform: "uppercase", letterSpacing: "0.08em" }}
          >
            Rest Recovery
          </AppText>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? "Unmute timer chime" : "Mute timer chime"}
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px solid var(--border)",
              color: "var(--text-muted)"
            }}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
        </div>

        <div
          style={{
            position: "relative",
            width: 228,
            height: 228,
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}
        >
          <svg
            width="228"
            height="228"
            viewBox="0 0 228 228"
            style={{ position: "absolute", inset: 0, transform: "rotate(-90deg)" }}
            aria-hidden="true"
          >
            <circle
              cx="114"
              cy="114"
              r={radius}
              fill="none"
              stroke="rgba(255, 255, 255, 0.08)"
              strokeWidth="8"
            />
            <circle
              cx="114"
              cy="114"
              r={radius}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: "stroke-dashoffset 0.35s linear" }}
            />
          </svg>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
            <AppText
              weight="bold"
              color="var(--accent)"
              className="poster-num"
              style={{ fontSize: 84, lineHeight: "82px" }}
            >
              {seconds}
            </AppText>
            <AppText variant="caption" color="var(--text-muted)">
              seconds remaining
            </AppText>
          </div>
        </div>

        {nextExerciseLabel ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <AppText variant="caption" color="var(--text-faint)">
              Up next
            </AppText>
            <AppText variant="section" weight="bold">
              {nextExerciseLabel}
            </AppText>
          </div>
        ) : null}

        <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Button label="-10s" onPress={() => onAdjustTime(-10)} variant="ghost" />
            <Button label="+15s" onPress={() => onAdjustTime(15)} variant="ghost" />
          </div>
          <Button label="Skip Rest" onPress={onSkip} variant="secondary" />
        </div>
      </div>
    </div>
  );
};
