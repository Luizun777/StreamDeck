/**
 * Almacén de emparejamiento y sesiones (persistido en disco).
 *
 * - Token de emparejamiento: efímero, se regenera al arrancar; viaja en el QR.
 * - Token de sesión: persistente por dispositivo; el móvil lo guarda y reusa.
 *
 * Ver ADR-004 (docs/adr/ADR-004-seguridad-tokens.md).
 */
import { randomBytes, randomInt } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { DeviceInfo } from "@streamdesck/protocol";

export interface PairedDevice {
  deviceId: string;
  name: string;
  platform: DeviceInfo["platform"];
  sessionToken: string;
  pairedAt: number;
}

interface StoreFile {
  devices: PairedDevice[];
}

function token(bytes: number): string {
  return randomBytes(bytes).toString("hex");
}

/** Código de emparejamiento de 6 dígitos (000000–999999), aleatorio criptográfico.
 *  Es corto a propósito (se teclea/escanea); la seguridad real la da el token de
 *  sesión largo que se entrega tras emparejar. Regenerable desde la bandeja. */
function pairingCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export class SessionStore {
  private devices = new Map<string, PairedDevice>();
  private pairingToken: string;

  constructor(
    private readonly filePath: string,
    /** Inyectable para pruebas; por defecto Date.now. */
    private readonly now: () => number = () => Date.now(),
  ) {
    this.pairingToken = pairingCode();
    this.load();
  }

  // --- Token de emparejamiento (efímero) -----------------------------------
  getPairingToken(): string {
    return this.pairingToken;
  }

  regeneratePairingToken(): string {
    this.pairingToken = pairingCode();
    return this.pairingToken;
  }

  verifyPairing(candidate: string): boolean {
    return candidate.length > 0 && candidate === this.pairingToken;
  }

  // --- Sesiones por dispositivo (persistentes) -----------------------------
  /** Empareja un dispositivo y devuelve su token de sesión persistente. */
  createSession(device: DeviceInfo): PairedDevice {
    const existing = this.devices.get(device.deviceId);
    const sessionToken = existing?.sessionToken ?? token(16);
    const record: PairedDevice = {
      deviceId: device.deviceId,
      name: device.name,
      platform: device.platform,
      sessionToken,
      pairedAt: this.now(),
    };
    this.devices.set(device.deviceId, record);
    this.save();
    return record;
  }

  /** Devuelve el dispositivo dueño de un token de sesión válido, o null. */
  verifySession(sessionToken: string): PairedDevice | null {
    if (!sessionToken) return null;
    for (const d of this.devices.values()) {
      if (d.sessionToken === sessionToken) return d;
    }
    return null;
  }

  removeDevice(deviceId: string): void {
    if (this.devices.delete(deviceId)) this.save();
  }

  listDevices(): PairedDevice[] {
    return [...this.devices.values()];
  }

  // --- Persistencia --------------------------------------------------------
  private load(): void {
    try {
      if (!existsSync(this.filePath)) return;
      const data = JSON.parse(readFileSync(this.filePath, "utf8")) as StoreFile;
      for (const d of data.devices ?? []) this.devices.set(d.deviceId, d);
    } catch {
      // archivo corrupto: empezar limpio (no es fatal)
    }
  }

  private save(): void {
    const dir = dirname(this.filePath);
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    const data: StoreFile = { devices: [...this.devices.values()] };
    writeFileSync(this.filePath, JSON.stringify(data, null, 2), "utf8");
  }
}
