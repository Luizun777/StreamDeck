const test = require("node:test");
const assert = require("node:assert/strict");
const os = require("node:os");
const path = require("node:path");
const fs = require("node:fs");
const { SessionStore } = require("../dist/store.js");
const { ProfileStore } = require("../dist/profileStore.js");
const { StreamDeckServer } = require("../dist/server.js");
const { DEFAULT_PROFILE } = require("../dist/defaultProfile.js");
const { makeClient } = require("./helpers/wsClient.cjs");

const PORT = 8772;
const WS_URL = `ws://127.0.0.1:${PORT}`;
const PAGE = "p-streaming";
const device = { deviceId: "edit-device", name: "Editor", platform: "android" };

const pageOf = (m, id) => m.profile.pages.find((p) => p.id === id);
const hasBtn = (m, pid, bid) => pageOf(m, pid).buttons.some((b) => b.id === bid);

test("Edición de layout vía WebSocket + persistencia", async (t) => {
  const tmpProfile = path.join(os.tmpdir(), `sd-pf-${process.pid}.json`);
  const tmpDevices = path.join(os.tmpdir(), `sd-dv-${process.pid}.json`);
  const store = new SessionStore(tmpDevices);
  const profiles = new ProfileStore(tmpProfile, DEFAULT_PROFILE);
  const server = new StreamDeckServer({ port: PORT, store, profiles });
  await server.start();
  const pairingToken = store.getPairingToken();

  const ws = makeClient(WS_URL);
  await ws.opened;
  ws.sendMsg({ t: "pair", pairingToken, device });
  await ws.waitFor("paired");
  const first = await ws.waitFor("layout:sync");
  let lastRev = first.rev;

  await t.test("upsert añade botón e incrementa rev", async () => {
    ws.sendMsg({
      t: "layout:upsertButton",
      pageId: PAGE,
      button: { id: "test-btn", label: "Test", action: { type: "media", op: "mute" } },
    });
    const m = await ws.waitFor("layout:sync");
    assert.ok(m.rev > lastRev);
    assert.ok(hasBtn(m, PAGE, "test-btn"));
    lastRev = m.rev;
  });

  await t.test("move coloca el botón al inicio", async () => {
    ws.sendMsg({ t: "layout:moveButton", pageId: PAGE, buttonId: "test-btn", toIndex: 0 });
    const m = await ws.waitFor("layout:sync");
    assert.equal(pageOf(m, PAGE).buttons[0].id, "test-btn");
  });

  await t.test("renamePage cambia el nombre", async () => {
    ws.sendMsg({ t: "layout:renamePage", pageId: "p-reuniones", name: "Trabajo" });
    const m = await ws.waitFor("layout:sync");
    assert.equal(pageOf(m, "p-reuniones").name, "Trabajo");
  });

  await t.test("addPage agrega una página vacía", async () => {
    ws.sendMsg({ t: "layout:addPage", name: "Nueva", rows: 4, cols: 3 });
    const m = await ws.waitFor("layout:sync");
    const added = m.profile.pages.find((p) => p.name === "Nueva");
    assert.ok(added && added.rows === 4 && added.cols === 3);
  });

  await t.test("deleteButton elimina el botón", async () => {
    ws.sendMsg({ t: "layout:deleteButton", pageId: PAGE, buttonId: "test-btn" });
    const m = await ws.waitFor("layout:sync");
    assert.ok(!hasBtn(m, PAGE, "test-btn"));
    lastRev = m.rev;
  });

  await t.test("edición inválida → error invalid_edit", async () => {
    ws.sendMsg({ t: "layout:deleteButton", pageId: PAGE, buttonId: "no-existe" });
    const err = await ws.waitFor("error");
    assert.equal(err.code, "invalid_edit");
  });

  ws.close();
  await server.stop();

  await t.test("el layout persiste tras reiniciar el servidor", () => {
    const reloaded = new ProfileStore(tmpProfile, DEFAULT_PROFILE);
    assert.equal(reloaded.getRev(), lastRev);
    assert.equal(reloaded.get().pages.find((p) => p.id === "p-reuniones").name, "Trabajo");
    assert.ok(reloaded.get().pages.some((p) => p.name === "Nueva"));
  });

  for (const f of [tmpProfile, tmpDevices]) {
    try {
      fs.unlinkSync(f);
    } catch {
      /* ignorar */
    }
  }
});
