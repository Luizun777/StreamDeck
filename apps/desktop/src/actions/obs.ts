/**
 * Controlador de OBS vía obs-websocket-js (v5). Se conecta bajo demanda a
 * `ws://127.0.0.1:4455`, ejecuta operaciones (escena, grabar, stream, mute) y
 * emite `state` (DomainState) cuando OBS cambia, para reflejarlo en los botones.
 */
import { EventEmitter } from "node:events";
import OBSWebSocket from "obs-websocket-js";
import type { DomainState } from "./state";

export interface ObsLike {
  setScene(name: string): Promise<void>;
  toggleRecord(): Promise<void>;
  startRecord(): Promise<void>;
  stopRecord(): Promise<void>;
  toggleStream(): Promise<void>;
  startStream(): Promise<void>;
  stopStream(): Promise<void>;
  muteSource(name: string): Promise<void>;
}

export class ObsController extends EventEmitter implements ObsLike {
  private obs = new OBSWebSocket();
  private connected = false;
  private state: DomainState = { recording: false, streaming: false, mutes: {} };

  constructor(
    private readonly url = "ws://127.0.0.1:4455",
    private readonly password?: string,
  ) {
    super();
    this.obs.on("ConnectionClosed", () => {
      this.connected = false;
    });
    this.obs.on("RecordStateChanged", (d) => {
      this.state.recording = Boolean(d.outputActive);
      this.emitState();
    });
    this.obs.on("StreamStateChanged", (d) => {
      this.state.streaming = Boolean(d.outputActive);
      this.emitState();
    });
    this.obs.on("CurrentProgramSceneChanged", (d) => {
      this.state.currentScene = d.sceneName;
      this.emitState();
    });
    this.obs.on("InputMuteStateChanged", (d) => {
      this.state.mutes[d.inputName] = Boolean(d.inputMuted);
      this.emitState();
    });
  }

  getState(): DomainState {
    return this.state;
  }

  private emitState(): void {
    this.emit("state", { ...this.state, mutes: { ...this.state.mutes } });
  }

  private async ensure(): Promise<void> {
    if (this.connected) return;
    try {
      await this.obs.connect(this.url, this.password);
      this.connected = true;
      const rec = (await this.obs.call("GetRecordStatus")) as { outputActive?: boolean };
      const str = (await this.obs.call("GetStreamStatus")) as { outputActive?: boolean };
      const scene = (await this.obs.call("GetCurrentProgramScene")) as {
        currentProgramSceneName?: string;
        sceneName?: string;
      };
      this.state.recording = Boolean(rec.outputActive);
      this.state.streaming = Boolean(str.outputActive);
      this.state.currentScene = scene.currentProgramSceneName ?? scene.sceneName;
      this.emitState();
    } catch {
      throw new Error("OBS no está conectado. Abre OBS y activa obs-websocket.");
    }
  }

  async setScene(name: string): Promise<void> {
    await this.ensure();
    await this.obs.call("SetCurrentProgramScene", { sceneName: name });
  }
  async toggleRecord(): Promise<void> {
    await this.ensure();
    await this.obs.call("ToggleRecord");
  }
  async startRecord(): Promise<void> {
    await this.ensure();
    await this.obs.call("StartRecord");
  }
  async stopRecord(): Promise<void> {
    await this.ensure();
    await this.obs.call("StopRecord");
  }
  async toggleStream(): Promise<void> {
    await this.ensure();
    await this.obs.call("ToggleStream");
  }
  async startStream(): Promise<void> {
    await this.ensure();
    await this.obs.call("StartStream");
  }
  async stopStream(): Promise<void> {
    await this.ensure();
    await this.obs.call("StopStream");
  }
  async muteSource(name: string): Promise<void> {
    await this.ensure();
    await this.obs.call("ToggleInputMute", { inputName: name });
  }
}
