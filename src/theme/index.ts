export const colors = {
  background: "#0B0B0F",
  backgroundTop: "#11131B",
  card: "#171B24",
  cardAlt: "#202633",
  cardMuted: "#262D3B",
  border: "rgba(255, 255, 255, 0.06)",
  accent: "#35D6FF",
  accentStrong: "#1492FF",
  accentSoft: "rgba(53, 214, 255, 0.14)",
  accentGlow: "rgba(53, 214, 255, 0.28)",
  success: "#68F08F",
  successSoft: "rgba(104, 240, 143, 0.18)",
  warning: "#FFB84D",
  warningSoft: "rgba(255, 184, 77, 0.16)",
  danger: "#FF6B7A",
  text: "#F6F8FF",
  textMuted: "rgba(246, 248, 255, 0.72)",
  textFaint: "rgba(246, 248, 255, 0.46)",
  overlay: "rgba(5, 7, 12, 0.88)"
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
  sm: 16,
  md: 18,
  lg: 20,
  xl: 24,
  pill: 999
};

export const shadows = {
  soft: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.24,
    shadowRadius: 26,
    elevation: 12
  },
  glow: {
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 10
  }
};
