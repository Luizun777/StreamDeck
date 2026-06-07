/**
 * Estado de dominio (OBS) → estados de botón (`ButtonState[]`) para `state:update`.
 * Puro y testeable. Permite reflejar "grabando / en vivo / escena activa / muteado"
 * en los botones del móvil.
 */
import type { ButtonState, ProfileConfig } from "@streamdesck/protocol";

export interface DomainState {
  recording: boolean;
  streaming: boolean;
  currentScene?: string;
  mutes: Record<string, boolean>;
}

export const EMPTY_DOMAIN: DomainState = {
  recording: false,
  streaming: false,
  mutes: {},
};

const RECORD_OPS = new Set(["toggleRecord", "startRecord", "stopRecord"]);
const STREAM_OPS = new Set(["toggleStream", "startStream", "stopStream"]);

/** Calcula el estado activo de cada botón con estado (solo acciones `obs`). */
export function computeButtonStates(profile: ProfileConfig, d: DomainState): ButtonState[] {
  const states: ButtonState[] = [];
  for (const page of profile.pages) {
    for (const b of page.buttons) {
      const a = b.action;
      if (a.type !== "obs") continue;
      let active: boolean | undefined;
      if (RECORD_OPS.has(a.op)) active = d.recording;
      else if (STREAM_OPS.has(a.op)) active = d.streaming;
      else if (a.op === "setScene") active = d.currentScene != null && a.target === d.currentScene;
      else if (a.op === "muteSource" && a.target) active = Boolean(d.mutes[a.target]);
      if (active !== undefined) states.push({ buttonId: b.id, active });
    }
  }
  return states;
}
