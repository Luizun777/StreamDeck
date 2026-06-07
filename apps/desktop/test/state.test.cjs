const test = require("node:test");
const assert = require("node:assert/strict");
const { computeButtonStates } = require("../dist/actions/state.js");
const { DEFAULT_PROFILE } = require("../dist/defaultProfile.js");

const findState = (states, id) => states.find((s) => s.buttonId === id);

test("computeButtonStates: refleja el estado de OBS", () => {
  const states = computeButtonStates(DEFAULT_PROFILE, {
    recording: true,
    streaming: false,
    currentScene: "intro",
    mutes: {},
  });
  assert.equal(findState(states, "s-record").active, true, "grabando → Grabar activo");
  assert.equal(findState(states, "s-live").active, false, "no en vivo → En vivo inactivo");
  assert.equal(findState(states, "s-scene-intro").active, true, "escena intro → Intro activo");
  assert.equal(findState(states, "s-scene-game").active, false, "otra escena → Gameplay inactivo");
  assert.equal(findState(states, "s-play"), undefined, "botón media no reporta estado");
});
