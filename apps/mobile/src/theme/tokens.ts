// Tokens de diseño de la app de staff. Hay dos paletas ("oscuro" y "pastel"),
// elegidas en src/theme/ThemeContext.tsx y persistidas por el usuario. El
// azul de marca (#2F8AF8) se mantiene en ambas para botones/acentos; lo que
// cambia es el fondo/superficies. "pastelRotation" da varios tonos pastel
// para que tarjetas consecutivas (pedidos, inventario, etc.) no se vean
// todas iguales, como pidió Jefa ("muchos colores").
export type Colors = {
  primary: string;
  primaryDark: string;
  primarySoft: string;
  bg: string;
  bgElevated: string;
  bgCard: string;
  border: string;
  text: string;
  textMuted: string;
  textFaint: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  violet: string;
  violetSoft: string;
  pastelRotation: readonly string[];
};

export const darkColors: Colors = {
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

  // En oscuro todas las tarjetas comparten el mismo tono: sin rotación visible.
  pastelRotation: ["#1B1B26"],
} as const;

export const pastelColors: Colors = {
  primary: "#2F8AF8",
  primaryDark: "#1D6FE0",
  primarySoft: "#DCEAFC",

  bg: "#FDF5FA",
  bgElevated: "#F6E9F2",
  bgCard: "#FBD9E8",
  border: "#E7C3DA",

  text: "#3A2E3D",
  textMuted: "#6E5C68",
  textFaint: "#9A8B96",

  success: "#1F8A5C",
  successSoft: "#CFF3E0",
  warning: "#B5790F",
  warningSoft: "#FBE8C6",
  danger: "#C23A63",
  dangerSoft: "#F9D6E1",
  info: "#1F7FA8",
  infoSoft: "#CFEBF8",
  violet: "#7A4FDB",
  violetSoft: "#E6DBFB",

  // Rosa pastel, celeste, verde menta y morado suave, rotados entre tarjetas.
  pastelRotation: ["#FBD9E8", "#CFE8F7", "#D3F3E0", "#E3D6F7"],
} as const;

/** @deprecated usa `useThemeColors()` para que respete el tema elegido. Se mantiene para código que aún no migró. */
export const color: Colors = darkColors;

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
