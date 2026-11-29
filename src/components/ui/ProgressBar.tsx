interface ProgressBarProps {
  progress: number;
}

export const ProgressBar = ({ progress }: ProgressBarProps) => {
  const clamped = Math.max(0, Math.min(progress, 1));

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      style={{
        height: 8,
        borderRadius: 999,
        overflow: "hidden",
        backgroundColor: "rgba(255, 255, 255, 0.1)"
      }}
    >
      <div
        style={{
          height: "100%",
          width: `${clamped * 100}%`,
          borderRadius: 999,
          background: "linear-gradient(90deg, var(--accent) 0%, var(--lavender) 100%)",
          transition: "width 0.3s cubic-bezier(0.16, 1, 0.3, 1)"
        }}
      />
    </div>
  );
};
