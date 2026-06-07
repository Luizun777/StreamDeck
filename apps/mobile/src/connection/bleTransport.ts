/**
 * BleTransport — transporte Bluetooth LE (rol CENTRAL) que implementa `ITransport`.
 *
 * EXPERIMENTAL / diferido (ver ADR-005): no existe aún un peripheral GATT viable en
 * Windows, así que este transporte no tiene contraparte funcional todavía. Se deja
 * como andamiaje para que, cuando exista un peripheral compatible, BLE funcione sin
 * tocar el protocolo ni las acciones.
 *
 * `react-native-ble-plx` se carga de forma perezosa (dependencia opcional, solo en
 * dev/EAS build). Si no está disponible, `connect()` falla con un mensaje claro.
 */
import { decode, encode, type Message } from "@streamdesck/protocol";
import type {
  ITransport,
  MessageHandler,
  StatusHandler,
  TransportStatus,
} from "@streamdesck/transport";

// UUIDs del servicio GATT de StreamDesck ("SD"=5344, "deck"=6465636b).
const SERVICE_UUID = "53440000-6465-636b-0000-000000000001";
const WRITE_UUID = "53440000-6465-636b-0000-000000000002";
const NOTIFY_UUID = "53440000-6465-636b-0000-000000000003";
const CHUNK = 180; // bytes por escritura, con margen bajo el MTU por defecto

function loadBle(): any {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require("react-native-ble-plx");
  } catch {
    return null;
  }
}

// NOTA: base64 robusto requiere Buffer/base64-js en un build real; aquí es andamiaje.
const g = globalThis as any;
const toB64 = (s: string): string =>
  g.Buffer ? g.Buffer.from(s, "utf8").toString("base64") : g.btoa(s);
const fromB64 = (b: string): string =>
  g.Buffer ? g.Buffer.from(b, "base64").toString("utf8") : g.atob(b);

export class BleTransport implements ITransport {
  private _status: TransportStatus = "idle";
  private readonly messageHandlers = new Set<MessageHandler>();
  private readonly statusHandlers = new Set<StatusHandler>();
  private manager: any = null;
  private device: any = null;
  private subscription: { remove(): void } | null = null;
  private rxBuffer = "";

  get status(): TransportStatus {
    return this._status;
  }

  async connect(): Promise<void> {
    const ble = loadBle();
    if (!ble) {
      this.setStatus("error");
      throw new Error("Bluetooth no disponible (requiere un dev build con react-native-ble-plx).");
    }
    this.setStatus("connecting");
    this.manager = new ble.BleManager();
    const device = await this.scanAndConnect();
    await device.discoverAllServicesAndCharacteristics();
    this.device = device;
    this.subscription = device.monitorCharacteristicForService(
      SERVICE_UUID,
      NOTIFY_UUID,
      (err: unknown, char: any) => {
        if (err || !char?.value) return;
        this.onChunk(fromB64(char.value));
      },
    );
    device.onDisconnected(() => this.setStatus("disconnected"));
    this.setStatus("connected");
  }

  send(msg: Message): void {
    if (!this.device || this._status !== "connected") {
      throw new Error("Bluetooth no conectado: no se puede enviar.");
    }
    const payload = `${encode(msg)}\n`;
    for (let i = 0; i < payload.length; i += CHUNK) {
      const chunk = payload.slice(i, i + CHUNK);
      void this.device.writeCharacteristicWithoutResponseForService(
        SERVICE_UUID,
        WRITE_UUID,
        toB64(chunk),
      );
    }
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
    this.subscription?.remove();
    this.subscription = null;
    try {
      this.device?.cancelConnection?.();
    } catch {
      /* noop */
    }
    this.device = null;
    this.manager?.destroy?.();
    this.manager = null;
    this.setStatus("disconnected");
  }

  /** Escanea por el servicio de StreamDesck y se conecta al primer peripheral. */
  private scanAndConnect(): Promise<any> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.manager?.stopDeviceScan?.();
        reject(new Error("No se encontró ninguna PC por Bluetooth."));
      }, 10000);
      this.manager.startDeviceScan([SERVICE_UUID], null, (err: unknown, device: any) => {
        if (err) {
          clearTimeout(timer);
          this.manager?.stopDeviceScan?.();
          reject(err instanceof Error ? err : new Error("Error al escanear Bluetooth."));
          return;
        }
        if (device) {
          clearTimeout(timer);
          this.manager.stopDeviceScan();
          device.connect().then(resolve, reject);
        }
      });
    });
  }

  private onChunk(text: string): void {
    this.rxBuffer += text;
    let nl: number;
    while ((nl = this.rxBuffer.indexOf("\n")) >= 0) {
      const line = this.rxBuffer.slice(0, nl);
      this.rxBuffer = this.rxBuffer.slice(nl + 1);
      if (!line) continue;
      try {
        const msg = decode(line);
        for (const h of this.messageHandlers) h(msg);
      } catch {
        /* línea incompleta/corrupta: ignorar */
      }
    }
  }

  private setStatus(status: TransportStatus): void {
    if (this._status === status) return;
    this._status = status;
    for (const h of this.statusHandlers) h(status);
  }
}
