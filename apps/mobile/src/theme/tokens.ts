// Tokens de diseño de la app de staff. El azul coincide con el --primary de
// apps/web (hsl(213 94% 58%) ≈ #2F8AF8, el mismo que usa el template de
// email en apps/api/app/services/email.py). El resto de la paleta es
// propia de esta app: fondo oscuro para una herramienta de uso prolongado
// en bodega/taller, no el tema claro de la web pública.
export const color = {
  primary: "#2F8AF8",
  primaryDark: "#1D6FE0",
  primarySoft: "rgba(47, 138, 248, 0.14)",

  bg: "#0A0A0F",
  bgElevated: "#14141C",
  bgCard: "#1B1B26",
  border: "#2A2A38",

  text: "#F4F5F7",
  textMuted: "#9AA0B4",
  textFaint: "#656B80",

  success: "#22C55E",
  successSoft: "rgba(34, 197, 94, 0.14)",
  warning: "#F5A524",
  warningSoft: "rgba(245, 165, 36, 0.14)",
  danger: "#EF4444",
  dangerSoft: "rgba(239, 68, 68, 0.14)",
  info: "#38BDF8",
  infoSoft: "rgba(56, 189, 248, 0.14)",
  violet: "#8B5CF6",
  violetSoft: "rgba(139, 92, 246, 0.14)",
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const font = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
} as const;

export const shadow = {
  card: {
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
} as const;
