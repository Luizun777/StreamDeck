/**
 * Enruta una `ButtonAction` al ejecutor correspondiente. Los ejecutores reales
 * son los por defecto; se pueden inyectar (deps) para pruebas headless.
 */
import type { ButtonAction, ObsAction } from "@streamdesck/protocol";
import { runHotkey } from "./hotkey";
import { runLaunch } from "./launch";
import { runMedia } from "./media";
import type { ObsLike } from "./obs";

export interface DispatcherDeps {
  runHotkey?: (keys: string[]) => Promise<void>;
  runLaunch?: (target: string, args?: string[]) => Promise<void>;
  runMedia?: (op: string) => Promise<void>;
  obs?: ObsLike;
}

export class ActionDispatcher {
  constructor(private readonly deps: DispatcherDeps = {}) {}

  execute(action: ButtonAction): Promise<void> {
    switch (action.type) {
      case "hotkey":
        return (this.deps.runHotkey ?? runHotkey)(action.keys);
      case "launch":
        return (this.deps.runLaunch ?? runLaunch)(action.target, action.args);
      case "media":
        return (this.deps.runMedia ?? runMedia)(action.op);
      case "obs":
        return this.runObs(action);
    }
  }

  private runObs(a: ObsAction): Promise<void> {
    const obs = this.deps.obs;
    if (!obs) return Promise.reject(new Error("OBS no está configurado en el servidor."));
    switch (a.op) {
      case "setScene":
        if (!a.target) return Promise.reject(new Error("Escena no especificada."));
        return obs.setScene(a.target);
      case "toggleRecord":
        return obs.toggleRecord();
      case "startRecord":
        return obs.startRecord();
      case "stopRecord":
        return obs.stopRecord();
      case "toggleStream":
        return obs.toggleStream();
      case "startStream":
        return obs.startStream();
      case "stopStream":
        return obs.stopStream();
      case "muteSource":
        if (!a.target) return Promise.reject(new Error("Fuente no especificada."));
        return obs.muteSource(a.target);
    }
  }
}
