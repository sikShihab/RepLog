import { CSSProperties, PropsWithChildren } from "react";

type CardTone = "default" | "raised" | "accent" | "volt" | "lavender";

interface CardProps extends PropsWithChildren {
  style?: CSSProperties;
  className?: string;
  tone?: CardTone;
  glow?: boolean;
}

export const Card = ({
  children,
  style,
  className = "",
  tone = "default",
  glow = false
}: CardProps) => (
  <div
    className={`sl-card sl-card--${tone} ${glow ? "sl-card--glow" : ""} ${className}`.trim()}
    style={style}
  >
    {children}
  </div>
);
