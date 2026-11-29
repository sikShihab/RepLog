import { ReactNode } from "react";

import { AppText } from "@/components/ui/AppText";

interface StatChipProps {
  label: string;
  value: string;
  icon?: ReactNode;
  tone?: "accent" | "warning" | "success";
}

const toneBackgrounds = {
  accent: "linear-gradient(180deg, rgba(24, 30, 44, 0.98) 0%, rgba(14, 18, 28, 0.96) 100%)",
  warning: "linear-gradient(180deg, rgba(55, 35, 20, 0.92) 0%, rgba(24, 18, 14, 0.96) 100%)",
  success: "linear-gradient(180deg, rgba(19, 39, 28, 0.92) 0%, rgba(14, 21, 18, 0.96) 100%)"
};

export const StatChip = ({ label, value, icon, tone = "accent" }: StatChipProps) => (
  <div
    style={{
      flex: 1,
      minHeight: 156,
      borderRadius: 22,
      border: "1px solid var(--border)",
      padding: 20,
      gap: 20,
      position: "relative",
      overflow: "hidden",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      background: toneBackgrounds[tone],
      boxShadow: "0 18px 30px rgba(0, 0, 0, 0.28)"
    }}
  >
    <div className="sl-card__sheen" style={{ height: 80 }} aria-hidden="true" />
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div
        style={{
          width: 46,
          height: 46,
          borderRadius: 23,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "rgba(255,255,255,0.08)"
        }}
      >
        {icon}
      </div>
      <AppText variant="caption" color="var(--text-muted)">
        {label}
      </AppText>
    </div>
    <AppText variant="display" weight="bold">
      {value}
    </AppText>
  </div>
);
