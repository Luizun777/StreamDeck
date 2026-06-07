const test = require("node:test");
const assert = require("node:assert/strict");
const {
  encode,
  decode,
  PROTOCOL_VERSION,
  DEFAULT_PORT,
  MDNS_SERVICE_TYPE,
} = require("@streamdesck/protocol");

test("encode/decode: ida y vuelta", () => {
  const msg = { t: "ping", ts: 123 };
  assert.deepEqual(decode(encode(msg)), msg);
});

test("decode: rechaza payloads inválidos", () => {
  assert.throws(() => decode("{}")); // falta el discriminador 't'
  assert.throws(() => decode("no-es-json"));
});

test("constantes del protocolo", () => {
  assert.equal(PROTOCOL_VERSION, 1);
  assert.equal(typeof DEFAULT_PORT, "number");
  assert.equal(MDNS_SERVICE_TYPE, "streamdesck");
});
