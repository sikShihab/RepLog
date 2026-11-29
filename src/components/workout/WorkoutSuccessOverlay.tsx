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
          className="anim-breathe-glow"
          style={{
            position: "absolute",
            width: 280,
            height: 280,
            borderRadius: 140,
            backgroundColor: "rgba(104, 240, 143, 0.16)"
          }}
          aria-hidden="true"
        />
        <div
          className="anim-sparkle"
          style={{ position: "absolute", top: -24, left: "20%" }}
          aria-hidden="true"
        >
          <Sparkles size={22} color="var(--warning)" />
        </div>
        <div
          className="anim-sparkle"
          style={{ position: "absolute", top: -30, right: "20%", animationDelay: "0.35s" }}
          aria-hidden="true"
        >
          <Sparkles size={22} color="var(--accent)" />
        </div>

        <div
          className="anim-streak"
          style={{
            position: "relative",
            width: "100%",
            borderRadius: 24,
            backgroundColor: "var(--surface-top)",
            border: "1px solid var(--border)",
            padding: 32,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 20,
            textAlign: "center"
          }}
        >
          <div
            style={{
              width: 92,
              height: 92,
              borderRadius: 46,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "linear-gradient(135deg, rgba(104, 240, 143, 0.16), rgba(53, 214, 255, 0.12))"
            }}
          >
            <Check size={36} color="var(--success)" />
          </div>
          <AppText variant="title" weight="bold">
            Workout Completed
          </AppText>
          <AppText color="var(--text-muted)">
            You showed up, logged the work, and moved the streak forward. Consistency wins.
          </AppText>
        </div>
      </div>
    </div>
  );
};
