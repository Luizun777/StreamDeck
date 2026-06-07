/**
 * Carga perezosa de @nut-tree-fork/nut-js (addon nativo, dependencia opcional).
 * Si no está disponible (no instalado / ABI de Electron sin reconstruir), devuelve
 * null y los ejecutores de hotkey/media lanzan un error claro (ver ADR-002).
 */
let cache: unknown;

export function loadNut(): any {
  if (cache === undefined) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      cache = require("@nut-tree-fork/nut-js");
    } catch {
      cache = null;
    }
  }
  return cache as any;
}
