import { useState } from "react";

import { AppText } from "@/components/ui/AppText";
import { brandLogoSrc } from "@/constants/media";

interface BrandLockupProps {
  subtitle?: string;
  caption?: string;
  compact?: boolean;
  center?: boolean;
}

export const BrandLockup = ({
  subtitle = "Track Every Rep",
  caption = "Never lose your progress.",
  compact = false,
  center = false
}: BrandLockupProps) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: center ? "column" : "row",
        alignItems: "center",
        gap: compact ? 16 : 20,
        textAlign: center ? "center" : "left"
      }}
    >
      <div
        style={{
          width: compact ? 64 : 84,
          height: compact ? 64 : 84,
          borderRadius: compact ? 18 : 22,
          backgroundColor: "#0D0E12",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          border: "1px solid rgba(216, 242, 85, 0.32)",
          boxShadow: "0 18px 34px rgba(0, 0, 0, 0.45)",
          overflow: "hidden",
          flexShrink: 0
        }}
      >
        {!imgFailed ? (
          <img
            src={brandLogoSrc}
            alt="SetLog Logo"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover"
            }}
          />
        ) : (
          <AppText
            variant="display"
            weight="bold"
            color="var(--accent)"
            className="poster-num"
          >
            S
          </AppText>
        )}
      </div>
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: center ? "center" : "flex-start",
          gap: 4
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <AppText variant={compact ? "title" : "display"} weight="bold">
            SetLog
          </AppText>
          <span
            style={{
              padding: "3px 10px",
              borderRadius: 999,
              backgroundColor: "var(--accent)",
              color: "var(--ink-dark)",
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: "0.06em",
              textTransform: "uppercase"
            }}
          >
            PRO
          </span>
        </div>
        <AppText variant={compact ? "label" : "section"} weight="bold" color="var(--accent)">
          {subtitle}
        </AppText>
        <AppText color="var(--text-muted)">{caption}</AppText>
      </div>
    </div>
  );
};
