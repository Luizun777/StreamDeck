/**
 * Persistencia del emparejamiento en el dispositivo (expo-secure-store):
 * token de sesión + dirección del servidor + id de dispositivo estable.
 */
import * as SecureStore from "expo-secure-store";

const K_TOKEN = "sd_session_token";
const K_HOST = "sd_host";
const K_PORT = "sd_port";
const K_DEVICE_ID = "sd_device_id";

export interface SavedSession {
  sessionToken: string;
  host: string;
  port: number;
}

export async function loadSession(): Promise<SavedSession | null> {
  const [token, host, port] = await Promise.all([
    SecureStore.getItemAsync(K_TOKEN),
    SecureStore.getItemAsync(K_HOST),
    SecureStore.getItemAsync(K_PORT),
  ]);
  if (!token || !host || !port) return null;
  return { sessionToken: token, host, port: Number(port) };
}

export async function saveSession(s: SavedSession): Promise<void> {
  await Promise.all([
    SecureStore.setItemAsync(K_TOKEN, s.sessionToken),
    SecureStore.setItemAsync(K_HOST, s.host),
    SecureStore.setItemAsync(K_PORT, String(s.port)),
  ]);
}

export async function clearSession(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(K_TOKEN),
    SecureStore.deleteItemAsync(K_HOST),
    SecureStore.deleteItemAsync(K_PORT),
  ]);
}

const K_COACH = "sd_coach_seen";

/** ¿Ya se vieron los coach marks de primeros pasos? (por dispositivo). */
export async function getCoachSeen(): Promise<boolean> {
  return (await SecureStore.getItemAsync(K_COACH)) === "1";
}
export async function setCoachSeen(): Promise<void> {
  await SecureStore.setItemAsync(K_COACH, "1");
}

/** Id de dispositivo estable (se genera una vez y persiste). */
export async function getDeviceId(): Promise<string> {
  let id = await SecureStore.getItemAsync(K_DEVICE_ID);
  if (!id) {
    id = `dev-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    await SecureStore.setItemAsync(K_DEVICE_ID, id);
  }
  return id;
}
