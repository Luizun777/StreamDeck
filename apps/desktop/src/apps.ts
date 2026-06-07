/**
 * Enumera las aplicaciones instaladas leyendo los accesos directos (.lnk) del
 * Menú Inicio de Windows (común + del usuario). El `target` es la ruta del .lnk;
 * `launch` la abre con `cmd /c start`, que resuelve el acceso directo.
 */
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { InstalledApp } from "@streamdesck/protocol";

const SKIP = /uninstall|desinstalar|readme|l[ée]ame|help|ayuda|website|sitio web|documentation/i;

function walk(dir: string, out: Map<string, string>, depth = 0): void {
  if (depth > 4 || !existsSync(dir)) return;
  try {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const name = entry.name;
      const full = join(dir, name);
      if (entry.isDirectory()) {
        walk(full, out, depth + 1);
      } else if (name.toLowerCase().endsWith(".lnk")) {
        const base = name.slice(0, -4);
        if (!SKIP.test(base) && !out.has(base)) out.set(base, full);
      }
    }
  } catch {
    /* directorio inaccesible: ignorar */
  }
}

export function listInstalledApps(): InstalledApp[] {
  const programData = process.env.ProgramData ?? "C:\\ProgramData";
  const appData = process.env.APPDATA ?? "";
  const dirs = [
    join(programData, "Microsoft", "Windows", "Start Menu", "Programs"),
    appData ? join(appData, "Microsoft", "Windows", "Start Menu", "Programs") : "",
  ].filter(Boolean);

  const found = new Map<string, string>();
  for (const dir of dirs) walk(dir, found);

  return [...found.entries()]
    .map(([name, target]) => ({ name, target }))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
}
