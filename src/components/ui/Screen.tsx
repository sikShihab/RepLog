import { CSSProperties, PropsWithChildren } from "react";

interface ScreenProps extends PropsWithChildren {
  scroll?: boolean;
  hasTabs?: boolean;
  className?: string;
  style?: CSSProperties;
}

export const Screen = ({
  children,
  scroll = true,
  hasTabs = true,
  className = "",
  style
}: ScreenProps) => {
  if (!scroll) {
    return (
      <div className={`screen-fixed ${className}`.trim()} style={style}>
        {children}
      </div>
    );
  }

  return (
    <div
      className={`screen-scroll ${hasTabs ? "" : "screen-scroll--no-tabs"} ${className}`.trim()}
      style={style}
    >
      {children}
    </div>
  );
};
