const test = require("node:test");
const assert = require("node:assert/strict");
const os = require("node:os");
const path = require("node:path");
const fs = require("node:fs");
const { SessionStore } = require("../dist/store.js");
const { StreamDeckServer } = require("../dist/server.js");
const { makeClient } = require("./helpers/wsClient.cjs");

const PORT = 8771;
const WS_URL = `ws://127.0.0.1:${PORT}`;
const device = { deviceId: "test-device", name: "Tester", platform: "android" };

test("Servidor: handshake, heartbeat, acciones, seguridad y revocación", async (t) => {
  const tmp = path.join(os.tmpdir(), `sd-srv-${process.pid}.json`);
  const store = new SessionStore(tmp);
  const server = new StreamDeckServer({ port: PORT, store });
  await server.start();
  const pairingToken = store.getPairingToken();
  let sessionToken;

  await t.test("pair → paired + layout:sync (con rev)", async () => {
    const ws = makeClient(WS_URL);
    await ws.opened;
    ws.sendMsg({ t: "hello", protocol: 1, device });
    ws.sendMsg({ t: "pair", pairingToken, device });
    const paired = await ws.waitFor("paired");
    sessionToken = paired.sessionToken;
    assert.ok(sessionToken && sessionToken.length > 0);
    const layout = await ws.waitFor("layout:sync");
    assert.ok(Array.isArray(layout.profile.pages));
    assert.equal(typeof layout.rev, "number");
    ws.close();
  });

  await t.test("auth con sessionToken → authed + layout:sync", async () => {
    const ws = makeClient(WS_URL);
    await ws.opened;
    ws.sendMsg({ t: "auth", sessionToken, device });
    await ws.waitFor("authed");
    await ws.waitFor("layout:sync");
    ws.close();
  });

  await t.test("ping → pong (mide latencia; RTT local < 150 ms)", async () => {
    const ws = makeClient(WS_URL);
    await ws.opened;
    ws.sendMsg({ t: "auth", sessionToken, device });
    await ws.waitFor("authed");
    const ts = Date.now();
    ws.sendMsg({ t: "ping", ts });
    const pong = await ws.waitFor("pong");
    assert.equal(pong.ts, ts);
    assert.ok(Date.now() - ts < 150, "RTT en localhost < 150 ms");
    ws.close();
  });

  await t.test("button:press autenticado → action:result ok", async () => {
    const ws = makeClient(WS_URL);
    await ws.opened;
    ws.sendMsg({ t: "auth", sessionToken, device });
    await ws.waitFor("authed");
    ws.sendMsg({ t: "button:press", buttonId: "s-mic", ts: Date.now() });
    const res = await ws.waitFor("action:result");
    assert.equal(res.ok, true);
    ws.close();
  });

  await t.test("pair con token inválido → error pairing_failed", async () => {
    const ws = makeClient(WS_URL);
    await ws.opened;
    ws.sendMsg({ t: "pair", pairingToken: "malo", device: { ...device, deviceId: "intruso" } });
    const err = await ws.waitFor("error");
    assert.equal(err.code, "pairing_failed");
    ws.close();
  });

  await t.test("button:press sin auth → error unauthorized", async () => {
    const ws = makeClient(WS_URL);
    await ws.opened;
    ws.sendMsg({ t: "button:press", buttonId: "x", ts: Date.now() });
    const err = await ws.waitFor("error");
    assert.equal(err.code, "unauthorized");
    ws.close();
  });

  await t.test("token revocado (olvidado) → error unauthorized", async () => {
    store.removeDevice(device.deviceId);
    const ws = makeClient(WS_URL);
    await ws.opened;
    ws.sendMsg({ t: "auth", sessionToken, device });
    const err = await ws.waitFor("error");
    assert.equal(err.code, "unauthorized");
    ws.close();
  });

  await server.stop();
  try {
    fs.unlinkSync(tmp);
  } catch {
    /* ignorar */
  }
});
