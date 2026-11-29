import { ReactNode } from "react";

import { AppText } from "@/components/ui/AppText";

interface StatChipProps {
  label: string;
  value: string;
  subtitle?: string;
  icon?: ReactNode;
  tone?: "accent" | "lavender" | "warning" | "success";
}

const toneIconBg = {
  accent: "var(--accent-soft)",
  lavender: "var(--lavender-soft)",
  warning: "var(--warning-soft)",
  success: "var(--success-soft)"
};

export const StatChip = ({
  label,
  value,
  subtitle,
  icon,
  tone = "accent"
}: StatChipProps) => (
  <div
    className="sl-card"
    style={{
      gap: 14,
      justifyContent: "space-between"
    }}
  >
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
      <AppText variant="caption" color="var(--text-muted)">
        {label}
      </AppText>
      {icon ? (
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 12,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: toneIconBg[tone]
          }}
        >
          {icon}
        </div>
      ) : null}
    </div>
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <AppText variant="display" weight="bold" className="mono-num">
        {value}
      </AppText>
      {subtitle ? (
        <AppText variant="caption" color="var(--text-faint)">
          {subtitle}
        </AppText>
      ) : null}
    </div>
  </div>
);
