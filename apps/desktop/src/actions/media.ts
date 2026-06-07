/**
 * Ejecutor de la acción `media`: teclas multimedia y de volumen del sistema.
 * Prefiere nut.js si carga; si no, usa el fallback de Windows (keybd_event vía
 * PowerShell), sin dependencias nativas. Ver ADR-002.
 */
import { loadNut } from "./nut";
import { MEDIA_VK, sendVirtualKeys } from "./winInput";

const NUT_MEDIA: Record<string, string> = {
  playPause: "AudioPlay",
  next: "AudioNext",
  previous: "AudioPrev",
  stop: "AudioStop",
  volumeUp: "AudioVolUp",
  volumeDown: "AudioVolDown",
  mute: "AudioMute",
};

export async function runMedia(op: string): Promise<void> {
  if (MEDIA_VK[op] === undefined) throw new Error(`Acción multimedia desconocida: ${op}`);

  // 1) nut.js (si el addon nativo está disponible).
  const nut = loadNut();
  if (nut) {
    try {
      const name = NUT_MEDIA[op];
      const key = name ? nut.Key[name] : undefined;
      if (key !== undefined) {
        await nut.keyboard.pressKey(key);
        await nut.keyboard.releaseKey(key);
        return;
      }
    } catch {
      // cae al fallback de Windows
    }
  }

  // 2) Fallback Windows (sin dependencias nativas).
  await sendVirtualKeys([MEDIA_VK[op]]);
}
