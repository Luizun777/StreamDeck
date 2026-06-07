const test = require("node:test");
const assert = require("node:assert/strict");
const { ActionDispatcher } = require("../dist/actions/dispatcher.js");

test("dispatcher: enruta cada tipo de acción al ejecutor correcto", async () => {
  const calls = [];
  const obs = {
    setScene: (n) => (calls.push(["scene", n]), Promise.resolve()),
    toggleRecord: () => (calls.push(["rec"]), Promise.resolve()),
    startRecord: () => Promise.resolve(),
    stopRecord: () => Promise.resolve(),
    toggleStream: () => Promise.resolve(),
    startStream: () => Promise.resolve(),
    stopStream: () => Promise.resolve(),
    muteSource: (n) => (calls.push(["mute", n]), Promise.resolve()),
  };
  const d = new ActionDispatcher({
    runHotkey: (k) => (calls.push(["hk", k.join("+")]), Promise.resolve()),
    runLaunch: (t) => (calls.push(["launch", t]), Promise.resolve()),
    runMedia: (op) => (calls.push(["media", op]), Promise.resolve()),
    obs,
  });

  await d.execute({ type: "hotkey", keys: ["control", "m"] });
  await d.execute({ type: "launch", target: "app" });
  await d.execute({ type: "media", op: "mute" });
  await d.execute({ type: "obs", op: "setScene", target: "game" });
  await d.execute({ type: "obs", op: "toggleRecord" });
  await d.execute({ type: "obs", op: "muteSource", target: "Mic" });

  assert.ok(calls.some((c) => c[0] === "hk" && c[1] === "control+m"));
  assert.ok(calls.some((c) => c[0] === "launch" && c[1] === "app"));
  assert.ok(calls.some((c) => c[0] === "media" && c[1] === "mute"));
  assert.ok(calls.some((c) => c[0] === "scene" && c[1] === "game"));
  assert.ok(calls.some((c) => c[0] === "rec"));
  assert.ok(calls.some((c) => c[0] === "mute" && c[1] === "Mic"));
});

test("dispatcher: propaga el error de OBS (no conectado)", async () => {
  const d = new ActionDispatcher({
    obs: { setScene: () => Promise.reject(new Error("OBS no conectado")) },
  });
  await assert.rejects(() => d.execute({ type: "obs", op: "setScene", target: "x" }), /OBS/);
});
