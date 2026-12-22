// Draws SteamSnag's icons (a glossy lime "S" that ends in a barbed hook) as PNGs, with no image libraries.
// Run: node tools/make-icons.mjs
// The same mark is drawn as SVG in src/components/icons.tsx (Logo). Keep the two in step.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const OUT = new URL('../assets/images/', import.meta.url);

// The mark, in a 48-unit box: two arcs that meet to form the S, plus a pointed barb on the tail.
const HALF = 2.65; // half the stroke width
const TOP_ARC = { x: 24.5, y: 15.3, r: 7.2 };
const LOW_ARC = { x: 24.5, y: 31.5, r: 9 };
const TOP_END = -20; // degrees, where the S starts on the upper right
const BARB = [[14.9, 24.4], [21.6, 32], [14.7, 32]];
const BARB_ROUND = 0.6;

const LIME_TOP = [0xe6, 0xff, 0xa6];
const LIME_BOTTOM = [0xa3, 0xdb, 0x32];
const GROUND_TOP = [0x25, 0x29, 0x32];
const GROUND_BOTTOM = [0x08, 0x09, 0x0c];

const rad = (d) => (d * Math.PI) / 180;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

const topEnd = [TOP_ARC.x + TOP_ARC.r * Math.cos(rad(TOP_END)), TOP_ARC.y + TOP_ARC.r * Math.sin(rad(TOP_END))];
const JOIN = [TOP_ARC.x, TOP_ARC.y + TOP_ARC.r];
const lowEnd = [LOW_ARC.x - LOW_ARC.r, LOW_ARC.y];

function arcDist(x, y, arc, inside, ends) {
  const dx = x - arc.x, dy = y - arc.y;
  const deg = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
  if (inside(deg)) return Math.abs(Math.hypot(dx, dy) - arc.r);
  return Math.min(...ends.map(([ex, ey]) => Math.hypot(x - ex, y - ey)));
}

function polyDist(x, y, pts) {
  let d = Infinity, inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[j], [bx, by] = pts[i];
    const ex = bx - ax, ey = by - ay;
    const t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey));
    d = Math.min(d, Math.hypot(x - ax - t * ex, y - ay - t * ey));
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside ? -d : d;
}

// Signed distance to the mark's edge: negative inside.
function markDist(x, y) {
  const top = arcDist(x, y, TOP_ARC, (a) => a >= 90 && a <= 360 + TOP_END, [topEnd, JOIN]);
  const low = arcDist(x, y, LOW_ARC, (a) => a >= 270 || a <= 180, [JOIN, lowEnd]);
  const tube = Math.min(top, low) - HALF, barb = polyDist(x, y, BARB) - BARB_ROUND;
  const h = Math.max(1 - Math.abs(tube - barb), 0); // blend the barb into the tail so no seam shows
  return Math.min(tube, barb) - (h * h) / 4;
}

// Colour of the glossy mark at a point inside it. Lit from the upper left, like a polished tube.
function markColor(x, y, d) {
  const e = 0.05;
  const gx = (markDist(x + e, y) - markDist(x - e, y)) / (2 * e);
  const gy = (markDist(x, y + e) - markDist(x, y - e)) / (2 * e);
  const slope = clamp(1 + d / HALF); // 1 at the edge, 0 on the centre line
  const facing = (-gx * 0.5 - gy * 0.87) * slope;
  let c = mix(LIME_TOP, LIME_BOTTOM, clamp((y - 6) / 36));
  c = facing > 0 ? mix(c, [255, 255, 255], facing * 0.45) : mix(c, [0x3f, 0x66, 0x08], -facing * 0.62);
  return c;
}

function groundColor(u, v) {
  const c = mix(GROUND_TOP, GROUND_BOTTOM, smooth(0, 1, v));
  const glow = Math.exp(-((u - 0.5) ** 2 + (v - 0.52) ** 2) / 0.07) * 0.15; // lime light spilling behind the mark
  return mix(c, [0xc8, 0xf5, 0x60], glow);
}

// scale: size of the 48-unit box relative to the image. ground: fill the background. flat: white silhouette.
function render(size, { scale = 1, ground = false, radius = 0, flat = false }) {
  const px = Buffer.alloc(size * size * 4);
  const unit = 48 / (size * scale);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const acc = [0, 0, 0, 0];
      // Only pixels on an edge need many samples.
      const centre = markDist((x + 0.5 - size / 2) * unit + 24, (y + 0.5 - size / 2) * unit + 24);
      const SS = radius || Math.abs(centre) < unit * 1.5 ? 6 : 1;
      for (let s = 0; s < SS * SS; s++) {
        const fx = x + ((s % SS) + 0.5) / SS, fy = y + (Math.floor(s / SS) + 0.5) / SS;
        const ux = (fx - size / 2) * unit + 24, uy = (fy - size / 2) * unit + 24;
        const d = markDist(ux, uy);
        let c = null;
        if (d <= 0) c = flat ? [255, 255, 255] : markColor(ux, uy, d);
        else if (ground) {
          const q = [fx, fy].map((v) => Math.max(Math.abs(v - size / 2) - size / 2 + radius, 0));
          if (Math.hypot(...q) <= radius || !radius) {
            c = groundColor(fx / size, fy / size);
            c = mix(c, [0, 0, 0], 0.55 * (1 - smooth(-1.5, 3.2, markDist(ux, uy - 1.5)))); // soft drop shadow
          }
        }
        if (c) { acc[0] += c[0]; acc[1] += c[1]; acc[2] += c[2]; acc[3]++; }
      }
      const o = (y * size + x) * 4;
      if (acc[3]) for (let i = 0; i < 3; i++) px[o + i] = Math.round(acc[i] / acc[3]);
      px[o + 3] = Math.round((acc[3] / (SS * SS)) * 255);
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

// App icon: full square (stores round the corners themselves).
save('icon.png', render(1024, { ground: true, scale: 0.9 }));
// Android adaptive icon: the mark inside the 61% safe circle; app.config.js supplies the dark background.
save('android-icon-foreground.png', render(1024, { scale: 0.68 }));
save('android-icon-monochrome.png', render(1024, { scale: 0.68, flat: true }));
// Splash: the mark on transparent, over the same dark ground.
save('splash-icon.png', render(512, { scale: 1.2 }));
save('favicon.png', render(64, { ground: true, radius: 16, scale: 1.05 }));
// Android notification icon: white silhouette on transparent.
save('notification-icon.png', render(96, { scale: 1.2, flat: true }));
