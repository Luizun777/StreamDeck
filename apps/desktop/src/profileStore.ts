/**
 * Perfil/layout activo (fuente de verdad de la PC). Aplica las ediciones que
 * llegan del móvil, incrementa `rev` y lo persiste a disco para que sobreviva
 * al reinicio. Si no se pasa `filePath`, funciona solo en memoria (para tests).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { ButtonConfig, ProfileConfig } from "@streamdesck/protocol";

interface ProfileFile {
  rev: number;
  profile: ProfileConfig;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export class ProfileStore {
  private profile: ProfileConfig;
  private rev = 1;

  constructor(
    private readonly filePath: string | undefined,
    fallback: ProfileConfig,
  ) {
    this.profile = clone(fallback);
    this.load();
  }

  get(): ProfileConfig {
    return this.profile;
  }

  getRev(): number {
    return this.rev;
  }

  private page(pageId: string) {
    return this.profile.pages.find((p) => p.id === pageId);
  }

  upsertButton(pageId: string, button: ButtonConfig, index?: number): boolean {
    const page = this.page(pageId);
    if (!page) return false;
    const i = page.buttons.findIndex((b) => b.id === button.id);
    if (i >= 0) {
      page.buttons[i] = button;
    } else {
      const at =
        index != null && index >= 0 && index <= page.buttons.length ? index : page.buttons.length;
      page.buttons.splice(at, 0, button);
    }
    return this.commit();
  }

  deleteButton(pageId: string, buttonId: string): boolean {
    const page = this.page(pageId);
    if (!page) return false;
    const i = page.buttons.findIndex((b) => b.id === buttonId);
    if (i < 0) return false;
    page.buttons.splice(i, 1);
    return this.commit();
  }

  moveButton(pageId: string, buttonId: string, toIndex: number): boolean {
    const page = this.page(pageId);
    if (!page) return false;
    const from = page.buttons.findIndex((b) => b.id === buttonId);
    if (from < 0) return false;
    const [b] = page.buttons.splice(from, 1);
    const at = Math.max(0, Math.min(toIndex, page.buttons.length));
    page.buttons.splice(at, 0, b);
    return this.commit();
  }

  addPage(name: string, rows: number, cols: number): boolean {
    const id = `page-${this.rev}-${this.profile.pages.length}`;
    this.profile.pages.push({
      id,
      name: name.trim() || `Página ${this.profile.pages.length + 1}`,
      rows,
      cols,
      buttons: [],
    });
    return this.commit();
  }

  renamePage(pageId: string, name: string): boolean {
    const page = this.page(pageId);
    if (!page || !name.trim()) return false;
    page.name = name.trim();
    return this.commit();
  }

  deletePage(pageId: string): boolean {
    if (this.profile.pages.length <= 1) return false;
    const i = this.profile.pages.findIndex((p) => p.id === pageId);
    if (i < 0) return false;
    this.profile.pages.splice(i, 1);
    return this.commit();
  }

  private commit(): boolean {
    this.rev += 1;
    this.save();
    return true;
  }

  private load(): void {
    if (!this.filePath || !existsSync(this.filePath)) return;
    try {
      const data = JSON.parse(readFileSync(this.filePath, "utf8")) as ProfileFile;
      if (data?.profile?.pages) {
        this.profile = data.profile;
        this.rev = data.rev ?? 1;
      }
    } catch {
      // archivo corrupto: se usa el fallback
    }
  }

  private save(): void {
    if (!this.filePath) return;
    const dir = dirname(this.filePath);
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    const data: ProfileFile = { rev: this.rev, profile: this.profile };
    writeFileSync(this.filePath, JSON.stringify(data, null, 2), "utf8");
  }
}
