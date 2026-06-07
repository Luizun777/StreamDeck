/**
 * Mapea los nombres de tecla del protocolo a los nombres del enum `Key` de nut.js.
 * Puro y testeable (no carga nut.js). Devuelve el nombre del miembro del enum o
 * `undefined` si la tecla no está soportada.
 */
const MODIFIERS: Record<string, string> = {
  control: "LeftControl",
  ctrl: "LeftControl",
  ctl: "LeftControl",
  shift: "LeftShift",
  alt: "LeftAlt",
  option: "LeftAlt",
  meta: "LeftSuper",
  win: "LeftSuper",
  super: "LeftSuper",
  cmd: "LeftSuper",
  command: "LeftSuper",
};

const NAMED: Record<string, string> = {
  enter: "Enter",
  return: "Enter",
  tab: "Tab",
  escape: "Escape",
  esc: "Escape",
  space: "Space",
  spacebar: "Space",
  backspace: "Backspace",
  delete: "Delete",
  del: "Delete",
  up: "Up",
  down: "Down",
  left: "Left",
  right: "Right",
  home: "Home",
  end: "End",
  pageup: "PageUp",
  pagedown: "PageDown",
  insert: "Insert",
  minus: "Minus",
  equal: "Equal",
  comma: "Comma",
  period: "Period",
};

export function toNutKeyName(token: string): string | undefined {
  const t = token.trim().toLowerCase();
  if (MODIFIERS[t]) return MODIFIERS[t];
  if (NAMED[t]) return NAMED[t];
  if (/^[a-z]$/.test(t)) return t.toUpperCase(); // a..z -> A..Z
  if (/^[0-9]$/.test(t)) return `Num${t}`; // 0..9 -> Num0..Num9
  if (/^f([1-9]|1[0-9]|2[0-4])$/.test(t)) return t.toUpperCase(); // f1..f24 -> F1..F24
  return undefined;
}
