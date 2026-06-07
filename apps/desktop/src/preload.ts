/**
 * Preload: expone una API mínima y segura al renderer (contextIsolation).
 */
import { contextBridge, ipcRenderer } from "electron";

export interface StatusPayload {
  port: number;
  ip: string;
  name: string;
  qrDataUrl: string;
  pairingToken: string;
  connected: number;
  devices: { deviceId: string; name: string; platform: string }[];
}

contextBridge.exposeInMainWorld("streamdesck", {
  onStatus(cb: (s: StatusPayload) => void): () => void {
    const handler = (_e: unknown, s: StatusPayload) => cb(s);
    ipcRenderer.on("status", handler);
    return () => ipcRenderer.removeListener("status", handler);
  },
  regenerateToken(): Promise<void> {
    return ipcRenderer.invoke("regenerate-token");
  },
  forgetDevice(deviceId: string): Promise<void> {
    return ipcRenderer.invoke("forget-device", deviceId);
  },
});
