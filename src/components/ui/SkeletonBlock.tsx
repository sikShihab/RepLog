interface SkeletonBlockProps {
  height: number;
}

export const SkeletonBlock = ({ height }: SkeletonBlockProps) => (
  <div
    className="anim-skeleton"
    style={{
      height,
      width: "100%",
      borderRadius: 22,
      border: "1px solid var(--border)",
      background: "linear-gradient(180deg, rgba(26, 27, 36, 0.96) 0%, rgba(20, 20, 26, 0.94) 100%)"
    }}
  />
);
