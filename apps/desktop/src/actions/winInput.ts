/**
 * Entrada de teclado/multimedia en Windows SIN dependencias nativas: usa
 * `keybd_event` (user32.dll) vía PowerShell + Add-Type (compilación C# en runtime,
 * no requiere MSVC). Es el fallback de ADR-002 cuando nut.js no está disponible
 * (p. ej. su addon nativo no carga bajo Electron sin recompilar).
 */
import { spawn } from "node:child_process";

const KEYEVENTF_KEYUP = 2;

// Modificadores y teclas con nombre → códigos de tecla virtual (VK) de Windows.
const MOD_VK: Record<string, number> = {
  control: 0x11,
  ctrl: 0x11,
  ctl: 0x11,
  shift: 0x10,
  alt: 0x12,
  option: 0x12,
  meta: 0x5b,
  win: 0x5b,
  super: 0x5b,
  cmd: 0x5b,
  command: 0x5b,
};
const NAMED_VK: Record<string, number> = {
  enter: 0x0d,
  return: 0x0d,
  tab: 0x09,
  escape: 0x1b,
  esc: 0x1b,
  space: 0x20,
  spacebar: 0x20,
  backspace: 0x08,
  delete: 0x2e,
  del: 0x2e,
  up: 0x26,
  down: 0x28,
  left: 0x25,
  right: 0x27,
  home: 0x24,
  end: 0x23,
  pageup: 0x21,
  pagedown: 0x22,
  insert: 0x2d,
};

/** Nombre de tecla del protocolo → VK de Windows (o undefined si no soportada). */
export function toVk(token: string): number | undefined {
  const t = token.trim().toLowerCase();
  if (MOD_VK[t] !== undefined) return MOD_VK[t];
  if (NAMED_VK[t] !== undefined) return NAMED_VK[t];
  if (/^[a-z]$/.test(t)) return t.toUpperCase().charCodeAt(0); // A–Z = 0x41–0x5A
  if (/^[0-9]$/.test(t)) return t.charCodeAt(0); // 0–9 = 0x30–0x39
  const f = /^f([1-9]|1[0-9]|2[0-4])$/.exec(t);
  if (f) return 0x70 + (Number(f[1]) - 1); // F1 = 0x70
  return undefined;
}

/** Operación `media` del protocolo → VK multimedia de Windows. */
export const MEDIA_VK: Record<string, number> = {
  playPause: 0xb3,
  next: 0xb0,
  previous: 0xb1,
  stop: 0xb2,
  volumeUp: 0xaf,
  volumeDown: 0xae,
  mute: 0xad,
};

/** Presiona un combo (todas abajo, luego arriba en orden inverso) con keybd_event. */
export function sendVirtualKeys(vks: number[]): Promise<void> {
  if (!vks.length) return Promise.resolve();
  const def =
    "Add-Type -Namespace W -Name K -MemberDefinition '[DllImport(\"user32.dll\")] public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, System.UIntPtr dwExtraInfo);'";
  const down = vks.map((k) => `[W.K]::keybd_event(${k},0,0,[UIntPtr]::Zero)`).join(";");
  const up = [...vks]
    .reverse()
    .map((k) => `[W.K]::keybd_event(${k},0,${KEYEVENTF_KEYUP},[UIntPtr]::Zero)`)
    .join(";");
  const cmd = `${def}; ${down}; Start-Sleep -Milliseconds 25; ${up}`;
  return new Promise((resolve, reject) => {
    const child = spawn("powershell", ["-NoProfile", "-NonInteractive", "-Command", cmd], {
      windowsHide: true,
    });
    child.on("error", reject);
    child.on("exit", (code) =>
      code === 0 ? resolve() : reject(new Error("No se pudo enviar la tecla (keybd_event).")),
    );
  });
}
