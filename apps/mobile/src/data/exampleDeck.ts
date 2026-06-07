/**
 * Perfil "Ejemplos" precargado en el primer uso (ver §8 del prompt de UX).
 * Página "Streaming" (Camila) + "Reuniones" (Daniela). Cada botón es un
 * `ButtonConfig` válido del protocolo, con una acción ejecutable de ejemplo.
 *
 * Portado del handoff de Claude Design (`docs/design/.../data.jsx`).
 */
import type { ButtonConfig, PageConfig, ProfileConfig } from "@streamdesck/protocol";

// --- Camila — deck de streaming -------------------------------------------
const STREAMING: ButtonConfig[] = [
  {
    id: "s-scene-intro",
    label: "Intro",
    icon: "layers",
    action: { type: "obs", op: "setScene", target: "intro" },
  },
  {
    id: "s-scene-game",
    label: "Gameplay",
    icon: "gamepad",
    action: { type: "obs", op: "setScene", target: "game" },
  },
  {
    id: "s-scene-brb",
    label: "BRB",
    icon: "layers",
    action: { type: "obs", op: "setScene", target: "brb" },
  },
  {
    id: "s-scene-outro",
    label: "Outro",
    icon: "layers",
    action: { type: "obs", op: "setScene", target: "outro" },
  },
  { id: "s-record", label: "Grabar", icon: "circle", action: { type: "obs", op: "toggleRecord" } },
  { id: "s-live", label: "En vivo", icon: "radio", action: { type: "obs", op: "toggleStream" } },
  {
    id: "s-mic",
    label: "Silenciar mic",
    icon: "mic",
    action: { type: "hotkey", keys: ["control", "shift", "m"] },
  },
  {
    id: "s-cam",
    label: "Cámara",
    icon: "camera",
    action: { type: "hotkey", keys: ["control", "shift", "o"] },
  },
  {
    id: "s-mutealert",
    label: "Mute alerta",
    icon: "volume2",
    action: { type: "obs", op: "muteSource", target: "Alertas" },
  },
  {
    id: "s-openobs",
    label: "Abrir OBS",
    icon: "video",
    action: { type: "launch", target: "obs64.exe" },
  },
  {
    id: "s-discord",
    label: "Discord",
    icon: "messageSquare",
    action: { type: "launch", target: "discord" },
  },
  {
    id: "s-spotify",
    label: "Spotify",
    icon: "music",
    action: { type: "launch", target: "spotify" },
  },
  { id: "s-play", label: "Play / Pausa", icon: "play", action: { type: "media", op: "playPause" } },
  { id: "s-next", label: "Siguiente", icon: "skipForward", action: { type: "media", op: "next" } },
  { id: "s-prev", label: "Anterior", icon: "skipBack", action: { type: "media", op: "previous" } },
  { id: "s-volup", label: "Vol +", icon: "volume2", action: { type: "media", op: "volumeUp" } },
  { id: "s-voldown", label: "Vol −", icon: "volume1", action: { type: "media", op: "volumeDown" } },
  { id: "s-sysmute", label: "Silencio", icon: "volumeX", action: { type: "media", op: "mute" } },
  { id: "s-clip", label: "Clip", icon: "scissors", action: { type: "hotkey", keys: ["f10"] } },
  {
    id: "s-replay",
    label: "Replay",
    icon: "repeat",
    action: { type: "hotkey", keys: ["control", "shift", "r"] },
  },
  { id: "s-marker", label: "Marcador", icon: "bookmark", action: { type: "hotkey", keys: ["f9"] } },
  {
    id: "s-browser",
    label: "Navegador",
    icon: "globe",
    action: { type: "launch", target: "https://twitch.tv" },
  },
  {
    id: "s-alerts",
    label: "Alertas",
    icon: "bell",
    action: { type: "hotkey", keys: ["control", "alt", "a"] },
  },
  {
    id: "s-folder",
    label: "Capturas",
    icon: "folderOpen",
    action: { type: "launch", target: "%USERPROFILE%/Videos/Captures" },
  },
];

// --- Daniela — deck de reuniones / trabajo ---------------------------------
const REUNIONES: ButtonConfig[] = [
  {
    id: "r-mute",
    label: "Mute",
    icon: "mic",
    action: { type: "hotkey", keys: ["control", "shift", "m"] },
  },
  {
    id: "r-cam",
    label: "Cámara",
    icon: "camera",
    action: { type: "hotkey", keys: ["control", "shift", "o"] },
  },
  {
    id: "r-share",
    label: "Compartir",
    icon: "screenShare",
    action: { type: "hotkey", keys: ["control", "shift", "e"] },
  },
  {
    id: "r-hand",
    label: "Levantar mano",
    icon: "hand",
    action: { type: "hotkey", keys: ["control", "shift", "k"] },
  },
  { id: "r-zoom", label: "Zoom", icon: "monitor", action: { type: "launch", target: "zoom" } },
  {
    id: "r-slack",
    label: "Slack",
    icon: "messageSquare",
    action: { type: "launch", target: "slack" },
  },
  {
    id: "r-figma",
    label: "Figma",
    icon: "appWindow",
    action: { type: "launch", target: "https://figma.com" },
  },
  {
    id: "r-notion",
    label: "Notion",
    icon: "fileText",
    action: { type: "launch", target: "notion" },
  },
  { id: "r-panic", label: "Mute sistema", icon: "volumeX", action: { type: "media", op: "mute" } },
  { id: "r-music", label: "Música", icon: "play", action: { type: "media", op: "playPause" } },
  { id: "r-next", label: "Siguiente", icon: "skipForward", action: { type: "media", op: "next" } },
  {
    id: "r-lock",
    label: "Bloquear",
    icon: "lock",
    action: { type: "hotkey", keys: ["meta", "l"] },
  },
];

const PAGES: PageConfig[] = [
  { id: "p-streaming", name: "Streaming", rows: 6, cols: 4, buttons: STREAMING },
  { id: "p-reuniones", name: "Reuniones", rows: 3, cols: 4, buttons: REUNIONES },
];

export const EXAMPLE_PROFILE: ProfileConfig = {
  id: "ejemplos",
  name: "Ejemplos",
  pages: PAGES,
};

export const EXAMPLE_PAGES = PAGES;
