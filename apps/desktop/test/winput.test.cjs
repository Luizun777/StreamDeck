const test = require("node:test");
const assert = require("node:assert/strict");
const { toVk, MEDIA_VK } = require("../dist/actions/winInput.js");

test("toVk: nombres del protocolo → VK de Windows", () => {
  assert.equal(toVk("control"), 0x11);
  assert.equal(toVk("shift"), 0x10);
  assert.equal(toVk("alt"), 0x12);
  assert.equal(toVk("meta"), 0x5b);
  assert.equal(toVk("m"), 0x4d);
  assert.equal(toVk("5"), 0x35);
  assert.equal(toVk("f10"), 0x79);
  assert.equal(toVk("enter"), 0x0d);
  assert.equal(toVk("nope"), undefined);
});

test("MEDIA_VK: ops multimedia → VK de Windows", () => {
  assert.equal(MEDIA_VK.volumeUp, 0xaf);
  assert.equal(MEDIA_VK.volumeDown, 0xae);
  assert.equal(MEDIA_VK.mute, 0xad);
  assert.equal(MEDIA_VK.playPause, 0xb3);
  assert.equal(MEDIA_VK.next, 0xb0);
});
