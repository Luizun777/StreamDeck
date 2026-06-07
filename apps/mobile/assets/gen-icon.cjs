/* Genera assets/icon.png (1024x1024): rejilla 2x2 azul sobre fondo oscuro ("deck").
   Encoder PNG mínimo (sin dependencias). Ejecutar: node assets/gen-icon.cjs */
const fs = require("node:fs");
const zlib = require("node:zlib");
const path = require("node:path");

const W = 1024;
const H = 1024;
const BG = [0x0b, 0x0e, 0x14, 0xff];
const BLUE = [0x4c, 0x8d, 0xff, 0xff];

const px = Buffer.alloc(W * H * 4);
const set = (x, y, c) => {
  const i = (y * W + x) * 4;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
  px[i + 3] = c[3];
};
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) set(x, y, BG);

const margin = 210;
const gap = 84;
const cell = (W - 2 * margin - gap) / 2;
const r = 90;
const origins = [
  [margin, margin],
  [margin + cell + gap, margin],
  [margin, margin + cell + gap],
  [margin + cell + gap, margin + cell + gap],
];
const inside = (lx, ly) => {
  if (lx < 0 || ly < 0 || lx >= cell || ly >= cell) return false;
  const corner = (cx, cy) => (lx - cx) ** 2 + (ly - cy) ** 2 <= r * r;
  if (lx < r && ly < r) return corner(r, r);
  if (lx >= cell - r && ly < r) return corner(cell - r, r);
  if (lx < r && ly >= cell - r) return corner(r, cell - r);
  if (lx >= cell - r && ly >= cell - r) return corner(cell - r, cell - r);
  return true;
};
for (const [ox, oy] of origins) {
  for (let y = oy; y < oy + cell; y++) {
    for (let x = ox; x < ox + cell; x++) {
      if (inside(x - ox, y - oy)) set(x, y, BLUE);
    }
  }
}

const crcTable = (() => {
  const t = new Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
};

const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // color type RGBA
const raw = Buffer.alloc(H * (W * 4 + 1));
for (let y = 0; y < H; y++) {
  raw[y * (W * 4 + 1)] = 0; // filtro none
  px.copy(raw, y * (W * 4 + 1) + 1, y * W * 4, (y + 1) * W * 4);
}
const idat = zlib.deflateSync(raw, { level: 9 });
const png = Buffer.concat([
  sig,
  chunk("IHDR", ihdr),
  chunk("IDAT", idat),
  chunk("IEND", Buffer.alloc(0)),
]);
const out = path.join(__dirname, "icon.png");
fs.writeFileSync(out, png);
fs.writeFileSync(path.join(__dirname, "adaptive-icon.png"), png);
console.log(`icon.png + adaptive-icon.png escritos (${png.length} bytes)`);
