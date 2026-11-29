import { CSSProperties, ReactNode } from "react";

import { AppText } from "@/components/ui/AppText";

type Variant = "primary" | "secondary" | "ghost";

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: ReactNode;
  style?: CSSProperties;
  className?: string;
  disabled?: boolean;
  compact?: boolean;
  type?: "button" | "submit";
}

export const Button = ({
  label,
  onPress,
  variant = "primary",
  icon,
  style,
  className = "",
  disabled = false,
  compact = false,
  type = "button"
}: ButtonProps) => {
  const textColor =
    variant === "primary"
      ? "var(--bg)"
      : variant === "ghost"
        ? "var(--text-muted)"
        : "var(--text)";

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onPress}
      className={`sl-btn sl-btn--${variant} ${compact ? "sl-btn--compact" : ""} ${className}`.trim()}
      style={style}
    >
      {variant === "primary" ? <span className="sl-btn__highlight" aria-hidden="true" /> : null}
      {icon}
      <AppText variant="label" weight="bold" color={textColor}>
        {label}
      </AppText>
    </button>
  );
};
