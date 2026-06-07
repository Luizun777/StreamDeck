/**
 * StreamDesck — Protocolo compartido (móvil ↔ servidor de escritorio).
 *
 * Mensajes JSON transporte-agnósticos: viajan igual por WiFi (WebSocket) hoy y
 * por Bluetooth (BLE) en la Fase 2. No dependen del medio de transporte.
 */

export const PROTOCOL_VERSION = 1;

/** Puerto por defecto del WebSocket del servidor en la red local. */
export const DEFAULT_PORT = 8231;

/** Nombre de servicio mDNS para descubrir el servidor en la LAN. */
export const MDNS_SERVICE_TYPE = "streamdesck";

// ---------------------------------------------------------------------------
// Acciones que un botón puede ejecutar en la PC
// ---------------------------------------------------------------------------

export type ActionType = "hotkey" | "launch" | "obs" | "media";

/** Atajo de teclado: combinación de teclas a simular en la PC. */
export interface HotkeyAction {
  type: "hotkey";
  /** Ej: ["control", "shift", "m"] — nombres de tecla del servidor (nut.js). */
  keys: string[];
}

/** Lanzar una app, archivo o URL. */
export interface LaunchAction {
  type: "launch";
  /** Ruta a un ejecutable/archivo, o una URL (http/https). */
  target: string;
  /** Argumentos opcionales si es un ejecutable. */
  args?: string[];
}

/** Control de OBS vía obs-websocket. */
export interface ObsAction {
  type: "obs";
  op:
    | "setScene"
    | "toggleRecord"
    | "startRecord"
    | "stopRecord"
    | "toggleStream"
    | "startStream"
    | "stopStream"
    | "muteSource";
  /** Nombre de escena (para setScene) o de fuente (para muteSource). */
  target?: string;
}

/** Control multimedia y de volumen del sistema. */
export interface MediaAction {
  type: "media";
  op: "playPause" | "next" | "previous" | "stop" | "volumeUp" | "volumeDown" | "mute";
}

export type ButtonAction = HotkeyAction | LaunchAction | ObsAction | MediaAction;

// ---------------------------------------------------------------------------
// Botones, páginas y perfiles (el layout que muestra el móvil)
// ---------------------------------------------------------------------------

export interface ButtonConfig {
  id: string;
  label: string;
  /** Nombre de ícono del set de la app, o referencia a imagen. */
  icon?: string;
  /** Color de fondo (hex). */
  color?: string;
  action: ButtonAction;
}

export interface PageConfig {
  id: string;
  name: string;
  /** Filas y columnas de la rejilla. */
  rows: number;
  cols: number;
  /** Botones; la posición es el índice en la rejilla (row-major). */
  buttons: ButtonConfig[];
}

export interface ProfileConfig {
  id: string;
  name: string;
  pages: PageConfig[];
}

/** Estado dinámico de un botón (ej. OBS grabando ⇒ activo). */
export interface ButtonState {
  buttonId: string;
  active?: boolean;
  /** Texto/valor a mostrar (ej. nivel de volumen). */
  value?: string;
}

// ---------------------------------------------------------------------------
// Mensajes del protocolo
// ---------------------------------------------------------------------------

export interface DeviceInfo {
  deviceId: string;
  name: string;
  platform: "ios" | "android" | "other";
}

/** móvil → PC: presentación inicial. */
export interface HelloMsg {
  t: "hello";
  protocol: number;
  device: DeviceInfo;
}

/** móvil → PC: emparejar usando el token del QR/descubrimiento. */
export interface PairMsg {
  t: "pair";
  pairingToken: string;
  device: DeviceInfo;
}

/** PC → móvil: emparejamiento OK, entrega token de sesión persistente. */
export interface PairedMsg {
  t: "paired";
  sessionToken: string;
}

/** móvil → PC: autenticar con el token de sesión guardado. */
export interface AuthMsg {
  t: "auth";
  sessionToken: string;
  device: DeviceInfo;
}

/** PC → móvil: sesión válida. */
export interface AuthedMsg {
  t: "authed";
}

/** PC → móvil: sincroniza el perfil/layout activo (fuente de verdad: la PC). */
export interface LayoutSyncMsg {
  t: "layout:sync";
  profile: ProfileConfig;
  activePageId: string;
  /** Revisión del layout; se incrementa con cada cambio. */
  rev: number;
}

// --- Edición del layout (móvil → PC). La PC aplica, persiste y reenvía layout:sync ---

/** Crea o reemplaza (por id) un botón en una página. */
export interface UpsertButtonMsg {
  t: "layout:upsertButton";
  pageId: string;
  button: ButtonConfig;
  /** Posición de inserción al crear (por defecto: al final). */
  index?: number;
}

/** Elimina un botón de una página. */
export interface DeleteButtonMsg {
  t: "layout:deleteButton";
  pageId: string;
  buttonId: string;
}

/** Mueve un botón a otra posición dentro de su página. */
export interface MoveButtonMsg {
  t: "layout:moveButton";
  pageId: string;
  buttonId: string;
  toIndex: number;
}

/** Añade una página nueva al perfil activo. */
export interface AddPageMsg {
  t: "layout:addPage";
  name: string;
  rows: number;
  cols: number;
}

/** Renombra una página. */
export interface RenamePageMsg {
  t: "layout:renamePage";
  pageId: string;
  name: string;
}

/** Elimina una página (no se permite dejar el perfil sin páginas). */
export interface DeletePageMsg {
  t: "layout:deletePage";
  pageId: string;
}

export type LayoutEditMsg =
  | UpsertButtonMsg
  | DeleteButtonMsg
  | MoveButtonMsg
  | AddPageMsg
  | RenamePageMsg
  | DeletePageMsg;

// --- Apps instaladas en la PC (para acciones `launch`) ---------------------

export interface InstalledApp {
  name: string;
  /** Destino para `launch` (p. ej. la ruta del .lnk del menú inicio). */
  target: string;
}

/** móvil → PC: pide la lista de apps instaladas. */
export interface AppsListMsg {
  t: "apps:list";
}

/** PC → móvil: lista de apps instaladas detectadas. */
export interface AppsListResultMsg {
  t: "apps:list:result";
  apps: InstalledApp[];
}

/** móvil → PC: el usuario tocó un botón. */
export interface ButtonPressMsg {
  t: "button:press";
  buttonId: string;
  /** Marca de tiempo del cliente (ms) para medir latencia. */
  ts: number;
}

/** PC → móvil: resultado/ack de ejecutar una acción. */
export interface ActionResultMsg {
  t: "action:result";
  buttonId: string;
  ok: boolean;
  error?: string;
}

/** PC → móvil: cambios de estado de uno o más botones. */
export interface StateUpdateMsg {
  t: "state:update";
  states: ButtonState[];
}

/** Heartbeat. `ping` lleva ts del emisor; `pong` lo devuelve para medir RTT. */
export interface PingMsg {
  t: "ping";
  ts: number;
}
export interface PongMsg {
  t: "pong";
  ts: number;
}

export type ErrorCode =
  | "bad_protocol"
  | "unauthorized"
  | "pairing_failed"
  | "unknown_button"
  | "action_failed"
  | "invalid_edit"
  | "internal";

/** PC → móvil: error de protocolo, auth o ejecución. */
export interface ErrorMsg {
  t: "error";
  code: ErrorCode;
  message: string;
}

/** Cualquier mensaje del protocolo. */
export type Message =
  | HelloMsg
  | PairMsg
  | PairedMsg
  | AuthMsg
  | AuthedMsg
  | LayoutSyncMsg
  | LayoutEditMsg
  | AppsListMsg
  | AppsListResultMsg
  | ButtonPressMsg
  | ActionResultMsg
  | StateUpdateMsg
  | PingMsg
  | PongMsg
  | ErrorMsg;

export type MessageType = Message["t"];

// ---------------------------------------------------------------------------
// Helpers de (de)serialización
// ---------------------------------------------------------------------------

export function encode(msg: Message): string {
  return JSON.stringify(msg);
}

/** Decodifica de forma defensiva; lanza si no parece un mensaje válido. */
export function decode(raw: string): Message {
  const obj = JSON.parse(raw);
  if (!obj || typeof obj.t !== "string") {
    throw new Error("Mensaje inválido: falta el discriminador 't'.");
  }
  return obj as Message;
}

/** Carga útil del QR de emparejamiento. */
export interface PairingQrPayload {
  host: string;
  port: number;
  pairingToken: string;
  /** Nombre legible del servidor/PC. */
  name: string;
  protocol: number;
}
