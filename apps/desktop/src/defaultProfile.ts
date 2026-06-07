/**
 * Perfil "Ejemplos" que el servidor envía al móvil tras emparejar/autenticar
 * (mensaje `layout:sync`). La PC es la fuente de verdad del layout.
 */
import type { ButtonConfig, PageConfig, ProfileConfig } from "@streamdesck/protocol";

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
    id: "s-openobs",
    label: "Abrir OBS",
    icon: "video",
    action: { type: "launch", target: "obs64.exe" },
  },
  { id: "s-play", label: "Play / Pausa", icon: "play", action: { type: "media", op: "playPause" } },
  { id: "s-next", label: "Siguiente", icon: "skipForward", action: { type: "media", op: "next" } },
  { id: "s-volup", label: "Vol +", icon: "volume2", action: { type: "media", op: "volumeUp" } },
  { id: "s-sysmute", label: "Silencio", icon: "volumeX", action: { type: "media", op: "mute" } },
];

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
  { id: "r-zoom", label: "Zoom", icon: "monitor", action: { type: "launch", target: "zoom" } },
  {
    id: "r-slack",
    label: "Slack",
    icon: "messageSquare",
    action: { type: "launch", target: "slack" },
  },
  { id: "r-panic", label: "Mute sistema", icon: "volumeX", action: { type: "media", op: "mute" } },
  { id: "r-music", label: "Música", icon: "play", action: { type: "media", op: "playPause" } },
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

export const DEFAULT_PROFILE: ProfileConfig = {
  id: "ejemplos",
  name: "Ejemplos",
  pages: PAGES,
};

export const DEFAULT_ACTIVE_PAGE = "p-streaming";
