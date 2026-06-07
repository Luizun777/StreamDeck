/**
 * Store de conexión (zustand): maneja el transporte WiFi (WebSocket), el
 * handshake (pair/auth), el heartbeat (ping/pong + latencia), el layout
 * recibido y la reconexión con re-autenticación automática.
 */
import { Platform } from "react-native";
import { create } from "zustand";
import {
  WifiTransport,
  type ITransport,
  type TransportStatus,
  type WebSocketLike,
} from "@streamdesck/transport";
import { BleTransport } from "./bleTransport";
import {
  PROTOCOL_VERSION,
  type DeviceInfo,
  type InstalledApp,
  type LayoutEditMsg,
  type Message,
  type ProfileConfig,
} from "@streamdesck/protocol";
import { clearSession, getDeviceId, loadSession, saveSession } from "./storage";

interface Creds {
  host: string;
  port: number;
  device: DeviceInfo;
  sessionToken?: string;
  pairingToken?: string;
}

interface ConnectionState {
  status: TransportStatus;
  latencyMs: number | null;
  profile: ProfileConfig | null;
  activePageId: string | null;
  rev: number;
  serverName: string | null;
  error: string | null;
  buttonStates: Record<string, { active?: boolean; value?: string }>;
  /** Feedback efímero por botón tras `action:result` (flash verde / shake rojo). */
  transient: Record<string, "success" | "error">;
  toast: { message: string; kind: "error" | "success" } | null;
  transportMode: "wifi" | "ble";
  apps: InstalledApp[];
  sendEdit: (msg: LayoutEditMsg) => void;
  requestApps: () => void;
  clearToast: () => void;
  reconnect: () => void;
  setTransportMode: (mode: "wifi" | "ble") => void;
  connectWithPairing: (
    host: string,
    port: number,
    pairingToken: string,
    name?: string,
  ) => Promise<void>;
  connectWithSession: (host: string, port: number, sessionToken: string) => Promise<void>;
  tryAutoConnect: () => Promise<boolean>;
  pressButton: (buttonId: string) => void;
  forget: () => Promise<void>;
}

// --- Estado de módulo (fuera de React) -------------------------------------
let transport: ITransport | null = null;
let creds: Creds | null = null;
let heartbeat: ReturnType<typeof setInterval> | null = null;
let transportMode: "wifi" | "ble" = "wifi";

const createSocket = (url: string): WebSocketLike => new WebSocket(url) as unknown as WebSocketLike;

async function deviceInfo(): Promise<DeviceInfo> {
  const platform: DeviceInfo["platform"] =
    Platform.OS === "ios" ? "ios" : Platform.OS === "android" ? "android" : "other";
  return { deviceId: await getDeviceId(), name: `${Platform.OS} · StreamDesck`, platform };
}

function stopHeartbeat() {
  if (heartbeat) {
    clearInterval(heartbeat);
    heartbeat = null;
  }
}

function startHeartbeat() {
  stopHeartbeat();
  const tick = () => {
    if (transport?.status === "connected") {
      try {
        transport.send({ t: "ping", ts: Date.now() });
      } catch {
        /* se reintentará al reconectar */
      }
    }
  };
  tick();
  heartbeat = setInterval(tick, 5000);
}

/** Envía hello + (auth | pair) según las credenciales actuales. */
function sendHandshake() {
  if (!transport || !creds) return;
  transport.send({ t: "hello", protocol: PROTOCOL_VERSION, device: creds.device });
  if (creds.sessionToken) {
    transport.send({ t: "auth", sessionToken: creds.sessionToken, device: creds.device });
  } else if (creds.pairingToken) {
    transport.send({ t: "pair", pairingToken: creds.pairingToken, device: creds.device });
  }
}

export const useConnection = create<ConnectionState>((set, get) => {
  function handleMessage(m: Message) {
    switch (m.t) {
      case "paired":
        if (creds) {
          creds.sessionToken = m.sessionToken;
          creds.pairingToken = undefined;
          void saveSession({ sessionToken: m.sessionToken, host: creds.host, port: creds.port });
        }
        set({ status: "connected", error: null });
        startHeartbeat();
        break;
      case "authed":
        set({ status: "connected", error: null });
        startHeartbeat();
        break;
      case "layout:sync":
        set({ profile: m.profile, activePageId: m.activePageId, rev: m.rev });
        break;
      case "state:update": {
        const next = { ...get().buttonStates };
        for (const s of m.states) next[s.buttonId] = { active: s.active, value: s.value };
        set({ buttonStates: next });
        break;
      }
      case "apps:list:result":
        set({ apps: m.apps });
        break;
      case "pong":
        set({ latencyMs: Math.max(0, Date.now() - m.ts) });
        break;
      case "action:result": {
        const kind = m.ok ? "success" : "error";
        const id = m.buttonId;
        set({ transient: { ...get().transient, [id]: kind } });
        if (!m.ok) set({ toast: { message: m.error ?? "La acción falló.", kind: "error" } });
        // Limpia el feedback tras la animación (shake 300ms / flash 320ms).
        setTimeout(
          () => {
            const cur = { ...get().transient };
            if (cur[id] === kind) {
              delete cur[id];
              set({ transient: cur });
            }
          },
          kind === "error" ? 380 : 360,
        );
        break;
      }
      case "error":
        set({ error: m.message });
        break;
      default:
        break;
    }
  }

  function makeTransport(host: string, port: number) {
    transport?.disconnect();
    const t: ITransport =
      transportMode === "ble"
        ? new BleTransport()
        : new WifiTransport({ url: `ws://${host}:${port}`, createSocket });
    t.onMessage(handleMessage);
    t.onStatus((s) => {
      set({ status: s });
      // Al (re)conectar el socket, (re)autentica automáticamente.
      if (s === "connected") sendHandshake();
    });
    transport = t;
    return t;
  }

  /** Espera el desenlace del handshake (paired/authed/error o timeout). */
  function waitForHandshake(t: ITransport): Promise<void> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        off();
        reject(new Error("Tiempo de espera agotado. Revisa la red y el firewall."));
      }, 8000);
      const off = t.onMessage((m) => {
        if (m.t === "paired" || m.t === "authed") {
          clearTimeout(timer);
          off();
          resolve();
        } else if (m.t === "error") {
          clearTimeout(timer);
          off();
          reject(new Error(m.message));
        }
      });
    });
  }

  async function run(c: Creds): Promise<void> {
    creds = c;
    const t = makeTransport(c.host, c.port);
    set({ status: "connecting", error: null, latencyMs: null, serverName: null, buttonStates: {} });
    const handshake = waitForHandshake(t);
    try {
      await t.connect();
      await handshake;
    } catch (err) {
      t.disconnect();
      stopHeartbeat();
      const message = err instanceof Error ? err.message : "No se pudo conectar";
      set({ status: "error", error: message });
      throw new Error(message);
    }
  }

  return {
    status: "idle",
    latencyMs: null,
    profile: null,
    activePageId: null,
    rev: 0,
    serverName: null,
    error: null,
    buttonStates: {},
    transient: {},
    toast: null,
    transportMode: "wifi",
    apps: [],

    setTransportMode: (mode) => {
      transportMode = mode;
      set({ transportMode: mode });
    },

    sendEdit: (msg) => {
      try {
        transport?.send(msg);
      } catch {
        /* sin conexión: el cambio se reintenta al reconectar */
      }
    },

    requestApps: () => {
      try {
        transport?.send({ t: "apps:list" });
      } catch {
        /* sin conexión */
      }
    },

    clearToast: () => set({ toast: null }),

    reconnect: () => {
      if (creds) {
        void run(creds).catch(() => {
          /* el estado de error ya se refleja en el store */
        });
      } else {
        void get().tryAutoConnect();
      }
    },

    connectWithPairing: (host, port, pairingToken, name) =>
      deviceInfo().then((device) => {
        set({ serverName: name ?? null });
        return run({ host, port, device, pairingToken });
      }),

    connectWithSession: (host, port, sessionToken) =>
      deviceInfo().then((device) => run({ host, port, device, sessionToken })),

    tryAutoConnect: async () => {
      const saved = await loadSession();
      if (!saved) return false;
      try {
        await get().connectWithSession(saved.host, saved.port, saved.sessionToken);
        return true;
      } catch {
        return false;
      }
    },

    pressButton: (buttonId) => {
      try {
        transport?.send({ t: "button:press", buttonId, ts: Date.now() });
      } catch {
        /* sin conexión: el botón mostrará el estado */
      }
    },

    forget: async () => {
      stopHeartbeat();
      transport?.disconnect();
      transport = null;
      creds = null;
      await clearSession();
      set({
        status: "idle",
        profile: null,
        activePageId: null,
        latencyMs: null,
        error: null,
        buttonStates: {},
      });
    },
  };
});
