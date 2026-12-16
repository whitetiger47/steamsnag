// Draws SteamSnag's icons (lime tile + "snag" arrow) as PNGs, with no image libraries.
// Run: node tools/make-icons.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const OUT = new URL('../assets/images/', import.meta.url);

// The arrow from the logo, in a 48-unit box.
const SEGMENTS = [
  [24, 12, 24, 27],
  [17.5, 21, 24, 27.5],
  [24, 27.5, 30.5, 21],
  [14, 31, 14, 35.5],
  [14, 35.5, 34, 35.5],
  [34, 35.5, 34, 31],
];
const STROKE = 3.4;

const TOP = [0xdb, 0xff, 0x8a];
const BOTTOM = [0xa9, 0xdc, 0x3c];
const INK = [0x0e, 0x15, 0x03];

function segDist(px, py, [x1, y1, x2, y2]) {
  const dx = x2 - x1, dy = y2 - y1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function roundRectDist(px, py, x, y, w, h, r) {
  const qx = Math.abs(px - (x + w / 2)) - (w / 2 - r);
  const qy = Math.abs(py - (y + h / 2)) - (h / 2 - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// tile: {x,y,size,radius} in output px, or null for no tile. mode: 'full' | 'mono'
function render(size, { tile, arrowBox, mode = 'full', bg = null }) {
  const SS = 4;
  const px = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let acc = [0, 0, 0, 0];
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const fx = x + (sx + 0.5) / SS, fy = y + (sy + 0.5) / SS;
          let c = bg ? [...bg, 1] : [0, 0, 0, 0];
          if (mode === 'full' && tile) {
            const d = roundRectDist(fx, fy, tile.x, tile.y, tile.size, tile.size, tile.radius);
            if (d <= 0) {
              const t = (fy - tile.y) / tile.size;
              let col = mix(TOP, BOTTOM, t);
              if (t < 0.5) col = mix(col, [255, 255, 255], 0.18); // gloss on the top half
              c = [...col, 1];
            }
          }
          const ux = ((fx - arrowBox.x) / arrowBox.size) * 48, uy = ((fy - arrowBox.y) / arrowBox.size) * 48;
          const dist = Math.min(...SEGMENTS.map((s) => segDist(ux, uy, s)));
          if (dist <= STROKE / 2) c = mode === 'mono' ? [255, 255, 255, 1] : [...INK, 1];
          acc = acc.map((v, i) => v + (i < 3 ? c[i] * c[3] : c[3]));
        }
      }
      const n = SS * SS, a = acc[3] / n, o = (y * size + x) * 4;
      px[o] = a ? acc[0] / acc[3] : 0;
      px[o + 1] = a ? acc[1] / acc[3] : 0;
      px[o + 2] = a ? acc[2] / acc[3] : 0;
      px[o + 3] = Math.round(a * 255);
    }
  }
  return png(size, px);
}

function png(size, rgba) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return c ^ 0xffffffff;
}

const save = (name, buf) => {
  writeFileSync(new URL(name, OUT), buf);
  console.log('wrote', name);
};

const S = 1024;
// App icon: full lime square (stores round the corners themselves).
save('icon.png', render(S, { tile: { x: 0, y: 0, size: S, radius: 0.001 }, arrowBox: { x: 0, y: 0, size: S } }));
// Android adaptive icon: a lime tile inside the safe zone, on the dark background color.
const t = S * 0.46, o = (S - t) / 2;
save('android-icon-foreground.png', render(S, { tile: { x: o, y: o, size: t, radius: t * 0.29 }, arrowBox: { x: o, y: o, size: t } }));
save('android-icon-monochrome.png', render(S, { mode: 'mono', arrowBox: { x: S * 0.25, y: S * 0.25, size: S * 0.5 } }));
// Splash: the rounded tile on transparent.
save('splash-icon.png', render(512, { tile: { x: 0, y: 0, size: 512, radius: 512 * 0.29 }, arrowBox: { x: 0, y: 0, size: 512 } }));
save('favicon.png', render(64, { tile: { x: 0, y: 0, size: 64, radius: 18 }, arrowBox: { x: 0, y: 0, size: 64 } }));
// Android notification icon: white silhouette on transparent.
save('notification-icon.png', render(96, { mode: 'mono', arrowBox: { x: 0, y: 0, size: 96 } }));
