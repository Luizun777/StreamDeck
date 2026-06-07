const test = require("node:test");
const assert = require("node:assert/strict");
const os = require("node:os");
const path = require("node:path");
const fs = require("node:fs");
const { ProfileStore } = require("../dist/profileStore.js");
const { DEFAULT_PROFILE } = require("../dist/defaultProfile.js");

const page = (ps, id) => ps.get().pages.find((p) => p.id === id);
const hasBtn = (ps, pid, bid) => page(ps, pid).buttons.some((b) => b.id === bid);

test("ProfileStore: mutaciones de botones y páginas (en memoria)", () => {
  const ps = new ProfileStore(undefined, DEFAULT_PROFILE);
  const rev0 = ps.getRev();
  const btn = { id: "x", label: "X", action: { type: "media", op: "mute" } };

  assert.ok(ps.upsertButton("p-streaming", btn));
  assert.ok(ps.getRev() > rev0, "rev se incrementa");
  assert.ok(hasBtn(ps, "p-streaming", "x"));

  assert.ok(ps.moveButton("p-streaming", "x", 0));
  assert.equal(page(ps, "p-streaming").buttons[0].id, "x");

  assert.ok(ps.deleteButton("p-streaming", "x"));
  assert.ok(!hasBtn(ps, "p-streaming", "x"));

  assert.ok(ps.addPage("Nueva", 4, 3));
  assert.ok(ps.get().pages.some((p) => p.name === "Nueva"));

  assert.ok(ps.renamePage("p-reuniones", "Trabajo"));
  assert.equal(page(ps, "p-reuniones").name, "Trabajo");

  // Ediciones inválidas
  assert.equal(ps.deleteButton("no-page", "x"), false);
  assert.equal(ps.upsertButton("no-page", btn), false);
});

test("ProfileStore: persistencia tras reinicio", () => {
  const tmp = path.join(os.tmpdir(), `sd-ps-${process.pid}.json`);
  try {
    const a = new ProfileStore(tmp, DEFAULT_PROFILE);
    a.addPage("Persistente", 4, 4);
    a.renamePage("p-streaming", "Directo");
    const revA = a.getRev();

    const b = new ProfileStore(tmp, DEFAULT_PROFILE);
    assert.equal(b.getRev(), revA, "rev persiste");
    assert.ok(b.get().pages.some((p) => p.name === "Persistente"));
    assert.equal(page(b, "p-streaming").name, "Directo");
  } finally {
    try {
      fs.unlinkSync(tmp);
    } catch {
      /* ignorar */
    }
  }
});
