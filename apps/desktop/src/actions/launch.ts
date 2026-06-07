/**
 * Ejecutor de la acción `launch`: abrir apps, archivos o URLs en Windows.
 * Usa `cmd /c start` para delegar en el manejador por defecto del sistema
 * (URLs, archivos por extensión, apps registradas o en el PATH).
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

export async function runLaunch(target: string, args: string[] = []): Promise<void> {
  const value = target.trim();
  if (!value) throw new Error("Destino de 'launch' vacío.");

  // Si parece una ruta concreta (no URL, sin variables de entorno) y no existe,
  // damos un error útil en vez de abrir una ventana vacía.
  const isUrl = /^[a-z][a-z0-9+.-]*:\/\//i.test(value);
  const looksLikePath =
    !isUrl && (value.includes("\\") || value.includes("/") || value.toLowerCase().endsWith(".exe"));
  const hasEnvVar = value.includes("%");
  if (looksLikePath && !hasEnvVar && !existsSync(value)) {
    throw new Error("No se encontró la app o archivo. Revisa la ruta en el editor.");
  }

  // `start` necesita un primer argumento de título (cadena vacía) antes del destino.
  const child = spawn("cmd", ["/c", "start", "", value, ...args], {
    detached: true,
    stdio: "ignore",
    windowsHide: true,
  });
  child.on("error", () => {
    /* errores de spawn poco frecuentes; el resultado se reporta como action:result */
  });
  child.unref();
}
