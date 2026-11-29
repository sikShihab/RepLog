interface ProgressBarProps {
  progress: number;
}

export const ProgressBar = ({ progress }: ProgressBarProps) => {
  const clamped = Math.max(0, Math.min(progress, 1));

  return (
    <div
      style={{
        height: 14,
        borderRadius: 999,
        overflow: "hidden",
        border: "1px solid var(--border)",
        background: "linear-gradient(180deg, rgba(26, 27, 36, 0.96), rgba(20, 20, 26, 0.94))"
      }}
    >
      <div style={{ width: "100%", height: "100%", backgroundColor: "rgba(255,255,255,0.04)" }}>
        <div
          style={{
            height: "100%",
            width: `${clamped * 100}%`,
            borderRadius: 999,
            background: "linear-gradient(90deg, var(--accent) 0%, var(--accent-strong) 100%)",
            boxShadow: "0 0 18px rgba(59, 130, 246, 0.36)",
            position: "relative",
            overflow: "hidden",
            transition: "width 0.36s ease"
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 7,
              background: "linear-gradient(180deg, rgba(255,255,255,0.22), transparent)"
            }}
          />
        </div>
      </div>
    </div>
  );
};
