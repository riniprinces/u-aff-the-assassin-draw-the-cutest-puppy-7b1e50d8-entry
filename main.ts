// Draw the Cutest Puppy — procedural puppy portrait, pure Node 22 stdlib.
// Writes /output/entry.png (1024x1024 PNG, well under 1 MiB). Fully deterministic.
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024, H = 1024;
const canvas = Buffer.alloc(W * H * 4); // RGBA pixel store

// ---------- low-level drawing ----------
function px(x: number, y: number, r: number, g: number, b: number, a = 1): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  if (a >= 1) { canvas[i] = r; canvas[i + 1] = g; canvas[i + 2] = b; canvas[i + 3] = 255; return; }
  canvas[i] = Math.round(canvas[i] * (1 - a) + r * a);
  canvas[i + 1] = Math.round(canvas[i + 1] * (1 - a) + g * a);
  canvas[i + 2] = Math.round(canvas[i + 2] * (1 - a) + b * a);
  canvas[i + 3] = 255;
}
type RGB = [number, number, number];

function disc(cx: number, cy: number, r: number, c: RGB, a = 1): void {
  const x0 = Math.floor(cx - r), x1 = Math.ceil(cx + r);
  const y0 = Math.floor(cy - r), y1 = Math.ceil(cy + r);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const dx = x - cx, dy = y - cy;
    if (dx * dx + dy * dy <= r * r) px(x, y, c[0], c[1], c[2], a);
  }
}

function oval(cx: number, cy: number, rx: number, ry: number, c: RGB, a = 1, rot = 0): void {
  const cos = Math.cos(rot), sin = Math.sin(rot);
  const rad = Math.ceil(Math.max(rx, ry));
  for (let y = Math.floor(cy - rad); y <= Math.ceil(cy + rad); y++)
    for (let x = Math.floor(cx - rad); x <= Math.ceil(cx + rad); x++) {
      const dx = x - cx, dy = y - cy;
      const u = dx * cos + dy * sin, v = -dx * sin + dy * cos;
      if ((u * u) / (rx * rx) + (v * v) / (ry * ry) <= 1) px(x, y, c[0], c[1], c[2], a);
    }
}

function fillPoly(pts: [number, number][], c: RGB, a = 1): void {
  const minY = Math.floor(Math.min(...pts.map((p) => p[1])));
  const maxY = Math.ceil(Math.max(...pts.map((p) => p[1])));
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2)
      for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) px(x, y, c[0], c[1], c[2], a);
  }
}

function dotLine(x1: number, y1: number, x2: number, y2: number, w: number, c: RGB, a = 1): void {
  const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1)) * 2;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    disc(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, w / 2, c, a);
  }
}

function arcStroke(cx: number, cy: number, r: number, a0: number, a1: number, w: number, c: RGB, a = 1): void {
  const steps = Math.ceil(Math.abs(a1 - a0) * r);
  for (let i = 0; i <= steps; i++) {
    const t = a0 + ((a1 - a0) * i) / steps;
    disc(cx + Math.cos(t) * r, cy + Math.sin(t) * r, w / 2, c, a);
  }
}

// ---------- palette ----------
const CREAM: RGB = [253, 238, 210];
const TAN: RGB = [241, 201, 141];
const TAN_SOFT: RGB = [233, 188, 122];
const BROWN: RGB = [124, 76, 40];
const BROWN_DEEP: RGB = [94, 54, 26];
const SNOW: RGB = [255, 255, 255];
const ROSE: RGB = [249, 158, 182];
const ROSE_DEEP: RGB = [237, 112, 148];
const CHEEK: RGB = [251, 172, 176];
const NOSE_C: RGB = [216, 94, 112];
const IRIS: RGB = [56, 31, 21];

// ---------- background: warm peach-to-cream vertical gradient ----------
for (let y = 0; y < H; y++) {
  const t = y / (H - 1);
  const r = Math.round(255 - 10 * t), g = Math.round(233 - 4 * t), b = Math.round(215 + 16 * t);
  for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    canvas[i] = r; canvas[i + 1] = g; canvas[i + 2] = b; canvas[i + 3] = 255;
  }
}
// soft cream halo behind the puppy so the head pops
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const d = Math.hypot(x - 512, y - 545) / 540;
  if (d < 1) {
    const a = (1 - d) * 0.4, i = (y * W + x) * 4;
    canvas[i] = Math.round(canvas[i] * (1 - a) + 255 * a);
    canvas[i + 1] = Math.round(canvas[i + 1] * (1 - a) + 251 * a);
    canvas[i + 2] = Math.round(canvas[i + 2] * (1 - a) + 238 * a);
  }
}

// ---------- background confetti: hearts + paw prints ----------
function miniHeart(cx: number, cy: number, s: number, c: RGB, a = 1): void {
  disc(cx - s * 0.45, cy - s * 0.2, s * 0.5, c, a);
  disc(cx + s * 0.45, cy - s * 0.2, s * 0.5, c, a);
  fillPoly([[cx - s * 0.9, cy - s * 0.05], [cx + s * 0.9, cy - s * 0.05], [cx, cy + s * 0.95]], c, a);
}
function miniPaw(cx: number, cy: number, s: number, c: RGB, a = 1): void {
  oval(cx, cy + s * 0.35, s * 0.55, s * 0.42, c, a);
  disc(cx - s * 0.55, cy - s * 0.35, s * 0.28, c, a);
  disc(cx, cy - s * 0.55, s * 0.28, c, a);
  disc(cx + s * 0.55, cy - s * 0.35, s * 0.28, c, a);
}
miniHeart(150, 148, 26, ROSE, 0.55); miniHeart(882, 128, 20, ROSE, 0.45);
miniHeart(906, 882, 26, ROSE, 0.5); miniHeart(118, 872, 20, ROSE, 0.4);
miniPaw(140, 420, 30, TAN, 0.32); miniPaw(890, 430, 28, TAN, 0.28);
miniPaw(862, 700, 26, TAN, 0.26); miniPaw(158, 700, 24, TAN, 0.24);

// ---------- body: tucked right under the chin, overlapping the head ----------
oval(512, 868, 190, 108, TAN);                 // body
oval(512, 880, 118, 66, CREAM);               // fluffy chest patch
// front paws resting at the bottom of the body
oval(428, 946, 66, 36, CREAM);
oval(596, 946, 66, 36, CREAM);
// toe lines on each paw
dotLine(414, 952, 414, 972, 4, TAN_SOFT, 0.9);
dotLine(442, 952, 442, 972, 4, TAN_SOFT, 0.9);
dotLine(582, 952, 582, 972, 4, TAN_SOFT, 0.9);
dotLine(610, 952, 610, 972, 4, TAN_SOFT, 0.9);
// tiny toe beans
disc(428, 934, 5, TAN_SOFT, 0.7); disc(596, 934, 5, TAN_SOFT, 0.7);

// ---------- long floppy ears, drooping down beside the head ----------
oval(288, 500, 80, 168, BROWN, 1, 0.32);
oval(736, 500, 80, 168, BROWN, 1, -0.32);
oval(288, 512, 50, 128, BROWN_DEEP, 0.5, 0.32);
oval(736, 512, 50, 128, BROWN_DEEP, 0.5, -0.32);

// ---------- big round head ----------
disc(512, 528, 228, TAN);
// soft top shading: gentle darker cap fading into the fur
oval(512, 372, 100, 58, TAN_SOFT);
// chin shading under the muzzle
oval(512, 726, 120, 40, TAN_SOFT, 0.45);

// ---------- muzzle: two cream puffs + chin ----------
oval(452, 632, 90, 64, CREAM);
oval(572, 632, 90, 64, CREAM);
oval(512, 652, 72, 50, CREAM);

// ---------- eyes: enormous, glossy, with lashes at the outer corners ----------
function bigEye(cx: number, cy: number, mirror: boolean): void {
  disc(cx, cy, 60, SNOW);                    // white halo ring
  disc(cx, cy, 47, IRIS);                    // dark iris
  disc(cx, cy - 3, 41, [38, 19, 13]);        // pupil depth
  disc(cx - 17, cy - 19, 17, SNOW);          // big catchlight
  disc(cx + 15, cy + 13, 7, SNOW, 0.92);     // sparkle
  disc(cx + 8, cy - 24, 4, SNOW, 0.7);       // tiny second sparkle
  arcStroke(cx, cy, 53, Math.PI * 1.1, Math.PI * 1.9, 7, BROWN_DEEP); // upper lash line
  // two little lashes fanning out at the outer corner
  const s = mirror ? -1 : 1;
  dotLine(cx + s * 52, cy - 26, cx + s * 68, cy - 40, 5, BROWN_DEEP);
  dotLine(cx + s * 56, cy - 8, cx + s * 74, cy - 12, 5, BROWN_DEEP);
}
bigEye(412, 498, false);
bigEye(612, 498, true);

// ---------- rosy blush cheeks ----------
oval(342, 592, 44, 27, CHEEK, 0.8);
oval(682, 592, 44, 27, CHEEK, 0.8);

// ---------- nose, smile, tongue ----------
fillPoly([[481, 606], [543, 606], [512, 636]], NOSE_C);   // soft triangle nose
disc(505, 612, 6, [232, 122, 136]);                        // nose shine
dotLine(512, 636, 512, 652, 5, BROWN_DEEP);                // philtrum
arcStroke(486, 640, 26, 0.15, Math.PI * 0.85, 6, BROWN_DEEP); // left smile half
arcStroke(538, 640, 26, Math.PI * 0.15, Math.PI - 0.15, 6, BROWN_DEEP); // right smile half
// happy little tongue poking out
oval(512, 688, 32, 28, ROSE_DEEP);
oval(512, 676, 32, 19, ROSE);
dotLine(512, 668, 512, 692, 4, ROSE_DEEP, 0.7);

// ---------- pink bow perched on the right ear ----------
const bx = 702, by = 322;
fillPoly([[bx, by], [bx - 54, by - 32], [bx - 54, by + 32]], ROSE);
fillPoly([[bx, by], [bx + 54, by - 32], [bx + 54, by + 32]], ROSE);
disc(bx, by, 17, ROSE_DEEP);
disc(bx - 5, by - 5, 5, SNOW, 0.85);

// ---------- PNG encoder (raw RGBA scanlines -> zlib -> chunks with CRC32) ----------
const CRC_TABLE = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c;
}
function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}
const raw = Buffer.alloc(H * (1 + W * 4));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 4)] = 0; // filter: none
  canvas.copy(raw, y * (1 + W * 4) + 1, y * W * 4, (y + 1) * W * 4);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  pngChunk("IHDR", ihdr),
  pngChunk("IDAT", deflateSync(raw, { level: 9 })),
  pngChunk("IEND", Buffer.alloc(0)),
]);
mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.png", png);
console.log("wrote /output/entry.png", png.length, "bytes");
