/**
 * StreamDesck — Servidor de escritorio (Electron, Windows).
 *
 * Servidor WebSocket (emparejamiento + auth por token + heartbeat + layout:sync),
 * descubrimiento mDNS, QR de emparejamiento, ejecución de acciones (Fase 3),
 * edición de layout (Fase 4) y, en Fase 5, icono de bandeja con estado +
 * gestión de dispositivos (olvidar/revocar) y ciclo de vida residente.
 */
import { app, BrowserWindow, ipcMain, Menu, Tray, type MenuItemConstructorOptions } from "electron";
import * as path from "node:path";
import { DEFAULT_PORT, type PairingQrPayload, PROTOCOL_VERSION } from "@streamdesck/protocol";
import { SessionStore } from "./store";
import { StreamDeckServer } from "./server";
import { advertise, type Advertisement } from "./discovery";
import { makePairingQrDataUrl } from "./qr";
import { getDeviceName, getLocalIp } from "./net";
import { DEFAULT_PROFILE } from "./defaultProfile";
import { ProfileStore } from "./profileStore";
import { ActionDispatcher } from "./actions/dispatcher";
import { ObsController } from "./actions/obs";
import { EMPTY_DOMAIN, computeButtonStates } from "./actions/state";
import { makeTrayIcon } from "./trayIcon";
import type { StatusPayload } from "./preload";

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let server: StreamDeckServer | null = null;
let store: SessionStore | null = null;
let ad: Advertisement | null = null;
let obs: ObsController | null = null;
let isQuitting = false;

async function buildStatus(): Promise<StatusPayload> {
  const ip = getLocalIp();
  const name = getDeviceName();
  const pairingToken = store?.getPairingToken() ?? "";
  const payload: PairingQrPayload = {
    host: ip,
    port: DEFAULT_PORT,
    pairingToken,
    name,
    protocol: PROTOCOL_VERSION,
  };
  const qrDataUrl = await makePairingQrDataUrl(payload);
  return {
    port: DEFAULT_PORT,
    ip,
    name,
    qrDataUrl,
    pairingToken,
    connected: server?.connectedCount ?? 0,
    devices: (store?.listDevices() ?? []).map((d) => ({
      deviceId: d.deviceId,
      name: d.name,
      platform: d.platform,
    })),
  };
}

async function pushStatus(): Promise<void> {
  const status = await buildStatus();
  mainWindow?.webContents.send("status", status);
  refreshTray();
}

async function forgetDevice(deviceId: string): Promise<void> {
  store?.removeDevice(deviceId);
  server?.disconnectDevice(deviceId);
  await pushStatus();
}

function showWindow(): void {
  if (mainWindow) {
    mainWindow.show();
    mainWindow.focus();
  } else {
    createWindow();
  }
}

function refreshTray(): void {
  if (!tray) return;
  const devices = store?.listDevices() ?? [];
  const connected = server?.connectedCount ?? 0;
  const template: MenuItemConstructorOptions[] = [
    { label: `${connected} dispositivo(s) conectado(s)`, enabled: false },
    { type: "separator" },
    { label: "Abrir StreamDesck", click: () => showWindow() },
    {
      label: "Regenerar código",
      click: () => {
        const code = store?.regeneratePairingToken();
        console.log(`[StreamDesck] Código regenerado: ${code}`);
        void pushStatus();
      },
    },
  ];
  if (devices.length) {
    template.push(
      { type: "separator" },
      {
        label: "Olvidar dispositivo",
        submenu: devices.map((d) => ({
          label: `${d.name} (${d.platform})`,
          click: () => void forgetDevice(d.deviceId),
        })),
      },
    );
  }
  template.push(
    { type: "separator" },
    {
      label: "Salir",
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  );
  tray.setContextMenu(Menu.buildFromTemplate(template));
  tray.setToolTip(`StreamDesck — ${connected} conectado(s)`);
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 460,
    height: 680,
    resizable: false,
    backgroundColor: "#0B0E14",
    title: "StreamDesck — Servidor",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  mainWindow.removeMenu();
  void mainWindow.loadFile(path.join(__dirname, "..", "src", "renderer", "index.html"));
  mainWindow.webContents.on("did-finish-load", () => {
    void pushStatus();
  });
  // Cerrar la ventana la oculta en la bandeja (no cierra la app).
  mainWindow.on("close", (e) => {
    if (!isQuitting) {
      e.preventDefault();
      mainWindow?.hide();
    }
  });
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

void app.whenReady().then(async () => {
  store = new SessionStore(path.join(app.getPath("userData"), "devices.json"));
  console.log(`[StreamDesck] Código de emparejamiento: ${store.getPairingToken()}`);
  const profiles = new ProfileStore(
    path.join(app.getPath("userData"), "profile.json"),
    DEFAULT_PROFILE,
  );

  obs = new ObsController();
  const dispatcher = new ActionDispatcher({ obs });

  server = new StreamDeckServer({
    port: DEFAULT_PORT,
    store,
    profiles,
    onButtonPress: (action, buttonId, device) => {
      console.log(`[StreamDesck] ${action.type} ← "${buttonId}" (${device.name})`);
      return dispatcher.execute(action);
    },
  });

  // Reflejar el estado de OBS (grabando / en vivo / escena / mute) en los botones.
  const pushButtonStates = () =>
    server?.broadcastState(computeButtonStates(profiles.get(), obs?.getState() ?? EMPTY_DOMAIN));
  obs.on("state", () => pushButtonStates());

  for (const ev of ["paired", "authed", "disconnect", "connection"] as const) {
    server.on(ev, () => void pushStatus());
  }
  for (const ev of ["paired", "authed", "layout-changed"] as const) {
    server.on(ev, () => pushButtonStates());
  }
  await server.start();
  console.log(`[StreamDesck] Servidor WebSocket escuchando en :${DEFAULT_PORT}`);

  ad = advertise({ port: DEFAULT_PORT, name: getDeviceName() });

  tray = new Tray(makeTrayIcon());
  tray.on("click", () => showWindow());
  refreshTray();

  createWindow();

  ipcMain.handle("regenerate-token", async () => {
    const code = store?.regeneratePairingToken();
    console.log(`[StreamDesck] Código regenerado: ${code}`);
    await pushStatus();
  });
  ipcMain.handle("forget-device", async (_e, deviceId: string) => {
    await forgetDevice(deviceId);
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

// Mantener la app viva en la bandeja aunque se cierre la ventana.
app.on("window-all-closed", () => {
  /* no-op: la app reside en la bandeja del sistema */
});

app.on("before-quit", () => {
  isQuitting = true;
  ad?.stop();
  void server?.stop();
});
