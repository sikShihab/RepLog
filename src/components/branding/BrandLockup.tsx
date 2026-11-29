import { AppText } from "@/components/ui/AppText";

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
}: BrandLockupProps) => (
  <div
    style={{
      display: "flex",
      flexDirection: center ? "column" : "row",
      alignItems: "center",
      gap: 20,
      textAlign: center ? "center" : "left"
    }}
  >
    <div
      style={{
        width: compact ? 68 : 92,
        height: compact ? 68 : 92,
        borderRadius: compact ? 20 : 24,
        backgroundColor: "var(--surface-top)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        border: "1px solid var(--border)",
        boxShadow: "0 18px 30px rgba(0, 0, 0, 0.28)",
        flexShrink: 0
      }}
    >
      <img
        src="/assets/images/brand-mark.png"
        alt="SetLog"
        style={{
          width: compact ? 52 : 72,
          height: compact ? 52 : 72,
          objectFit: "contain"
        }}
      />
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
      <AppText variant={compact ? "title" : "display"} weight="bold">
        SetLog
      </AppText>
      <AppText variant={compact ? "label" : "section"} weight="bold" color="var(--accent)">
        {subtitle}
      </AppText>
      <AppText color="var(--text-muted)">{caption}</AppText>
    </div>
  </div>
);
