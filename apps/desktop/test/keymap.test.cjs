const test = require("node:test");
const assert = require("node:assert/strict");
const { toNutKeyName } = require("../dist/actions/keymap.js");

test("keymap: nombres de tecla del protocolo → enum de nut.js", () => {
  assert.equal(toNutKeyName("control"), "LeftControl");
  assert.equal(toNutKeyName("shift"), "LeftShift");
  assert.equal(toNutKeyName("a"), "A");
  assert.equal(toNutKeyName("5"), "Num5");
  assert.equal(toNutKeyName("f10"), "F10");
  assert.equal(toNutKeyName("noesunatecla"), undefined);
});
