import { Flame } from "lucide-react";

import { AppText } from "@/components/ui/AppText";

interface StreakCardProps {
  streak: number;
  message?: string;
}

export const StreakCard = ({
  streak,
  message = "Start today to build your streak"
}: StreakCardProps) => (
  <div
    className="anim-streak"
    style={{
      borderRadius: 24,
      padding: 20,
      gap: 14,
      border: "1px solid var(--border)",
      position: "relative",
      overflow: "hidden",
      display: "flex",
      flexDirection: "column",
      background: "linear-gradient(180deg, rgba(34, 26, 17, 0.94) 0%, rgba(19, 18, 24, 0.96) 100%)",
      boxShadow: "0 18px 30px rgba(0, 0, 0, 0.28)"
    }}
  >
    <div className="sl-card__sheen" style={{ height: 76 }} aria-hidden="true" />
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <div
        style={{
          width: 42,
          height: 42,
          borderRadius: 21,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #FFB84D 0%, #FF7A18 100%)"
        }}
      >
        <Flame size={20} color="#FFFFFF" />
      </div>
      <AppText variant="caption" color="var(--text-muted)">
        STREAK
      </AppText>
    </div>

    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <AppText weight="bold" style={{ fontSize: 56, lineHeight: "60px" }}>
          {streak}
        </AppText>
        <AppText variant="label" color="var(--text-muted)">
          Day Streak
        </AppText>
      </div>
      <div
        style={{
          width: 86,
          height: 86,
          borderRadius: 43,
          backgroundColor: "rgba(255, 184, 77, 0.12)"
        }}
        aria-hidden="true"
      />
    </div>

    <AppText color="var(--text-muted)">{message}</AppText>
  </div>
);
