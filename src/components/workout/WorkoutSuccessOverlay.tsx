import { Check, Sparkles } from "lucide-react";

import { AppText } from "@/components/ui/AppText";

interface WorkoutSuccessOverlayProps {
  visible: boolean;
}

export const WorkoutSuccessOverlay = ({ visible }: WorkoutSuccessOverlayProps) => {
  if (!visible) {
    return null;
  }

  return (
    <div className="sl-modal-overlay" role="status" aria-live="polite">
      <div
        style={{
          position: "relative",
          width: "100%",
          maxWidth: 420,
          display: "flex",
          alignItems: "center",
          justifyContent: "center"
        }}
      >
        <div
          style={{
            position: "absolute",
            width: 260,
            height: 260,
            borderRadius: 130,
            backgroundColor: "rgba(216, 242, 85, 0.14)"
          }}
          aria-hidden="true"
        />
        <div style={{ position: "absolute", top: -24, left: "20%" }} aria-hidden="true">
          <Sparkles size={22} color="var(--accent)" />
        </div>
        <div style={{ position: "absolute", top: -30, right: "20%" }} aria-hidden="true">
          <Sparkles size={22} color="var(--lavender)" />
        </div>

        <div
          className="sl-card sl-card--raised"
          style={{
            position: "relative",
            width: "100%",
            padding: 32,
            alignItems: "center",
            gap: 20,
            textAlign: "center",
            borderColor: "rgba(216, 242, 85, 0.35)"
          }}
        >
          <div
            style={{
              width: 88,
              height: 88,
              borderRadius: 44,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "var(--accent)"
            }}
          >
            <Check size={38} color="var(--ink-dark)" strokeWidth={2.8} />
          </div>
          <AppText variant="title" weight="bold">
            Workout Completed
          </AppText>
          <AppText color="var(--text-muted)">
            Your session has been saved to your SetLog cloud history and your streak is updated.
          </AppText>
        </div>
      </div>
    </div>
  );
};
