// data.jsx — "Ejemplos" profile: Camila (streaming) + Daniela (reuniones) decks.
// Each button: { id, type, label, icon, sub } plus optional behavior metadata.
// type drives the category color: hotkey→violet, launch→sky, obs→rose, media→emerald.
(function () {
  // ---- Camila — streaming deck (fills up to 4x6 = 24) ----
  const STREAMING = [
    {
      id: "s-scene-intro",
      type: "obs",
      label: "Intro",
      icon: "layers",
      kind: "scene",
      scene: "intro",
    },
    {
      id: "s-scene-game",
      type: "obs",
      label: "Gameplay",
      icon: "gamepad",
      kind: "scene",
      scene: "game",
    },
    { id: "s-scene-brb", type: "obs", label: "BRB", icon: "layers", kind: "scene", scene: "brb" },
    {
      id: "s-scene-outro",
      type: "obs",
      label: "Outro",
      icon: "layers",
      kind: "scene",
      scene: "outro",
    },
    { id: "s-record", type: "obs", label: "Grabar", icon: "circle", kind: "record" },
    { id: "s-live", type: "obs", label: "En vivo", icon: "radio", kind: "stream" },
    {
      id: "s-mic",
      type: "hotkey",
      label: "Silenciar mic",
      icon: "mic",
      kind: "toggle",
      altIcon: "micOff",
      sub: "Ctrl+Shift+M",
    },
    {
      id: "s-cam",
      type: "hotkey",
      label: "Cámara",
      icon: "camera",
      kind: "toggle",
      altIcon: "cameraOff",
    },
    {
      id: "s-mutealert",
      type: "obs",
      label: "Mute alerta",
      icon: "volume2",
      kind: "toggle",
      altIcon: "volumeX",
    },
    { id: "s-openobs", type: "launch", label: "Abrir OBS", icon: "video", kind: "launch" },
    { id: "s-discord", type: "launch", label: "Discord", icon: "messageSquare", kind: "launch" },
    { id: "s-spotify", type: "launch", label: "Spotify", icon: "music", kind: "launch" },
    {
      id: "s-play",
      type: "media",
      label: "Play / Pausa",
      icon: "play",
      kind: "play",
      altIcon: "pause",
    },
    { id: "s-next", type: "media", label: "Siguiente", icon: "skipForward", kind: "media" },
    { id: "s-prev", type: "media", label: "Anterior", icon: "skipBack", kind: "media" },
    { id: "s-volup", type: "media", label: "Vol +", icon: "volume2", kind: "media" },
    { id: "s-voldown", type: "media", label: "Vol −", icon: "volume1", kind: "media" },
    {
      id: "s-sysmute",
      type: "media",
      label: "Silencio",
      icon: "volume2",
      kind: "toggle",
      altIcon: "volumeX",
    },
    { id: "s-clip", type: "hotkey", label: "Clip", icon: "scissors", kind: "hotkey" },
    { id: "s-replay", type: "obs", label: "Replay", icon: "repeat", kind: "obs" },
    { id: "s-marker", type: "hotkey", label: "Marcador", icon: "bookmark", kind: "hotkey" },
    { id: "s-browser", type: "launch", label: "Navegador", icon: "globe", kind: "launch" },
    { id: "s-alerts", type: "hotkey", label: "Alertas", icon: "bell", kind: "hotkey" },
    { id: "s-folder", type: "launch", label: "Capturas", icon: "folderOpen", kind: "launch" },
  ];

  // ---- Daniela — reuniones / trabajo deck (fills up to 12) ----
  const REUNIONES = [
    {
      id: "r-mute",
      type: "hotkey",
      label: "Mute",
      icon: "mic",
      kind: "toggle",
      altIcon: "micOff",
      sub: "Ctrl+Shift+M",
    },
    {
      id: "r-cam",
      type: "hotkey",
      label: "Cámara",
      icon: "camera",
      kind: "toggle",
      altIcon: "cameraOff",
    },
    { id: "r-share", type: "hotkey", label: "Compartir", icon: "screenShare", kind: "hotkey" },
    { id: "r-hand", type: "hotkey", label: "Levantar mano", icon: "hand", kind: "hotkey" },
    { id: "r-zoom", type: "launch", label: "Zoom", icon: "monitor", kind: "launch" },
    { id: "r-slack", type: "launch", label: "Slack", icon: "messageSquare", kind: "launch" },
    { id: "r-figma", type: "launch", label: "Figma", icon: "appWindow", kind: "launch" },
    { id: "r-notion", type: "launch", label: "Notion", icon: "fileText", kind: "launch" },
    {
      id: "r-panic",
      type: "media",
      label: "Mute sistema",
      icon: "volume2",
      kind: "toggle",
      altIcon: "volumeX",
    },
    { id: "r-music", type: "media", label: "Música", icon: "play", kind: "play", altIcon: "pause" },
    { id: "r-next", type: "media", label: "Siguiente", icon: "skipForward", kind: "media" },
    { id: "r-lock", type: "hotkey", label: "Bloquear", icon: "lock", kind: "hotkey" },
  ];

  // Pages of the "Ejemplos" profile.
  const PAGES = [
    { id: "p-streaming", name: "Streaming", persona: "Camila", buttons: STREAMING },
    { id: "p-reuniones", name: "Reuniones", persona: "Daniela", buttons: REUNIONES },
  ];

  // Other profiles (for the profile switcher).
  const PROFILES = [
    { id: "ejemplos", name: "Ejemplos", pages: 2, buttons: 36, active: true },
    { id: "gaming", name: "Gaming", pages: 3, buttons: 14 },
    { id: "trabajo", name: "Trabajo", pages: 2, buttons: 11 },
    { id: "multimedia", name: "Multimedia", pages: 1, buttons: 8 },
  ];

  // Grid shape per form factor (cols x rows).
  const FORM_FACTORS = {
    phoneV: {
      id: "phoneV",
      label: "Teléfono · Vertical",
      device: "phone",
      orient: "portrait",
      screen: [393, 852],
      grid: [3, 4],
      defaultPage: "p-streaming",
    },
    phoneH: {
      id: "phoneH",
      label: "Teléfono · Horizontal",
      device: "phone",
      orient: "landscape",
      screen: [852, 393],
      grid: [5, 3],
      defaultPage: "p-reuniones",
    },
    tablet46: {
      id: "tablet46",
      label: "Tablet · 4×6 · Camila",
      device: "tablet",
      orient: "landscape",
      screen: [1280, 800],
      grid: [4, 6],
      defaultPage: "p-streaming",
    },
    tablet43: {
      id: "tablet43",
      label: "Tablet · 4×3 · Daniela",
      device: "tablet",
      orient: "landscape",
      screen: [1280, 800],
      grid: [4, 3],
      defaultPage: "p-reuniones",
    },
  };

  window.SD_DATA = { STREAMING, REUNIONES, PAGES, PROFILES, FORM_FACTORS };
})();
