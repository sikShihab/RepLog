import { CSSProperties, PropsWithChildren } from "react";

interface ScreenProps extends PropsWithChildren {
  variant?: "default" | "public" | "narrow" | "workout";
  className?: string;
  style?: CSSProperties;
}

export const Screen = ({
  children,
  variant = "default",
  className = "",
  style
}: ScreenProps) => {
  const variantClass =
    variant === "public"
      ? "app-container--public"
      : variant === "narrow"
        ? "app-container--narrow"
        : variant === "workout"
          ? "app-container--workout"
          : "";

  return (
    <div className={`app-container ${variantClass} ${className}`.trim()} style={style}>
      {children}
    </div>
  );
};
