/**
 * StreamDesck — Capa de transporte intercambiable.
 *
 * El resto de la app habla con `ITransport`, no con WebSocket ni con Bluetooth.
 * Hoy se usa `WifiTransport` (WebSocket en LAN). En la Fase 2 se añadirá
 * `BleTransport` (BLE) implementando la MISMA interfaz, sin tocar la lógica de
 * acciones ni el protocolo.
 */

import { type Message, decode, encode } from "@streamdesck/protocol";

export type TransportStatus =
  | "idle"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "disconnected"
  | "error";

export type MessageHandler = (msg: Message) => void;
export type StatusHandler = (status: TransportStatus) => void;

/** Contrato único para cualquier medio (WiFi hoy, BLE en Fase 2). */
export interface ITransport {
  readonly status: TransportStatus;
  connect(): Promise<void>;
  send(msg: Message): void;
  onMessage(handler: MessageHandler): () => void;
  onStatus(handler: StatusHandler): () => void;
  disconnect(): void;
}

/** Constructor de WebSocket mínimo, común a Node (`ws`) y React Native (global). */
export interface WebSocketLike {
  send(data: string): void;
  close(): void;
  onopen: ((ev: unknown) => void) | null;
  onclose: ((ev: unknown) => void) | null;
  onerror: ((ev: unknown) => void) | null;
  onmessage: ((ev: { data: unknown }) => void) | null;
}
export type WebSocketFactory = (url: string) => WebSocketLike;

export interface WifiTransportOptions {
  url: string;
  /** Inyecta el WebSocket: `ws` en Node, `global.WebSocket` en RN. */
  createSocket: WebSocketFactory;
  /** Reconexión automática (por defecto: activada). */
  autoReconnect?: boolean;
  /** Retardo base de reconexión en ms (backoff exponencial). */
  reconnectBaseMs?: number;
  /** Retardo máximo de reconexión en ms. */
  reconnectMaxMs?: number;
}

/**
 * Transporte WiFi sobre WebSocket, isomórfico (Node + React Native).
 * Maneja reconexión con backoff exponencial.
 */
export class WifiTransport implements ITransport {
  private socket: WebSocketLike | null = null;
  private _status: TransportStatus = "idle";
  private readonly messageHandlers = new Set<MessageHandler>();
  private readonly statusHandlers = new Set<StatusHandler>();
  private reconnectAttempts = 0;
  private reconnectTimer: number | null = null;
  private manualClose = false;

  private readonly url: string;
  private readonly createSocket: WebSocketFactory;
  private readonly autoReconnect: boolean;
  private readonly reconnectBaseMs: number;
  private readonly reconnectMaxMs: number;

  constructor(opts: WifiTransportOptions) {
    this.url = opts.url;
    this.createSocket = opts.createSocket;
    this.autoReconnect = opts.autoReconnect ?? true;
    this.reconnectBaseMs = opts.reconnectBaseMs ?? 500;
    this.reconnectMaxMs = opts.reconnectMaxMs ?? 10_000;
  }

  get status(): TransportStatus {
    return this._status;
  }

  connect(): Promise<void> {
    this.manualClose = false;
    return new Promise((resolve, reject) => {
      this.setStatus(this.reconnectAttempts > 0 ? "reconnecting" : "connecting");
      let settled = false;
      const socket = this.createSocket(this.url);
      this.socket = socket;

      socket.onopen = () => {
        this.reconnectAttempts = 0;
        this.setStatus("connected");
        if (!settled) {
          settled = true;
          resolve();
        }
      };

      socket.onmessage = (ev) => {
        if (typeof ev.data !== "string") return;
        let msg: Message;
        try {
          msg = decode(ev.data);
        } catch {
          return; // ignora payloads malformados
        }
        for (const handler of this.messageHandlers) handler(msg);
      };

      socket.onerror = () => {
        this.setStatus("error");
        if (!settled) {
          settled = true;
          reject(new Error(`No se pudo conectar a ${this.url}`));
        }
      };

      socket.onclose = () => {
        this.socket = null;
        if (this.manualClose) {
          this.setStatus("disconnected");
          return;
        }
        if (this.autoReconnect) {
          this.scheduleReconnect();
        } else {
          this.setStatus("disconnected");
        }
      };
    });
  }

  send(msg: Message): void {
    if (!this.socket || this._status !== "connected") {
      throw new Error("Transporte no conectado: no se puede enviar.");
    }
    this.socket.send(encode(msg));
  }

  onMessage(handler: MessageHandler): () => void {
    this.messageHandlers.add(handler);
    return () => this.messageHandlers.delete(handler);
  }

  onStatus(handler: StatusHandler): () => void {
    this.statusHandlers.add(handler);
    return () => this.statusHandlers.delete(handler);
  }

  disconnect(): void {
    this.manualClose = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.socket?.close();
    this.socket = null;
    this.setStatus("disconnected");
  }

  private scheduleReconnect(): void {
    this.setStatus("reconnecting");
    const delay = Math.min(this.reconnectBaseMs * 2 ** this.reconnectAttempts, this.reconnectMaxMs);
    this.reconnectAttempts += 1;
    this.reconnectTimer = setTimeout(() => {
      this.connect().catch(() => {
        /* el onclose reprogramará el siguiente intento */
      });
    }, delay);
  }

  private setStatus(status: TransportStatus): void {
    if (this._status === status) return;
    this._status = status;
    for (const handler of this.statusHandlers) handler(status);
  }
}
