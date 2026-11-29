import { Timer } from "lucide-react";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";

interface RestTimerModalProps {
  visible: boolean;
  seconds: number;
  nextExerciseLabel?: string | null;
  onSkip: () => void;
  onAddTime: () => void;
}

export const RestTimerModal = ({
  visible,
  seconds,
  nextExerciseLabel,
  onSkip,
  onAddTime
}: RestTimerModalProps) => {
  if (!visible) {
    return null;
  }

  return (
    <div className="sl-modal-overlay" role="dialog" aria-modal="true" aria-label="Rest timer">
      <div
        className="sl-modal-inner"
        style={{
          borderRadius: 24,
          padding: "32px 20px",
          minHeight: "min(680px, 90dvh)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          border: "1px solid var(--border)",
          position: "relative",
          overflow: "hidden",
          background: "linear-gradient(180deg, var(--bg-top) 0%, var(--bg-bottom) 100%)"
        }}
      >
        <div
          className="halo-orb"
          style={{ top: -120, left: -40, width: 320, height: 320 }}
          aria-hidden="true"
        />

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 80,
              height: 80,
              borderRadius: 40,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px solid var(--border)",
              background: "linear-gradient(135deg, rgba(56, 189, 248, 0.22), rgba(59, 130, 246, 0.12))"
            }}
          >
            <Timer size={30} color="var(--accent)" />
          </div>
          <AppText variant="display" weight="bold" style={{ textAlign: "center" }}>
            Rest
          </AppText>
          <AppText color="var(--text-muted)" style={{ textAlign: "center" }}>
            Reset, breathe, and get ready for the next clean set.
          </AppText>
          {nextExerciseLabel ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 6,
                padding: "14px 20px",
                borderRadius: 22,
                border: "1px solid var(--border)",
                background: "linear-gradient(180deg, rgba(31, 35, 49, 0.98), rgba(20, 23, 34, 0.96))"
              }}
            >
              <AppText variant="caption" weight="bold" color="var(--accent)">
                NEXT UP
              </AppText>
              <AppText weight="bold">{nextExerciseLabel}</AppText>
            </div>
          ) : null}
        </div>

        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            position: "relative",
            padding: "24px 0"
          }}
        >
          <div
            className="anim-breathe-glow"
            style={{
              position: "absolute",
              width: 280,
              height: 280,
              borderRadius: 140,
              backgroundColor: "var(--accent-soft)"
            }}
            aria-hidden="true"
          />
          <div
            className="anim-breathe"
            style={{
              width: 236,
              height: 236,
              borderRadius: 118,
              padding: 1,
              backgroundColor: "var(--accent-glow)",
              display: "flex"
            }}
          >
            <div
              style={{
                flex: 1,
                borderRadius: 117,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid var(--border)",
                background: "linear-gradient(180deg, rgba(31, 35, 49, 0.98), rgba(20, 23, 34, 0.96))"
              }}
            >
              <AppText
                weight="bold"
                style={{ fontSize: 82, lineHeight: "88px", letterSpacing: -1 }}
              >
                {seconds}
              </AppText>
              <AppText variant="label" color="var(--text-muted)">
                seconds
              </AppText>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Button label="+10 Seconds" onPress={onAddTime} variant="secondary" />
          <Button label="Skip Rest" onPress={onSkip} variant="ghost" />
        </div>
      </div>
    </div>
  );
};
