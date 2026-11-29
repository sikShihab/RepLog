import { Calendar, CheckCheck, Dumbbell, ShieldCheck, TrendingUp } from "lucide-react";
import { useState } from "react";

import { BrandLockup } from "@/components/branding/BrandLockup";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { storeSlides } from "@/constants/copy";
import { heroBannerSrc, splitStudioMedia } from "@/constants/media";
import { useApp } from "@/hooks/useApp";

const slideIconMap = {
  "barbell-outline": Dumbbell,
  "calendar-outline": Calendar,
  "checkmark-done-outline": CheckCheck,
  "trending-up-outline": TrendingUp
} as const;

const GoogleMark = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#0D0E12"
      d="M21.35 11.1h-9.17v2.98h5.27c-.23 1.24-.93 2.29-1.98 3v2.49h3.2c1.87-1.72 2.95-4.26 2.95-7.27 0-.62-.06-1.22-.17-1.8z"
    />
    <path
      fill="#0D0E12"
      d="M12.18 22c2.67 0 4.91-.88 6.55-2.43l-3.2-2.49c-.89.6-2.02.95-3.35.95-2.58 0-4.77-1.74-5.55-4.08H3.33v2.57C4.96 19.77 8.31 22 12.18 22z"
    />
    <path
      fill="#0D0E12"
      d="M6.63 13.95c-.2-.6-.31-1.24-.31-1.9s.11-1.3.31-1.9V7.58H3.33A9.97 9.97 0 0 0 2.2 12.05c0 1.61.39 3.13 1.13 4.47l3.3-2.57z"
    />
    <path
      fill="#0D0E12"
      d="M12.18 6.07c1.45 0 2.75.5 3.78 1.48l2.83-2.83C17.08 3.12 14.84 2.1 12.18 2.1 8.31 2.1 4.96 4.33 3.33 7.58l3.3 2.57c.78-2.34 2.97-4.08 5.55-4.08z"
    />
  </svg>
);

export const WelcomePage = () => {
  const { signInWithGoogle } = useApp();
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    try {
      setSubmitting(true);
      await signInWithGoogle();
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : "Could not sign in with Google. Please try again.";
      setErrorMsg(msg.includes("popup-closed") ? "Sign-in popup was closed before completing." : msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="app-shell">
      <main className="app-main" style={{ justifyContent: "center" }}>
        <Screen variant="public" className="anim-entry">
          <div className="grid-welcome">
            <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
              <BrandLockup
                subtitle="Track Every Rep"
                caption="Dark-studio strength tracking with structured splits, instant rest timers, and cloud-synced history."
              />

              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {["Push", "Pull", "Legs", "Full Body"].map((split) => (
                  <span
                    key={split}
                    style={{
                      padding: "6px 14px",
                      borderRadius: 999,
                      border: "1px solid var(--border-strong)",
                      backgroundColor: "var(--surface-default)",
                      fontSize: 12,
                      fontWeight: 600,
                      color: "var(--text-muted)"
                    }}
                  >
                    {split}
                  </span>
                ))}
              </div>

              {errorMsg ? (
                <div
                  role="alert"
                  style={{
                    padding: "12px 16px",
                    borderRadius: 14,
                    backgroundColor: "var(--danger-soft)",
                    border: "1px solid rgba(248, 113, 113, 0.35)"
                  }}
                >
                  <AppText variant="label" color="var(--danger)">
                    {errorMsg}
                  </AppText>
                </div>
              ) : null}

              <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 400 }}>
                <Button
                  label={submitting ? "Connecting Google..." : "Continue with Google"}
                  onPress={handleGoogleLogin}
                  disabled={submitting}
                  icon={<GoogleMark />}
                />
                <div style={{ display: "flex", alignItems: "center", gap: 8, paddingLeft: 4 }}>
                  <ShieldCheck size={15} color="var(--accent)" />
                  <AppText variant="caption" color="var(--text-faint)">
                    Your workouts, PRs, and profile sync securely to your account.
                  </AppText>
                </div>
              </div>

              <div className="grid-2" style={{ gap: 12 }}>
                {storeSlides.slice(0, 2).map((slide) => {
                  const Icon = slideIconMap[slide.icon];
                  return (
                    <Card key={slide.title} style={{ gap: 10, padding: 16 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 10,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            backgroundColor: "var(--accent-soft)"
                          }}
                        >
                          <Icon size={16} color="var(--accent)" />
                        </div>
                        <AppText variant="label" weight="bold">
                          {slide.title}
                        </AppText>
                      </div>
                      <AppText variant="caption" color="var(--text-muted)">
                        {slide.body}
                      </AppText>
                    </Card>
                  );
                })}
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div
                className="sl-studio-hero"
                style={{
                  minHeight: 270,
                  padding: 24,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between"
                }}
              >
                <img
                  src={heroBannerSrc}
                  alt="SetLog studio athlete"
                  referrerPolicy="no-referrer"
                  className="sl-studio-hero-img"
                />
                <div className="sl-studio-hero-scrim" />
                <div style={{ position: "relative", zIndex: 2 }}>
                  <span
                    style={{
                      display: "inline-block",
                      padding: "4px 12px",
                      borderRadius: 999,
                      backgroundColor: "var(--accent)",
                      color: "var(--ink-dark)",
                      fontSize: 11,
                      fontWeight: 800,
                      letterSpacing: "0.06em"
                    }}
                  >
                    TODAY&apos;S WORKOUT
                  </span>
                </div>
                <div style={{ position: "relative", zIndex: 2, display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                    <span className="poster-num" style={{ fontSize: 64, lineHeight: "56px", color: "#FFFFFF" }}>
                      45
                    </span>
                    <span className="poster-num" style={{ fontSize: 24, color: "var(--accent)" }}>
                      MIN
                    </span>
                  </div>
                  <AppText variant="title" weight="bold">
                    Push &amp; Upper Strength
                  </AppText>
                  <AppText variant="caption" color="var(--text-muted)">
                    Bench Press · Incline DB · Shoulder Press · Lateral Raise
                  </AppText>
                </div>
              </div>

              <div className="grid-stats-2">
                <div
                  className="sl-card sl-card--volt"
                  style={{ padding: 18, gap: 10, justifyContent: "space-between" }}
                >
                  <AppText variant="caption" weight="bold" color="rgba(13,14,18,0.7)">
                    DAILY BURN
                  </AppText>
                  <AppText className="poster-num" style={{ fontSize: 42, lineHeight: "40px" }} color="var(--ink-dark)">
                    538 KCAL
                  </AppText>
                  <AppText variant="caption" weight="bold" color="rgba(13,14,18,0.8)">
                    Smart Ring &amp; Volume Sync
                  </AppText>
                </div>

                <div
                  className="sl-card sl-card--lavender"
                  style={{ padding: 18, gap: 10, justifyContent: "space-between", overflow: "hidden" }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <AppText variant="caption" weight="bold" color="rgba(13,14,18,0.72)">
                      SPLIT LIBRARY
                    </AppText>
                    <img
                      src={splitStudioMedia.Push}
                      alt="Push split"
                      referrerPolicy="no-referrer"
                      style={{ width: 34, height: 34, borderRadius: 10, objectFit: "cover" }}
                    />
                  </div>
                  <AppText variant="title" weight="bold" color="var(--ink-dark)">
                    4 Splits Ready
                  </AppText>
                  <AppText variant="caption" weight="bold" color="rgba(13,14,18,0.75)">
                    Guided sets, form videos &amp; PRs
                  </AppText>
                </div>
              </div>
            </div>
          </div>
        </Screen>
      </main>
    </div>
  );
};
