/* StreamDesck design tokens — dark theme (default). Mirrors theme.ts / tokens.json from the spec. */
(function () {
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
  };

  const dark = {
    mode: "dark",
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

  const spacing = { s1: 4, s2: 8, s3: 12, s4: 16, s5: 20, s6: 24, s8: 32, s10: 40 };
  const radii = { sm: 8, md: 12, lg: 20, full: 9999 };
  const sizing = {
    touchTarget: { min: 48, comfortable: 56, deck: 64, handsFree: 80 },
    hitSlop: 8,
    iconInline: 20,
    iconUI: 24,
    iconDeckPhone: 28,
    iconDeckTablet: 32,
  };
  const layout = {
    gridGutter: 12,
    screenPadding: 16,
    sheetPadding: 24,
    topBar: 56,
    fab: 56,
    grids: { "3x4": [3, 4], "4x4": [4, 4], "4x6": [4, 6], "4x3": [4, 3], "5x3": [5, 3] },
  };
  const thresholds = {
    latency: { goodMaxMs: 60, okMaxMs: 150 },
    handshakeTimeoutMs: 5000,
    actionTimeoutMs: 10000,
  };
  const opacity = {
    tint: 0.12,
    stateChip: 0.16,
    disabled: 0.5,
    scrimDark: 0.6,
    scrimLight: 0.45,
    skeletonReduceMotion: 0.6,
  };
  const transform = {
    pressScale: 0.96,
    pressScaleFab: 0.94,
    dragScale: 1.05,
    glowMax: 1.04,
    jiggleDeg: 2,
    brightnessPressed: 0.08,
    shake: { amplitudePx: 4, durationMs: 300 },
  };
  const motion = {
    duration: { instant: 100, screen: 180, fast: 220, base: 260, slow: 320 },
    pulseRecording: 1200,
  };

  // category color per action type (dark)
  const categoryByType = {
    hotkey: dark.colors.category.hotkey,
    launch: dark.colors.category.launch,
    obs: dark.colors.category.obs,
    media: dark.colors.category.media,
  };

  // latency classifier (single source: thresholds.latency)
  function classifyLatency(ms) {
    if (ms == null) return { key: "down", label: "Sin conexión", color: dark.colors.error };
    if (ms < thresholds.latency.goodMaxMs)
      return { key: "good", label: "Excelente", color: dark.colors.success };
    if (ms <= thresholds.latency.okMaxMs)
      return { key: "ok", label: "Aceptable", color: dark.colors.warning };
    return { key: "slow", label: "Lenta", color: dark.colors.error };
  }

  window.SD = {
    palette,
    dark,
    spacing,
    radii,
    sizing,
    layout,
    thresholds,
    opacity,
    transform,
    motion,
    categoryByType,
    classifyLatency,
  };
})();
