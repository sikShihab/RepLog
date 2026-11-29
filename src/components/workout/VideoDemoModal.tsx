import { Sparkles } from "lucide-react";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ExerciseTemplate } from "@/types";

interface VideoDemoModalProps {
  exercise: ExerciseTemplate | null;
  visible: boolean;
  onClose: () => void;
}

export const VideoDemoModal = ({ exercise, visible, onClose }: VideoDemoModalProps) => {
  if (!visible || !exercise) {
    return null;
  }

  return (
    <div className="sl-modal-overlay" role="dialog" aria-modal="true" aria-label={exercise.name}>
      <div className="sl-modal-inner">
        <Card style={{ gap: 20 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16
            }}
          >
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
              <AppText variant="title" weight="bold">
                {exercise.name}
              </AppText>
              <AppText color="var(--text-muted)">{exercise.primaryMuscle}</AppText>
            </div>
            <Button label="Close" onPress={onClose} variant="ghost" compact />
          </div>

          <div
            style={{
              overflow: "hidden",
              borderRadius: 22,
              aspectRatio: "16 / 9",
              width: "100%",
              border: "1px solid var(--border)",
              backgroundColor: "var(--bg)"
            }}
          >
            <iframe
              title={`${exercise.name} demo`}
              src={`https://www.youtube.com/embed/${exercise.youtubeId}`}
              style={{ width: "100%", height: "100%", border: 0 }}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Sparkles size={18} color="var(--accent)" />
              <AppText variant="section" weight="bold">
                Coaching Tips
              </AppText>
            </div>
            {exercise.tips.map((tip) => (
              <div key={tip} style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                <div
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: 3,
                    marginTop: 9,
                    backgroundColor: "var(--accent)",
                    flexShrink: 0
                  }}
                />
                <AppText color="var(--text-muted)" style={{ flex: 1 }}>
                  {tip}
                </AppText>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
