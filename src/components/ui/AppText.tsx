import { CSSProperties, PropsWithChildren } from "react";

type Variant = "display" | "title" | "body" | "caption" | "label" | "section";
type Weight = "light" | "medium" | "bold";

interface AppTextProps extends PropsWithChildren {
  id?: string;
  variant?: Variant;
  weight?: Weight;
  color?: string;
  className?: string;
  style?: CSSProperties;
  as?: "span" | "p" | "h1" | "h2" | "h3" | "div";
}

export const AppText = ({
  id,
  children,
  variant = "body",
  weight = "medium",
  color = "var(--text)",
  className = "",
  style,
  as: Tag = "span"
}: AppTextProps) => (
  <Tag
    id={id}
    className={`text-${variant} weight-${weight} ${className}`.trim()}
    style={{ color, margin: 0, ...style }}
  >
    {children}
  </Tag>
);
