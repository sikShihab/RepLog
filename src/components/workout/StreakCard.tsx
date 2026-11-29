import { Flame } from "lucide-react";

import { AppText } from "@/components/ui/AppText";

interface StreakCardProps {
  streak: number;
  weeklyCount: number;
  message?: string;
}

export const StreakCard = ({
  streak,
  weeklyCount,
  message = "Start today to build your streak"
}: StreakCardProps) => (
  <div
    className="sl-card"
    style={{
      justifyContent: "space-between",
      gap: 18,
      background:
        "linear-gradient(155deg, rgba(32, 29, 48, 0.94) 0%, var(--surface-default) 72%)",
      borderColor: "rgba(197, 180, 251, 0.25)"
    }}
  >
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <AppText
        variant="caption"
        weight="bold"
        color="var(--lavender)"
        style={{ textTransform: "uppercase", letterSpacing: "0.06em" }}
      >
        Training Streak
      </AppText>
      <div
        style={{
          width: 38,
          height: 38,
          borderRadius: 12,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "var(--lavender-soft)"
        }}
      >
        <Flame size={19} color="var(--lavender)" />
      </div>
    </div>

    <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
        <AppText
          weight="bold"
          className="poster-num"
          color="var(--accent)"
          style={{ fontSize: 60, lineHeight: "56px" }}
        >
          {streak}
        </AppText>
        <AppText variant="section" color="var(--text-muted)">
          {streak === 1 ? "day" : "days"}
        </AppText>
      </div>

      <div
        style={{
          padding: "6px 12px",
          borderRadius: 999,
          backgroundColor: "rgba(255,255,255,0.06)",
          border: "1px solid var(--border)"
        }}
      >
        <AppText variant="caption" weight="bold" className="mono-num">
          {weeklyCount} this week
        </AppText>
      </div>
    </div>

    <AppText variant="body" color="var(--text-muted)">
      {message}
    </AppText>
  </div>
);
