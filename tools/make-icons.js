// Regenerates the PWA icons and the Open Graph image. Zero dependency:
// a tiny software rasterizer + PNG encoder on top of node:zlib.
// Usage: node tools/make-icons.js
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

// ---------- PNG encoding ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function encodePNG(w, h, rgba) {
  const stride = w * 4;
  const raw = Buffer.alloc((stride + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (stride + 1)] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0))
  ]);
}

// ---------- rasterizer ----------
function canvas(w, h) { return { w, h, data: new Uint8Array(w * h * 4) }; }

function blend(cv, x, y, r, g, b, a) {
  if (a <= 0 || x < 0 || y < 0 || x >= cv.w || y >= cv.h) return;
  const i = (y * cv.w + x) * 4;
  const d = cv.data;
  const da = d[i + 3] / 255;
  const oa = a / 255 + da * (1 - a / 255);
  if (oa <= 0) return;
  d[i]     = Math.round((r * a / 255 + d[i] * da * (1 - a / 255)) / oa);
  d[i + 1] = Math.round((g * a / 255 + d[i + 1] * da * (1 - a / 255)) / oa);
  d[i + 2] = Math.round((b * a / 255 + d[i + 2] * da * (1 - a / 255)) / oa);
  d[i + 3] = Math.round(oa * 255);
}

function fillRoundedRect(cv, x0, y0, x1, y1, radius, colorFn) {
  for (let y = Math.floor(y0); y < Math.ceil(y1); y++) {
    for (let x = Math.floor(x0); x < Math.ceil(x1); x++) {
      const cx = Math.min(Math.max(x, x0 + radius), x1 - radius);
      const cy = Math.min(Math.max(y, y0 + radius), y1 - radius);
      const dx = x - cx, dy = y - cy;
      if (dx * dx + dy * dy <= radius * radius) {
        const c = colorFn(x, y);
        blend(cv, x, y, c[0], c[1], c[2], c[3]);
      }
    }
  }
}

function inPolygon(pts, x, y) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function fillPolygon(cv, pts, colorFn) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
    for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
      if (inPolygon(pts, x, y)) {
        const c = colorFn(x, y);
        blend(cv, x, y, c[0], c[1], c[2], c[3]);
      }
    }
  }
}

function downsample(src, factor) {
  const w = src.w / factor, h = src.h / factor;
  const out = canvas(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < factor; sy++) {
        for (let sx = 0; sx < factor; sx++) {
          const i = ((y * factor + sy) * src.w + x * factor + sx) * 4;
          r += src.data[i]; g += src.data[i + 1]; b += src.data[i + 2]; a += src.data[i + 3];
        }
      }
      const n = factor * factor;
      const i = (y * w + x) * 4;
      out.data[i] = r / n; out.data[i + 1] = g / n; out.data[i + 2] = b / n; out.data[i + 3] = a / n;
    }
  }
  return out;
}

const lerp = (a, b, t) => a + (b - a) * t;
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

// ---------- drawing ----------
const BOLT = [
  [0.60, 0.06], [0.27, 0.55], [0.45, 0.55],
  [0.36, 0.94], [0.74, 0.42], [0.54, 0.42]
];

function drawBolt(cv, cx, cy, scale) {
  const pts = BOLT.map(([x, y]) => [cx + (x - 0.5) * scale, cy + (y - 0.5) * scale]);
  const gold = hex("#d8a544");
  fillPolygon(cv, pts, () => [...gold, 255]);
}

function icon(size, { maskable = false, rounded = true } = {}) {
  const S = 3; // supersampling
  const cv = canvas(size * S, size * S);
  const W = cv.w;
  const inkA = hex("#241a12");
  const inkB = hex("#4a3520");
  const radius = rounded && !maskable ? W * 0.22 : 0;

  fillRoundedRect(cv, 0, 0, W, W, radius, (x, y) => {
    const t = (x / W + y / W) / 2;
    return [lerp(inkA[0], inkB[0], t), lerp(inkA[1], inkB[1], t), lerp(inkA[2], inkB[2], t), 255];
  });
  // blood-red disc behind the bolt
  const cx = W / 2, cy = W / 2, rr = W * (maskable ? 0.34 : 0.38);
  for (let y = Math.floor(cy - rr); y < Math.ceil(cy + rr); y++) {
    for (let x = Math.floor(cx - rr); x < Math.ceil(cx + rr); x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= rr) blend(cv, x, y, 0xb3, 0x26, 0x2b, 255);
    }
  }
  drawBolt(cv, W / 2, W / 2, W * (maskable ? 0.58 : 0.7));
  return downsample(cv, S);
}

function ogImage() {
  const S = 2; // supersampling for smooth edges
  const w = 1200 * S, h = 630 * S;
  const cv = canvas(w, h);
  const bg = hex("#17120e");
  const glowA = hex("#b3262b"), glowB = hex("#d8a544");
  const k = (v) => v * S;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = bg[0], g = bg[1], b = bg[2];
      const dA = Math.hypot(x - k(980), y - k(90)) / k(620);
      if (dA < 1) { const t = (1 - dA) * 0.42; r += glowA[0] * t; g += glowA[1] * t; b += glowA[2] * t; }
      const dB = Math.hypot(x - k(140), y - k(620)) / k(560);
      if (dB < 1) { const t = (1 - dB) * 0.30; r += glowB[0] * t; g += glowB[1] * t; b += glowB[2] * t; }
      const i = (y * w + x) * 4;
      cv.data[i] = Math.min(255, r); cv.data[i + 1] = Math.min(255, g); cv.data[i + 2] = Math.min(255, b); cv.data[i + 3] = 255;
    }
  }

  drawBolt(cv, k(400), k(300), k(420));

  const reds = [2, 6];
  const cell = k(84), gap = k(16), cols = 5;
  const gx = k(860), gy = k(315);
  const parchment = hex("#efe3c8");
  for (let i = 0; i < 10; i++) {
    const cx = gx + (i % cols - (cols - 1) / 2) * (cell + gap);
    const cy = gy + (Math.floor(i / cols) - 0.5) * (cell + gap);
    const color = reds.includes(i) ? hex("#b3262b") : parchment;
    fillRoundedRect(cv, cx - cell / 2, cy - cell / 2, cx + cell / 2, cy + cell / 2, k(14),
      () => [color[0], color[1], color[2], 235]);
  }
  return downsample(cv, S);
}

// ---------- output ----------
const out = path.join(__dirname, "..");
const iconsDir = path.join(out, "icons");
fs.mkdirSync(iconsDir, { recursive: true });

const write = (file, cv) => fs.writeFileSync(file, encodePNG(cv.w, cv.h, cv.data));

write(path.join(iconsDir, "icon-192.png"), icon(192));
write(path.join(iconsDir, "icon-512.png"), icon(512));
write(path.join(iconsDir, "icon-512-maskable.png"), icon(512, { maskable: true }));
write(path.join(iconsDir, "apple-touch-icon.png"), icon(180, { rounded: false }));
write(path.join(out, "og-image.png"), ogImage());

console.log("icons + og-image generated");
