import { AlertTriangle, BookOpen, CheckCircle2, ExternalLink, PlayCircle, Wind } from "lucide-react";
import { useEffect, useState } from "react";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { getExerciseFormGuide, MovementPattern } from "@/constants/exerciseGuides";
import { ExerciseTemplate } from "@/types";

interface VideoDemoModalProps {
  exercise: ExerciseTemplate | null;
  visible: boolean;
  onClose: () => void;
}

const MovementMotionFigure = ({ pattern }: { pattern: MovementPattern }) => {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = (now - start) / 1000;
      // Smooth sinusoidal cycle representing eccentric -> pause -> concentric
      const wave = 0.5 - 0.5 * Math.cos(elapsed * 2.1);
      setPhase(wave);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [pattern]);

  const phaseText =
    phase < 0.25 ? "Start / Reset" : phase < 0.72 ? "Controlled Tempo" : "Peak Contraction";

  return (
    <div
      style={{
        position: "relative",
        borderRadius: 18,
        padding: 16,
        background: "radial-gradient(circle at 50% 35%, rgba(216,242,85,0.12), #090B0F 72%)",
        border: "1px solid var(--border-strong)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8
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
        <AppText variant="caption" weight="bold" color="var(--accent)">
          Live Movement Path
        </AppText>
        <AppText variant="caption" color="var(--lavender)" className="mono-num">
          {phaseText}
        </AppText>
      </div>

      <svg viewBox="0 0 280 155" style={{ width: "100%", maxWidth: 320, height: 155 }}>
        {/* Floor reference */}
        <line x1="24" y1="138" x2="256" y2="138" stroke="rgba(255,255,255,0.14)" strokeWidth="2" />

        {pattern === "squat" ? (
          <>
            {/* Squat biomechanics */}
            {(() => {
              const drop = phase * 38;
              const hipY = 66 + drop;
              const kneeX = 152 + phase * 14;
              const kneeY = 100 + drop * 0.25;
              const shoulderY = 34 + drop * 0.92;
              const shoulderX = 132 - phase * 6;
              return (
                <g strokeLinecap="round" strokeLinejoin="round">
                  {/* Barbell */}
                  <line
                    x1={shoulderX - 34}
                    y1={shoulderY - 2}
                    x2={shoulderX + 34}
                    y2={shoulderY - 2}
                    stroke="#C5B4FB"
                    strokeWidth="4"
                  />
                  {/* Legs */}
                  <polyline
                    points={`136,136 ${kneeX},${kneeY} 124,${hipY}`}
                    fill="none"
                    stroke="#D8F255"
                    strokeWidth="6"
                  />
                  {/* Torso */}
                  <line
                    x1={124}
                    y1={hipY}
                    x2={shoulderX}
                    y2={shoulderY}
                    stroke="#F8FAFC"
                    strokeWidth="6"
                  />
                  {/* Head */}
                  <circle cx={shoulderX + 4} cy={shoulderY - 12} r="9" fill="#F8FAFC" />
                </g>
              );
            })()}
          </>
        ) : pattern === "hinge" ? (
          <>
            {/* Hip Hinge / RDL */}
            {(() => {
              const lean = phase * 42;
              const hipX = 128 - phase * 18;
              const shoulderX = 134 + lean;
              const shoulderY = 38 + phase * 32;
              const barY = 78 + phase * 32;
              return (
                <g strokeLinecap="round" strokeLinejoin="round">
                  <polyline
                    points={`134,136 138,100 ${hipX},74`}
                    fill="none"
                    stroke="#D8F255"
                    strokeWidth="6"
                  />
                  <line
                    x1={hipX}
                    y1={74}
                    x2={shoulderX}
                    y2={shoulderY}
                    stroke="#F8FAFC"
                    strokeWidth="6"
                  />
                  <line
                    x1={shoulderX}
                    y1={shoulderY + 4}
                    x2={shoulderX + 4}
                    y2={barY}
                    stroke="#94A3B8"
                    strokeWidth="4"
                  />
                  <circle cx={shoulderX + 4} cy={barY} r="9" fill="#C5B4FB" />
                  <circle cx={shoulderX + 10} cy={shoulderY - 10} r="9" fill="#F8FAFC" />
                </g>
              );
            })()}
          </>
        ) : pattern === "pull" ? (
          <>
            {/* Pull / Row path */}
            {(() => {
              const pull = phase * 34;
              const handX = 192 - pull;
              const elbowX = 160 - pull * 1.15;
              const elbowY = 66 + phase * 12;
              return (
                <g strokeLinecap="round" strokeLinejoin="round">
                  {/* Upright torso */}
                  <line x1="112" y1="136" x2="112" y2="50" stroke="#F8FAFC" strokeWidth="6" />
                  <circle cx="112" cy="36" r="9" fill="#F8FAFC" />
                  {/* Arm pulling toward ribs */}
                  <polyline
                    points={`112,56 ${elbowX},${elbowY} ${handX},56`}
                    fill="none"
                    stroke="#D8F255"
                    strokeWidth="5.5"
                  />
                  <circle cx={handX} cy={56} r="7" fill="#C5B4FB" />
                  <line
                    x1="218"
                    y1="56"
                    x2={handX + 7}
                    y2="56"
                    stroke="rgba(197,180,251,0.5)"
                    strokeDasharray="4 4"
                    strokeWidth="2"
                  />
                </g>
              );
            })()}
          </>
        ) : pattern === "curl" ? (
          <>
            {/* Curl elbow hinge */}
            {(() => {
              const angle = -0.35 + phase * 2.15; // radians from down to top
              const elbowX = 136;
              const elbowY = 82;
              const handX = elbowX + Math.cos(Math.PI / 2 - angle) * 42;
              const handY = elbowY + Math.sin(Math.PI / 2 - angle) * 42;
              return (
                <g strokeLinecap="round" strokeLinejoin="round">
                  <line x1="126" y1="136" x2="126" y2="44" stroke="#F8FAFC" strokeWidth="6" />
                  <circle cx="126" cy="30" r="9" fill="#F8FAFC" />
                  <line x1="126" y1="50" x2={elbowX} y2={elbowY} stroke="#94A3B8" strokeWidth="5.5" />
                  <line
                    x1={elbowX}
                    y1={elbowY}
                    x2={handX}
                    y2={handY}
                    stroke="#D8F255"
                    strokeWidth="6"
                  />
                  <circle cx={handX} cy={handY} r="8" fill="#C5B4FB" />
                </g>
              );
            })()}
          </>
        ) : pattern === "raise" ? (
          <>
            {/* Lateral Raise */}
            {(() => {
              const lift = phase * 50;
              return (
                <g strokeLinecap="round" strokeLinejoin="round">
                  <line x1="140" y1="136" x2="140" y2="48" stroke="#F8FAFC" strokeWidth="6" />
                  <circle cx="140" cy="34" r="9" fill="#F8FAFC" />
                  <line
                    x1="140"
                    y1="54"
                    x2={96 - phase * 14}
                    y2={104 - lift}
                    stroke="#D8F255"
                    strokeWidth="5.5"
                  />
                  <line
                    x1="140"
                    y1="54"
                    x2={184 + phase * 14}
                    y2={104 - lift}
                    stroke="#D8F255"
                    strokeWidth="5.5"
                  />
                  <circle cx={96 - phase * 14} cy={104 - lift} r="7" fill="#C5B4FB" />
                  <circle cx={184 + phase * 14} cy={104 - lift} r="7" fill="#C5B4FB" />
                </g>
              );
            })()}
          </>
        ) : (
          <>
            {/* Press (Bench / Overhead) */}
            {(() => {
              const press = phase * 42;
              return (
                <g strokeLinecap="round" strokeLinejoin="round">
                  <rect x="86" y="106" width="108" height="10" rx="4" fill="rgba(255,255,255,0.22)" />
                  <circle cx="102" cy="95" r="8" fill="#F8FAFC" />
                  <line x1="112" y1="98" x2="184" y2="98" stroke="#F8FAFC" strokeWidth="6" />
                  <line
                    x1="136"
                    y1="96"
                    x2="136"
                    y2={68 - press}
                    stroke="#D8F255"
                    strokeWidth="5.5"
                  />
                  <line
                    x1="104"
                    y1={68 - press}
                    x2="168"
                    y2={68 - press}
                    stroke="#C5B4FB"
                    strokeWidth="4.5"
                  />
                  <circle cx="104" cy={68 - press} r="6" fill="#C5B4FB" />
                  <circle cx="168" cy={68 - press} r="6" fill="#C5B4FB" />
                </g>
              );
            })()}
          </>
        )}
      </svg>
    </div>
  );
};

export const VideoDemoModal = ({ exercise, visible, onClose }: VideoDemoModalProps) => {
  const [tab, setTab] = useState<"guide" | "video">("guide");

  useEffect(() => {
    if (visible) {
      setTab("guide");
    }
  }, [visible, exercise?.id]);

  if (!visible || !exercise) {
    return null;
  }

  const guide = getExerciseFormGuide(exercise.id, exercise.primaryMuscle, exercise.name);
  const youtubeWatchUrl = `https://www.youtube.com/watch?v=${exercise.youtubeId}`;

  return (
    <div className="sl-modal-overlay" role="dialog" aria-modal="true" aria-label={exercise.name}>
      <div className="sl-modal-inner" style={{ maxWidth: 640 }}>
        <Card tone="raised" style={{ gap: 18, padding: 22 }}>
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: 16
            }}
          >
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
              <AppText variant="title" weight="bold">
                {exercise.name}
              </AppText>
              <AppText variant="caption" color="var(--text-muted)">
                {exercise.primaryMuscle} · {exercise.sets} sets × {exercise.reps} reps · Rest{" "}
                {exercise.restSeconds}s
              </AppText>
            </div>
            <Button label="Close" onPress={onClose} variant="ghost" compact />
          </div>

          <div className="sl-segmented" role="tablist" aria-label="Exercise demo view">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "guide"}
              onClick={() => setTab("guide")}
              className={`sl-segmented-btn ${tab === "guide" ? "sl-segmented-btn--active" : ""}`}
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6 }}
            >
              <BookOpen size={14} />
              <span>Form Guide</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "video"}
              onClick={() => setTab("video")}
              className={`sl-segmented-btn ${tab === "video" ? "sl-segmented-btn--active" : ""}`}
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6 }}
            >
              <PlayCircle size={14} />
              <span>Video Demo</span>
            </button>
          </div>

          {tab === "video" ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div
                style={{
                  overflow: "hidden",
                  borderRadius: 20,
                  aspectRatio: "16 / 9",
                  width: "100%",
                  border: "1px solid var(--border-strong)",
                  backgroundColor: "var(--bg)"
                }}
              >
                <iframe
                  title={`${exercise.name} demo`}
                  src={`https://www.youtube-nocookie.com/embed/${exercise.youtubeId}?rel=0`}
                  style={{ width: "100%", height: "100%", border: 0 }}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <AppText variant="caption" color="var(--text-muted)">
                  If video playback is blocked on your network, switch to Form Guide or open on YouTube.
                </AppText>
                <a
                  href={youtubeWatchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sl-filter-chip"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    textDecoration: "none",
                    color: "var(--accent)"
                  }}
                >
                  <span>Watch on YouTube</span>
                  <ExternalLink size={13} />
                </a>
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <MovementMotionFigure pattern={guide.pattern} />

              <div className="grid-stats-2">
                <div
                  style={{
                    padding: 12,
                    borderRadius: 14,
                    backgroundColor: "var(--surface-interactive)",
                    border: "1px solid var(--border)"
                  }}
                >
                  <AppText variant="caption" color="var(--text-faint)">
                    Recommended Tempo
                  </AppText>
                  <AppText variant="label" weight="bold" color="var(--accent)" className="mono-num">
                    {guide.tempo}
                  </AppText>
                </div>
                <div
                  style={{
                    padding: 12,
                    borderRadius: 14,
                    backgroundColor: "var(--surface-interactive)",
                    border: "1px solid var(--border)"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Wind size={13} color="var(--lavender)" />
                    <AppText variant="caption" color="var(--text-faint)">
                      Breathing Cue
                    </AppText>
                  </div>
                  <AppText variant="caption" color="var(--text)">
                    {guide.breathing}
                  </AppText>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <AppText variant="section" weight="bold">
                  Step-by-Step Setup &amp; Execution
                </AppText>
                {[...guide.setup, ...guide.execution].map((step, idx) => (
                  <div key={step} style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                    <span
                      className="mono-num"
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        color: "var(--accent)",
                        marginTop: 2,
                        flexShrink: 0
                      }}
                    >
                      0{idx + 1}.
                    </span>
                    <AppText variant="label" color="var(--text-muted)">
                      {step}
                    </AppText>
                  </div>
                ))}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <CheckCircle2 size={15} color="var(--accent)" />
                  <AppText variant="label" weight="bold">
                    Coaching Keys
                  </AppText>
                </div>
                {exercise.tips.map((tip) => (
                  <AppText key={tip} variant="caption" color="var(--text-muted)">
                    • {tip}
                  </AppText>
                ))}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <AlertTriangle size={15} color="var(--warning)" />
                  <AppText variant="label" weight="bold" color="var(--warning)">
                    Avoid These Mistakes
                  </AppText>
                </div>
                {guide.mistakes.map((mistake) => (
                  <AppText key={mistake} variant="caption" color="var(--text-muted)">
                    • {mistake}
                  </AppText>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
