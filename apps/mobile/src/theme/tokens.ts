/**
 * StreamDesck — Design tokens (TypeScript).
 *
 * Fuente: handoff de Claude Design (`docs/design/.../theme.js`) + `tokens.json` del
 * spec (docs/UX-PROMPT-CLAUDE-DESIGNER.md). Modo oscuro por defecto; modo claro
 * completo. Estos tokens son la fuente única para colores, espaciado, tipografía,
 * radios, elevación, movimiento y umbrales.
 */

import type { ActionType } from "@streamdesck/protocol";

// --- Paleta cruda (compartida entre temas) ---------------------------------
const palette = {
  ink900: "#0B0E14",
  ink800: "#151A23",
  ink700: "#1E2530",
  ink600: "#2A323F",
  ink500: "#3A4456",
  ink400: "#5B6472",
  ink300: "#A7B0BE",
  ink050: "#F5F7FA",
  blue500: "#4C8DFF",
  blue600: "#3B72D9",
  blueLight: "#60A5FA",
  teal400: "#22D3A8",
  green400: "#34D399",
  red500: "#FF4D4F",
  redBadge: "#C81E1E",
  red400: "#F87171",
  amber400: "#FBBF24",
  violetLive: "#A855F7",
  violet400: "#A78BFA",
  sky400: "#38BDF8",
  rose400: "#FB7185",
  emerald400: "#34D399",
  // claro
  paper000: "#FFFFFF",
  paper050: "#F4F6FA",
  paper200: "#E1E6ED",
  paper300: "#C7CED8",
  paper500: "#9AA4B2",
  paper700: "#4A5462",
  violetLiveLight: "#9333EA",
} as const;

export interface ThemeColors {
  bg: { background: string; surface: string; surfaceElevated: string; overlay: string };
  primary: string;
  primaryPressed: string;
  accent: string;
  success: string;
  recording: string;
  recordingBadge: string;
  stateLive: string;
  warning: string;
  error: string;
  info: string;
  text: { high: string; medium: string; disabled: string };
  border: { default: string; strong: string; focus: string };
  category: Record<ActionType, string>;
}

export interface Theme {
  mode: "dark" | "light";
  elevatedHairline: boolean;
  colors: ThemeColors;
}

export const darkTheme: Theme = {
  mode: "dark",
  elevatedHairline: false,
  colors: {
    bg: {
      background: palette.ink900,
      surface: palette.ink800,
      surfaceElevated: palette.ink700,
      overlay: "rgba(0,0,0,0.60)",
    },
    primary: palette.blue500,
    primaryPressed: palette.blue600,
    accent: palette.teal400,
    success: palette.green400,
    recording: palette.red500,
    recordingBadge: palette.redBadge,
    stateLive: palette.violetLive,
    warning: palette.amber400,
    error: palette.red400,
    info: palette.blueLight,
    text: { high: palette.ink050, medium: palette.ink300, disabled: palette.ink400 },
    border: { default: palette.ink600, strong: palette.ink500, focus: palette.blue500 },
    category: {
      hotkey: palette.violet400,
      launch: palette.sky400,
      obs: palette.rose400,
      media: palette.emerald400,
    },
  },
};

export const lightTheme: Theme = {
  mode: "light",
  elevatedHairline: true,
  colors: {
    bg: {
      background: palette.paper050,
      surface: palette.paper000,
      surfaceElevated: palette.paper000,
      overlay: "rgba(11,14,20,0.45)",
    },
    primary: "#1F6FEB",
    primaryPressed: "#1A5FCC",
    accent: "#0E9F7E",
    success: "#157F4B",
    recording: "#D92D2F",
    recordingBadge: palette.redBadge,
    stateLive: palette.violetLiveLight,
    warning: "#B45309",
    error: "#C0341D",
    info: "#1F6FEB",
    text: { high: palette.ink900, medium: palette.paper700, disabled: palette.paper500 },
    border: { default: palette.paper200, strong: palette.paper300, focus: "#1F6FEB" },
    category: {
      hotkey: "#7C3AED",
      launch: "#0284C7",
      obs: "#E11D48",
      media: "#059669",
    },
  },
};

// --- Tokens no cromáticos (compartidos) ------------------------------------
export const spacing = { s1: 4, s2: 8, s3: 12, s4: 16, s5: 20, s6: 24, s8: 32, s10: 40 } as const;
export const radii = { sm: 8, md: 12, lg: 20, full: 9999 } as const;
export const sizing = {
  touchTarget: { min: 48, comfortable: 56, deck: 64, handsFree: 80 },
  hitSlop: 8,
  iconInline: 20,
  iconUI: 24,
  iconDeckPhone: 28,
  iconDeckTablet: 32,
} as const;
export const layout = {
  gridGutter: 12,
  screenPadding: 16,
  sheetPadding: 24,
  topBar: 56,
  fab: 56,
  grids: { "3x4": [3, 4], "4x4": [4, 4], "4x6": [4, 6], "4x3": [4, 3], "5x3": [5, 3] },
} as const;
export const thresholds = {
  latency: { goodMaxMs: 60, okMaxMs: 150 },
  handshakeTimeoutMs: 5000,
  actionTimeoutMs: 10000,
} as const;
export const opacity = {
  tint: 0.12,
  stateChip: 0.16,
  disabled: 0.5,
  scrimDark: 0.6,
  scrimLight: 0.45,
  skeletonReduceMotion: 0.6,
} as const;
export const transform = {
  pressScale: 0.96,
  pressScaleFab: 0.94,
  dragScale: 1.05,
  glowMax: 1.04,
  jiggleDeg: 2,
  brightnessPressed: 0.08,
  shake: { amplitudePx: 4, durationMs: 300 },
} as const;
export const motion = {
  duration: { instant: 100, screen: 180, fast: 220, base: 260, slow: 320 },
  easing: {
    standard: [0.2, 0, 0, 1],
    decelerate: [0, 0, 0, 1],
    emphasized: [0.2, 0, 0, 1.2],
  },
  pulseRecording: 1200,
} as const;
export const typography = {
  fontFamily: "Inter",
  display: { fontSize: 34, lineHeight: 40, fontWeight: "700", letterSpacing: -0.5 },
  h1: { fontSize: 28, lineHeight: 34, fontWeight: "700", letterSpacing: -0.3 },
  h2: { fontSize: 22, lineHeight: 28, fontWeight: "600", letterSpacing: -0.2 },
  title: { fontSize: 17, lineHeight: 24, fontWeight: "600", letterSpacing: 0 },
  body: { fontSize: 15, lineHeight: 22, fontWeight: "400", letterSpacing: 0 },
  bodyStrong: { fontSize: 15, lineHeight: 22, fontWeight: "600", letterSpacing: 0 },
  label: { fontSize: 13, lineHeight: 18, fontWeight: "600", letterSpacing: 0.1 },
  caption: { fontSize: 11, lineHeight: 16, fontWeight: "500", letterSpacing: 0.3 },
  badge: { fontSize: 11, lineHeight: 14, fontWeight: "700", letterSpacing: 0.4 },
} as const;

export const themes = { dark: darkTheme, light: lightTheme };

/** Color identificador de una categoría de acción en el tema dado. */
export function categoryColor(type: ActionType, theme: Theme = darkTheme): string {
  return theme.colors.category[type];
}

export interface LatencyClass {
  key: "good" | "ok" | "slow" | "down";
  label: string;
  color: string;
}

/** Clasifica la latencia con el umbral único `thresholds.latency`. */
export function classifyLatency(ms: number | null, theme: Theme = darkTheme): LatencyClass {
  if (ms == null) return { key: "down", label: "Sin conexión", color: theme.colors.error };
  if (ms < thresholds.latency.goodMaxMs)
    return { key: "good", label: "Excelente", color: theme.colors.success };
  if (ms <= thresholds.latency.okMaxMs)
    return { key: "ok", label: "Aceptable", color: theme.colors.warning };
  return { key: "slow", label: "Lenta", color: theme.colors.error };
}
