export const colors = {
  background: "#0B0B0F",
  backgroundTop: "#0B0B0F",
  backgroundBottom: "#12121A",
  surfaceTop: "#14141A",
  surfaceBottom: "#1A1A24",
  surfaceRaisedTop: "#181A24",
  surfaceRaisedBottom: "#212536",
  surfaceInteractive: "#0F121A",
  border: "rgba(255, 255, 255, 0.08)",
  borderStrong: "rgba(255, 255, 255, 0.14)",
  accent: "#38BDF8",
  accentStrong: "#3B82F6",
  accentSoft: "rgba(56, 189, 248, 0.18)",
  accentGlow: "rgba(59, 130, 246, 0.32)",
  success: "#68F08F",
  successSoft: "rgba(104, 240, 143, 0.18)",
  warning: "#FFB84D",
  warningSoft: "rgba(255, 184, 77, 0.18)",
  danger: "#FF6B7A",
  text: "#FFFFFF",
  textMuted: "rgba(255, 255, 255, 0.70)",
  textFaint: "rgba(255, 255, 255, 0.44)",
  overlay: "rgba(4, 6, 10, 0.88)"
};

export const gradients = {
  background: [colors.backgroundTop, colors.backgroundBottom] as const,
  card: ["rgba(26, 27, 36, 0.96)", "rgba(20, 20, 26, 0.94)"] as const,
  cardRaised: ["rgba(31, 35, 49, 0.98)", "rgba(20, 23, 34, 0.96)"] as const,
  cardAccent: ["rgba(24, 30, 44, 0.98)", "rgba(14, 18, 28, 0.96)"] as const,
  button: [colors.accent, colors.accentStrong] as const,
  buttonSoft: ["rgba(56, 189, 248, 0.22)", "rgba(59, 130, 246, 0.12)"] as const,
  glassHighlight: ["rgba(255, 255, 255, 0.16)", "rgba(255, 255, 255, 0.02)", "rgba(255, 255, 255, 0)"] as const,
  accentHalo: ["rgba(56, 189, 248, 0.24)", "rgba(59, 130, 246, 0.04)"] as const,
  warningHalo: ["rgba(255, 184, 77, 0.20)", "rgba(255, 184, 77, 0.04)"] as const
};

export const spacing = {
  xs: 16,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 24,
  xxl: 32
};

export const radii = {
  sm: 18,
  md: 20,
  lg: 22,
  xl: 24,
  pill: 999
};

export const shadows = {
  soft: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.28,
    shadowRadius: 30,
    elevation: 14
  },
  glow: {
    shadowColor: colors.accentStrong,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.24,
    shadowRadius: 22,
    elevation: 12
  }
};
