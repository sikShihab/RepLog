import { AlertTriangle, Camera, CheckCircle2, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FormAnalysisResult } from "@/types";
import { audioCoach } from "@/utils/audioCoach";
import { hapticPresets } from "@/utils/haptics";

interface AiFormCameraModalProps {
  visible: boolean;
  exerciseName: string;
  targetReps: string;
  onApplyReps: (reps: number) => void;
  onClose: () => void;
}

export const AiFormCameraModal = ({
  visible,
  exerciseName,
  targetReps,
  onApplyReps,
  onClose
}: AiFormCameraModalProps) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const motionCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevLumaRef = useRef<Float32Array | null>(null);
  const repPhaseRef = useRef<"top" | "bottom">("top");
  const lastRepTsRef = useRef(0);
  const smoothYRef = useRef(0.5);

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [repCount, setRepCount] = useState(0);
  const [motionPct, setMotionPct] = useState(50);
  const [checkingForm, setCheckingForm] = useState(false);
  const [formResult, setFormResult] = useState<FormAnalysisResult | null>(null);
  const [autoCoachActive, setAutoCoachActive] = useState(true);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    if (!visible) {
      stopCamera();
      return;
    }

    setRepCount(0);
    setFormResult(null);
    setCameraError(null);
    prevLumaRef.current = null;
    repPhaseRef.current = "top";

    let canceled = false;
    const init = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError("Camera access is unavailable in this browser.");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "user" }, width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false
        });
        if (canceled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch {
        setCameraError(
          "Could not start camera. Allow camera access or use +1 Rep to calibrate manually."
        );
      }
    };

    void init();
    return () => {
      canceled = true;
      stopCamera();
    };
  }, [visible]);

  // Real-time optical flow / vertical motion centroid rep counter
  useEffect(() => {
    if (!visible || cameraError) return;

    const w = 64;
    const h = 48;
    const interval = window.setInterval(() => {
      const video = videoRef.current;
      if (!video || video.readyState < 2 || !video.videoWidth) return;

      let canvas = motionCanvasRef.current;
      if (!canvas) {
        canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        motionCanvasRef.current = canvas;
      }
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, w, h);
      const pixels = ctx.getImageData(0, 0, w, h).data;
      const luma = new Float32Array(w * h);
      for (let i = 0; i < w * h; i += 1) {
        const p = i * 4;
        luma[i] = pixels[p] * 0.299 + pixels[p + 1] * 0.587 + pixels[p + 2] * 0.114;
      }

      const prev = prevLumaRef.current;
      prevLumaRef.current = luma;
      if (!prev) return;

      let weightedY = 0;
      let totalDiff = 0;
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const idx = y * w + x;
          const diff = Math.abs(luma[idx] - prev[idx]);
          if (diff > 20) {
            weightedY += (y / h) * diff;
            totalDiff += diff;
          }
        }
      }

      if (totalDiff > 2800) {
        const rawY = weightedY / totalDiff;
        smoothYRef.current = smoothYRef.current * 0.68 + rawY * 0.32;
        const pct = Math.round(smoothYRef.current * 100);
        setMotionPct(pct);

        const now = Date.now();
        if (repPhaseRef.current === "top" && smoothYRef.current > 0.57) {
          repPhaseRef.current = "bottom";
        } else if (
          repPhaseRef.current === "bottom" &&
          smoothYRef.current < 0.43 &&
          now - lastRepTsRef.current > 950
        ) {
          repPhaseRef.current = "top";
          lastRepTsRef.current = now;
          setRepCount((prevCount) => {
            const next = prevCount + 1;
            hapticPresets.tap();
            audioCoach.speakCoach(`${next}`);
            return next;
          });
        }
      }
    }, 110);

    return () => window.clearInterval(interval);
  }, [visible, cameraError]);

  const runPostureCheck = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || checkingForm) return;

    setCheckingForm(true);
    try {
      const scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.78);

      const res = await fetch("/api/analyze-form", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: dataUrl,
          mimeType: "image/jpeg",
          exerciseName
        })
      });
      const payload = (await res.json()) as FormAnalysisResult & { error?: string };
      if (!res.ok) {
        throw new Error(payload.error || "Form check failed");
      }

      setFormResult(payload);
      if (payload.postureStatus === "warning") {
        hapticPresets.formWarning();
        audioCoach.speakCoach(`Posture alert. ${payload.correction}`);
      } else {
        audioCoach.speakCoach(payload.cue);
      }
    } catch {
      // Keep session moving silently on transient network error
    } finally {
      setCheckingForm(false);
    }
  };

  useEffect(() => {
    if (!visible || !autoCoachActive || cameraError) return;
    const timer = window.setInterval(() => {
      void runPostureCheck();
    }, 8500);
    return () => window.clearInterval(timer);
  }, [visible, autoCoachActive, cameraError, exerciseName]);

  if (!visible) return null;

  return (
    <div
      className="sl-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="AI Rep and Form Camera"
    >
      <div className="sl-modal-inner" style={{ maxWidth: 640 }}>
        <Card tone="raised" style={{ padding: 20, gap: 16 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  backgroundColor: "var(--accent)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center"
                }}
              >
                <Camera size={18} color="var(--ink-dark)" />
              </div>
              <div>
                <AppText variant="section" weight="bold">
                  AI Rep &amp; Form Counter
                </AppText>
                <AppText variant="caption" color="var(--text-muted)">
                  {exerciseName} · Target {targetReps} reps
                </AppText>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI Form Camera"
              style={{
                width: 36,
                height: 36,
                borderRadius: 999,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "rgba(255,255,255,0.06)"
              }}
            >
              <X size={18} color="var(--text-muted)" />
            </button>
          </div>

          <div
            style={{
              position: "relative",
              borderRadius: 18,
              overflow: "hidden",
              border: `2px solid ${
                formResult?.postureStatus === "warning" ? "var(--warning)" : "var(--accent)"
              }`,
              backgroundColor: "#040507",
              minHeight: 260
            }}
          >
            {cameraError ? (
              <div
                style={{
                  padding: 28,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 10,
                  minHeight: 260,
                  textAlign: "center"
                }}
              >
                <AppText color="var(--warning)" weight="bold">
                  {cameraError}
                </AppText>
                <AppText variant="caption" color="var(--text-muted)">
                  You can still tap +1 Rep below to test rep voice cues &amp; apply reps to your set.
                </AppText>
              </div>
            ) : (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{
                  width: "100%",
                  maxHeight: 330,
                  objectFit: "cover",
                  display: "block",
                  transform: "scaleX(-1)"
                }}
              />
            )}

            {/* Giant rep counter overlay */}
            <div
              style={{
                position: "absolute",
                top: 12,
                left: 12,
                padding: "8px 14px",
                borderRadius: 14,
                backgroundColor: "rgba(6, 7, 9, 0.86)",
                border: "1px solid var(--border-strong)"
              }}
            >
              <AppText variant="caption" color="var(--text-faint)" style={{ fontSize: 10 }}>
                AUTO REPS
              </AppText>
              <div className="poster-num" style={{ fontSize: 44, lineHeight: "40px", color: "var(--accent)" }}>
                {repCount}
              </div>
            </div>

            {/* Motion depth indicator */}
            <div
              style={{
                position: "absolute",
                top: 12,
                right: 12,
                padding: "8px 12px",
                borderRadius: 14,
                backgroundColor: "rgba(6, 7, 9, 0.86)",
                border: "1px solid var(--border-strong)",
                textAlign: "right"
              }}
            >
              <AppText variant="caption" color="var(--text-faint)" style={{ fontSize: 10 }}>
                ROM DEPTH
              </AppText>
              <AppText variant="label" weight="bold" color="var(--lavender)" className="mono-num">
                {motionPct}%
              </AppText>
            </div>
          </div>

          {/* Posture Check Feedback */}
          {formResult ? (
            <div
              style={{
                padding: "12px 14px",
                borderRadius: 14,
                backgroundColor:
                  formResult.postureStatus === "warning"
                    ? "var(--warning-soft)"
                    : "var(--success-soft)",
                border: `1px solid ${
                  formResult.postureStatus === "warning"
                    ? "rgba(251, 191, 36, 0.4)"
                    : "rgba(74, 222, 128, 0.35)"
                }`,
                display: "flex",
                alignItems: "flex-start",
                gap: 10
              }}
            >
              {formResult.postureStatus === "warning" ? (
                <AlertTriangle size={18} color="var(--warning)" style={{ flexShrink: 0, marginTop: 2 }} />
              ) : (
                <CheckCircle2 size={18} color="var(--success)" style={{ flexShrink: 0, marginTop: 2 }} />
              )}
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                  <AppText
                    variant="label"
                    weight="bold"
                    color={formResult.postureStatus === "warning" ? "var(--warning)" : "var(--success)"}
                  >
                    {formResult.postureStatus === "warning"
                      ? "Posture Warning"
                      : "Strong Alignment"}
                  </AppText>
                  <AppText variant="caption" weight="bold" className="mono-num">
                    Form {formResult.formScore}/100
                  </AppText>
                </div>
                <AppText variant="caption" color="var(--text)">
                  {formResult.postureStatus === "warning" ? formResult.correction : formResult.cue}
                </AppText>
              </div>
            </div>
          ) : (
            <AppText variant="caption" color="var(--text-muted)">
              Step back so your shoulders &amp; hips are visible. Vertical concentric motion auto-counts
              reps and Gemini Vision scans posture every 8.5s.
            </AppText>
          )}

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button
              label={checkingForm ? "Scanning Form..." : "Check Posture Now"}
              onPress={runPostureCheck}
              disabled={checkingForm || Boolean(cameraError)}
              variant="secondary"
              compact
              icon={<Sparkles size={14} color="var(--ink-dark)" />}
            />
            <Button
              label="+1 Rep"
              onPress={() => {
                setRepCount((c) => {
                  const n = c + 1;
                  hapticPresets.tap();
                  audioCoach.speakCoach(`${n}`);
                  return n;
                });
              }}
              variant="ghost"
              compact
            />
            <button
              type="button"
              onClick={() => setAutoCoachActive((a) => !a)}
              className={`sl-filter-chip ${autoCoachActive ? "sl-filter-chip--active" : ""}`}
            >
              {autoCoachActive ? "Auto Posture Scan: ON" : "Auto Scan: OFF"}
            </button>
          </div>

          <div className="grid-stats-2">
            <Button
              label={`Apply ${repCount} Reps to Set`}
              onPress={() => {
                onApplyReps(Math.max(1, repCount));
                onClose();
              }}
            />
            <Button label="Close" onPress={onClose} variant="ghost" />
          </div>
        </Card>
      </div>
    </div>
  );
};
