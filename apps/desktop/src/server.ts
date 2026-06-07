/**
 * StreamDeckServer — servidor WebSocket del protocolo StreamDesck.
 *
 * Independiente de Electron (para poder ejecutarse/probarse bajo Node puro).
 * Implementa el handshake: hello / pair / auth, valida el token de sesión en
 * cada mensaje, envía `layout:sync` al autenticar, responde al heartbeat
 * (ping → pong) y delega `button:press` a un ejecutor de acciones (Fase 3).
 */
import { EventEmitter } from "node:events";
import { WebSocketServer, type WebSocket } from "ws";
import {
  PROTOCOL_VERSION,
  decode,
  encode,
  type ButtonAction,
  type ButtonConfig,
  type ButtonState,
  type LayoutEditMsg,
  type Message,
} from "@streamdesck/protocol";
import { SessionStore, type PairedDevice } from "./store";
import { ProfileStore } from "./profileStore";
import { DEFAULT_ACTIVE_PAGE, DEFAULT_PROFILE } from "./defaultProfile";
import { listInstalledApps } from "./apps";

export interface ServerOptions {
  port: number;
  store: SessionStore;
  /** Perfil/layout activo persistente. Por defecto: en memoria con DEFAULT_PROFILE. */
  profiles?: ProfileStore;
  activePageId?: string;
  /** Ejecutor de acciones (Fase 3). Recibe la acción ya resuelta del botón. */
  onButtonPress?: (
    action: ButtonAction,
    buttonId: string,
    device: PairedDevice,
  ) => Promise<void> | void;
}

interface ClientState {
  authed: boolean;
  device?: PairedDevice;
}

export class StreamDeckServer extends EventEmitter {
  private wss: WebSocketServer | null = null;
  private readonly clients = new Map<WebSocket, ClientState>();
  private readonly buttonIndex = new Map<string, ButtonConfig>();
  private readonly profiles: ProfileStore;
  private readonly opts: Required<Omit<ServerOptions, "onButtonPress" | "profiles">> &
    Pick<ServerOptions, "onButtonPress">;

  constructor(opts: ServerOptions) {
    super();
    this.opts = {
      port: opts.port,
      store: opts.store,
      activePageId: opts.activePageId ?? DEFAULT_ACTIVE_PAGE,
      onButtonPress: opts.onButtonPress,
    };
    this.profiles = opts.profiles ?? new ProfileStore(undefined, DEFAULT_PROFILE);
    this.rebuildIndex();
  }

  /** Perfil/layout activo (fuente de verdad). */
  get profile() {
    return this.profiles.get();
  }

  private rebuildIndex(): void {
    this.buttonIndex.clear();
    for (const page of this.profiles.get().pages) {
      for (const button of page.buttons) this.buttonIndex.set(button.id, button);
    }
  }

  get connectedCount(): number {
    let n = 0;
    for (const s of this.clients.values()) if (s.authed) n++;
    return n;
  }

  start(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.wss = new WebSocketServer({ port: this.opts.port });
      this.wss.on("listening", () => {
        this.emit("listening", this.opts.port);
        resolve();
      });
      this.wss.on("error", (err) => {
        this.emit("error", err);
        reject(err);
      });
      this.wss.on("connection", (socket) => this.handleConnection(socket));
    });
  }

  stop(): Promise<void> {
    return new Promise((resolve) => {
      for (const socket of this.clients.keys()) socket.close();
      this.clients.clear();
      if (!this.wss) return resolve();
      this.wss.close(() => resolve());
      this.wss = null;
    });
  }

  private handleConnection(socket: WebSocket): void {
    this.clients.set(socket, { authed: false });
    this.emit("connection");

    socket.on("message", (raw: unknown) => {
      let msg: Message;
      try {
        msg = decode(String(raw));
      } catch {
        return; // payload malformado: ignorar
      }
      this.handleMessage(socket, msg);
    });

    socket.on("close", () => {
      const state = this.clients.get(socket);
      this.clients.delete(socket);
      if (state?.device) this.emit("disconnect", state.device);
    });

    socket.on("error", () => {
      this.clients.delete(socket);
    });
  }

  private handleMessage(socket: WebSocket, msg: Message): void {
    const state = this.clients.get(socket);
    if (!state) return;
    const { store } = this.opts;

    switch (msg.t) {
      case "hello": {
        if (msg.protocol !== PROTOCOL_VERSION) {
          this.send(socket, {
            t: "error",
            code: "bad_protocol",
            message: `Versión de protocolo incompatible (servidor ${PROTOCOL_VERSION}).`,
          });
          socket.close();
        }
        return;
      }

      case "pair": {
        if (!store.verifyPairing(msg.pairingToken)) {
          this.send(socket, {
            t: "error",
            code: "pairing_failed",
            message: "Token de emparejamiento inválido o vencido.",
          });
          socket.close();
          return;
        }
        const device = store.createSession(msg.device);
        state.authed = true;
        state.device = device;
        this.send(socket, { t: "paired", sessionToken: device.sessionToken });
        this.sendLayout(socket);
        this.emit("paired", device);
        return;
      }

      case "auth": {
        const device = store.verifySession(msg.sessionToken);
        if (!device) {
          this.send(socket, {
            t: "error",
            code: "unauthorized",
            message: "Token de sesión inválido. Vuelve a emparejar.",
          });
          socket.close();
          return;
        }
        state.authed = true;
        state.device = device;
        this.send(socket, { t: "authed" });
        this.sendLayout(socket);
        this.emit("authed", device);
        return;
      }

      case "ping": {
        this.send(socket, { t: "pong", ts: msg.ts });
        return;
      }

      default: {
        // A partir de aquí se exige autenticación.
        if (!state.authed || !state.device) {
          this.send(socket, {
            t: "error",
            code: "unauthorized",
            message: "No autenticado.",
          });
          socket.close();
          return;
        }
        if (msg.t === "button:press") {
          void this.runButton(socket, msg.buttonId, state.device);
          return;
        }
        if (msg.t === "apps:list") {
          this.send(socket, { t: "apps:list:result", apps: listInstalledApps() });
          return;
        }
        switch (msg.t) {
          case "layout:upsertButton":
          case "layout:deleteButton":
          case "layout:moveButton":
          case "layout:addPage":
          case "layout:renamePage":
          case "layout:deletePage":
            this.applyEdit(socket, msg);
            break;
          default:
            break;
        }
        return;
      }
    }
  }

  private applyEdit(socket: WebSocket, msg: LayoutEditMsg): void {
    let ok = false;
    switch (msg.t) {
      case "layout:upsertButton":
        ok = this.profiles.upsertButton(msg.pageId, msg.button, msg.index);
        break;
      case "layout:deleteButton":
        ok = this.profiles.deleteButton(msg.pageId, msg.buttonId);
        break;
      case "layout:moveButton":
        ok = this.profiles.moveButton(msg.pageId, msg.buttonId, msg.toIndex);
        break;
      case "layout:addPage":
        ok = this.profiles.addPage(msg.name, msg.rows, msg.cols);
        break;
      case "layout:renamePage":
        ok = this.profiles.renamePage(msg.pageId, msg.name);
        break;
      case "layout:deletePage":
        ok = this.profiles.deletePage(msg.pageId);
        break;
    }
    if (!ok) {
      this.send(socket, {
        t: "error",
        code: "invalid_edit",
        message: "No se pudo aplicar el cambio al layout.",
      });
      return;
    }
    this.rebuildIndex();
    this.broadcastLayout();
    this.emit("layout-changed");
  }

  private async runButton(
    socket: WebSocket,
    buttonId: string,
    device: PairedDevice,
  ): Promise<void> {
    const button = this.buttonIndex.get(buttonId);
    if (!button) {
      this.send(socket, { t: "action:result", buttonId, ok: false, error: "Botón desconocido." });
      return;
    }
    try {
      await this.opts.onButtonPress?.(button.action, buttonId, device);
      this.emit("button", buttonId, device);
      this.send(socket, { t: "action:result", buttonId, ok: true });
    } catch (err) {
      this.send(socket, {
        t: "action:result",
        buttonId,
        ok: false,
        error: err instanceof Error ? err.message : "Error de acción",
      });
    }
  }

  /** Envía un mensaje a todos los clientes autenticados. */
  broadcast(msg: Message): void {
    for (const [socket, state] of this.clients) {
      if (state.authed) this.send(socket, msg);
    }
  }

  /** Difunde estados de botón (state:update) a los clientes autenticados. */
  broadcastState(states: ButtonState[]): void {
    if (states.length) this.broadcast({ t: "state:update", states });
  }

  /** Cierra las conexiones de un dispositivo (al revocar/olvidar). */
  disconnectDevice(deviceId: string): void {
    for (const [socket, state] of this.clients) {
      if (state.device?.deviceId === deviceId) {
        this.clients.delete(socket);
        socket.close();
      }
    }
  }

  private sendLayout(socket: WebSocket): void {
    this.send(socket, {
      t: "layout:sync",
      profile: this.profiles.get(),
      activePageId: this.opts.activePageId,
      rev: this.profiles.getRev(),
    });
  }

  /** Reenvía el layout actualizado a todos los clientes autenticados. */
  private broadcastLayout(): void {
    this.broadcast({
      t: "layout:sync",
      profile: this.profiles.get(),
      activePageId: this.opts.activePageId,
      rev: this.profiles.getRev(),
    });
  }

  private send(socket: WebSocket, msg: Message): void {
    if (socket.readyState === socket.OPEN) socket.send(encode(msg));
  }
}
