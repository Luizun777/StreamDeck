/**
 * Ejecutor de la acción `hotkey`: simula una combinación de teclas.
 * Prefiere nut.js si su addon nativo carga; si no, usa el fallback de Windows
 * (keybd_event vía PowerShell), sin dependencias nativas. Ver ADR-002.
 */
import { toNutKeyName } from "./keymap";
import { loadNut } from "./nut";
import { sendVirtualKeys, toVk } from "./winInput";

export async function runHotkey(keys: string[]): Promise<void> {
  if (!keys.length) throw new Error("Atajo vacío.");

  // 1) nut.js (si el addon nativo está disponible).
  const nut = loadNut();
  if (nut) {
    try {
      const mapped = keys.map((k) => {
        const name = toNutKeyName(k);
        return name ? nut.Key[name] : undefined;
      });
      if (!mapped.some((k: unknown) => k === undefined)) {
        await nut.keyboard.pressKey(...mapped);
        await nut.keyboard.releaseKey(...mapped.slice().reverse());
        return;
      }
    } catch {
      // cae al fallback de Windows
    }
  }

  // 2) Fallback Windows (sin dependencias nativas).
  const vks = keys.map(toVk);
  if (vks.some((v) => v === undefined)) throw new Error(`Atajo no soportado: ${keys.join("+")}`);
  await sendVirtualKeys(vks as number[]);
}
