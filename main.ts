// Draw the Cutest Puppy — a program that draws one cute puppy image with code.
// Stdlib only (node:fs, node:path, node:zlib). No network, no dependencies,
// fully deterministic: the same run always produces the same PNG bytes.
// Writes exactly one file: $MAKEFUN_OUTPUT_DIR/entry.png (default /output/entry.png).
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;
const SS = 2; // supersampling factor for smooth anti-aliased edges
const SW = W * SS;
const SH = H * SS;

// ---------------------------------------------------------------------------
// Raster buffer (supersampled RGB, blended with source-over alpha)
// ---------------------------------------------------------------------------
const buf = new Uint8Array(SW * SH * 3);

function blend(x, y, r, g, b, a) {
  if (x < 0 || y < 0 || x >= SW || y >= SH || a <= 0) return;
  const i = (y * SW + x) * 3;
  const ia = 1 - a;
  buf[i] = Math.round(buf[i] * ia + r * a);
  buf[i + 1] = Math.round(buf[i + 1] * ia + g * a);
  buf[i + 2] = Math.round(buf[i + 2] * ia + b * a);
}

function fillEllipse(cx, cy, rx, ry, rotDeg, color, alpha = 1) {
  const rot = (rotDeg * Math.PI) / 180;
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  const R = Math.max(rx, ry);
  const x0 = Math.max(0, Math.floor((cx - R) * SS));
  const x1 = Math.min(SW - 1, Math.ceil((cx + R) * SS));
  const y0 = Math.max(0, Math.floor((cy - R) * SS));
  const y1 = Math.min(SH - 1, Math.ceil((cy + R) * SS));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const px = (x + 0.5) / SS - cx;
      const py = (y + 0.5) / SS - cy;
      const dx = px * cos + py * sin;
      const dy = -px * sin + py * cos;
      const v = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
      if (v <= 1) blend(x, y, color[0], color[1], color[2], alpha);
    }
  }
}

const circle = (cx, cy, r, color, alpha = 1) =>
  fillEllipse(cx, cy, r, r, 0, color, alpha);

function fillPolygon(points, color, alpha = 1) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const x0 = Math.max(0, Math.floor(Math.min(...xs) * SS));
  const x1 = Math.min(SW - 1, Math.ceil(Math.max(...xs) * SS));
  const y0 = Math.max(0, Math.floor(Math.min(...ys) * SS));
  const y1 = Math.min(SH - 1, Math.ceil(Math.max(...ys) * SS));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const px = (x + 0.5) / SS;
      const py = (y + 0.5) / SS;
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [xi, yi] = points[i];
        const [xj, yj] = points[j];
        if (
          yi > py !== yj > py &&
          px < ((xj - xi) * (py - yi)) / (yj - yi) + xi
        ) {
          inside = !inside;
        }
      }
      if (inside) blend(x, y, color[0], color[1], color[2], alpha);
    }
  }
}

function thickLine(x1, y1, x2, y2, w, color, alpha = 1) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(2, Math.ceil(len * SS));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    circle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, w / 2, color, alpha);
  }
}

function arcStroke(cx, cy, r, a0Deg, a1Deg, w, color, alpha = 1) {
  const steps = Math.max(4, Math.ceil(((a1Deg - a0Deg) * Math.PI) / 180 * r * SS));
  for (let i = 0; i <= steps; i++) {
    const a = ((a0Deg + ((a1Deg - a0Deg) * i) / steps) * Math.PI) / 180;
    circle(cx + Math.cos(a) * r, cy + Math.sin(a) * r, w / 2, color, alpha);
  }
}

function heart(cx, cy, s, color, alpha = 1) {
  circle(cx - s * 0.36, cy - s * 0.18, s * 0.42, color, alpha);
  circle(cx + s * 0.36, cy - s * 0.18, s * 0.42, color, alpha);
  fillPolygon(
    [
      [cx - s * 0.72, cy - s * 0.05],
      [cx + s * 0.72, cy - s * 0.05],
      [cx, cy + s * 0.85],
    ],
    color,
    alpha,
  );
}

function quadBezier(p0, p1, p2, w, color, alpha = 1) {
  const steps = 60;
  let prev = p0;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const x =
      (1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0];
    const y =
      (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1];
    thickLine(prev[0], prev[1], x, y, w, color, alpha);
    prev = [x, y];
  }
}

// ---------------------------------------------------------------------------
// Palette
// ---------------------------------------------------------------------------
const FUR = [233, 184, 114];
const FUR_DARK = [201, 143, 74];
const FUR_SHADE = [217, 158, 82];
const EAR = [138, 90, 51];
const EAR_INNER = [110, 69, 37];
const CREAM = [255, 244, 224];
const MUZZLE = [255, 248, 236];
const NOSE = [51, 36, 28];
const EYE = [36, 24, 17];
const TONGUE = [255, 143, 168];
const TONGUE_DARK = [229, 107, 133];
const BLUSH = [255, 158, 176];
const BOW = [224, 87, 66];
const HEART = [255, 122, 158];
const WHISKER = [185, 138, 90];

// ---------------------------------------------------------------------------
// Background: warm cream gradient with a soft radial glow and faint dots
// ---------------------------------------------------------------------------
for (let y = 0; y < SH; y++) {
  for (let x = 0; x < SW; x++) {
    const ny = y / SH;
    const t = ny;
    let r = 255 + (255 - 255) * t;
    let g = 233 + (217 - 233) * t;
    let b = 201 + (168 - 201) * t;
    const dx = (x / SW - 0.5) * 2;
    const dy = (y / SH - 0.42) * 2;
    const d = Math.sqrt(dx * dx + dy * dy);
    const glow = Math.max(0, 1 - d) * 0.35;
    r = Math.min(255, r + 255 * glow * 0.12);
    g = Math.min(255, g + 245 * glow * 0.12);
    b = Math.min(255, b + 225 * glow * 0.12);
    const i = (y * SW + x) * 3;
    buf[i] = Math.round(r);
    buf[i + 1] = Math.round(g);
    buf[i + 2] = Math.round(b);
  }
}

// faint polka dots
for (const [dx, dy, dr] of [
  [150, 180, 16], [880, 150, 20], [120, 700, 18], [900, 640, 14],
  [240, 90, 12], [760, 90, 12], [60, 420, 12], [960, 420, 12],
]) {
  circle(dx, dy, dr, [255, 220, 180], 0.5);
}

// floating hearts (the "aww" garnish, kept small so the puppy dominates)
heart(852, 208, 30, HEART, 0.85);
heart(168, 268, 22, HEART, 0.8);
heart(896, 392, 17, HEART, 0.75);
heart(118, 560, 14, HEART, 0.6);

// ---------------------------------------------------------------------------
// Rug + soft shadow
// ---------------------------------------------------------------------------
fillEllipse(512, 936, 340, 72, 0, [239, 201, 164], 1);
fillEllipse(512, 930, 300, 58, 0, [245, 214, 182], 1);
fillEllipse(512, 952, 265, 34, 0, [201, 138, 94], 0.35);

// paw print on the rug (bottom left)
circle(196, 908, 22, [217, 142, 106], 0.55);
circle(168, 878, 10, [217, 142, 106], 0.55);
circle(192, 866, 10, [217, 142, 106], 0.55);
circle(216, 874, 10, [217, 142, 106], 0.55);

// ---------------------------------------------------------------------------
// Tail (behind the body, wagging low to the right so it reads as a tail,
// not a raised arm: it stays below the shoulder line and ends in a soft tip)
// ---------------------------------------------------------------------------
quadBezier([678, 858], [796, 856], [858, 776], 46, FUR_SHADE, 1);
circle(858, 776, 28, FUR, 1);
circle(858, 776, 17, CREAM, 1);

// ---------------------------------------------------------------------------
// Body (sitting) + belly + front paws
// ---------------------------------------------------------------------------
fillEllipse(512, 806, 216, 168, 0, FUR_DARK, 1); // soft outline
fillEllipse(512, 802, 208, 160, 0, FUR, 1);
fillEllipse(512, 838, 132, 108, 0, MUZZLE, 1);
// back paws peeking out at the sides
fillEllipse(330, 918, 58, 34, 0, FUR_SHADE, 1);
fillEllipse(694, 918, 58, 34, 0, FUR_SHADE, 1);
// front paws
fillEllipse(432, 924, 64, 42, 0, CREAM, 1);
fillEllipse(592, 924, 64, 42, 0, CREAM, 1);
thickLine(432, 896, 432, 936, 4, [190, 140, 90], 0.8);
thickLine(592, 896, 592, 936, 4, [190, 140, 90], 0.8);

// ---------------------------------------------------------------------------
// Head
// ---------------------------------------------------------------------------
fillEllipse(512, 420, 246, 216, 0, FUR_DARK, 1); // soft outline
fillEllipse(512, 420, 238, 208, 0, FUR, 1);

// floppy ears (long, droopy, darker brown, hanging beside the cheeks)
fillEllipse(288, 492, 70, 158, 18, EAR, 1);
fillEllipse(736, 492, 70, 158, -18, EAR, 1);
fillEllipse(292, 520, 42, 108, 18, EAR_INNER, 1);
fillEllipse(732, 520, 42, 108, -18, EAR_INNER, 1);

// forehead tuft
fillEllipse(470, 222, 26, 42, -24, FUR_SHADE, 1);
fillEllipse(512, 208, 26, 46, 0, FUR_SHADE, 1);
fillEllipse(554, 222, 26, 42, 24, FUR_SHADE, 1);

// ---------------------------------------------------------------------------
// Face: big round eyes, muzzle, nose, tongue, blush, whiskers
// ---------------------------------------------------------------------------
// blush
fillEllipse(352, 512, 44, 26, 0, BLUSH, 0.55);
fillEllipse(672, 512, 44, 26, 0, BLUSH, 0.55);

// muzzle
fillEllipse(512, 516, 120, 80, 0, MUZZLE, 1);

// tongue (sticking out, happy)
fillEllipse(512, 596, 44, 62, 0, TONGUE_DARK, 1);
fillEllipse(512, 592, 38, 56, 0, TONGUE, 1);
thickLine(512, 566, 512, 636, 4, TONGUE_DARK, 0.9);

// nose
fillEllipse(512, 478, 44, 30, 0, NOSE, 1);
fillEllipse(498, 468, 12, 7, -20, [255, 255, 255], 0.55);

// mouth smile curves (over the tongue top)
arcStroke(478, 508, 34, 15, 165, 6, NOSE, 1);
arcStroke(546, 508, 34, 15, 165, 6, NOSE, 1);

// eyes — oversized, dark, glossy
circle(424, 398, 47, EYE, 1);
circle(600, 398, 47, EYE, 1);
circle(408, 380, 17, [255, 255, 255], 1);
circle(584, 380, 17, [255, 255, 255], 1);
circle(440, 416, 7, [255, 255, 255], 0.9);
circle(616, 416, 7, [255, 255, 255], 0.9);
// eyelashes
thickLine(388, 356, 372, 340, 5, EYE, 1);
thickLine(406, 350, 398, 330, 5, EYE, 1);
thickLine(636, 356, 652, 340, 5, EYE, 1);
thickLine(618, 350, 626, 330, 5, EYE, 1);
// eyebrows (raised, pleading-cute)
arcStroke(424, 336, 40, 195, 345, 7, FUR_SHADE, 1);
arcStroke(600, 336, 40, 195, 345, 7, FUR_SHADE, 1);

// whiskers
thickLine(398, 500, 330, 486, 3, WHISKER, 0.75);
thickLine(398, 522, 332, 522, 3, WHISKER, 0.75);
thickLine(398, 544, 334, 558, 3, WHISKER, 0.75);
thickLine(626, 500, 694, 486, 3, WHISKER, 0.75);
thickLine(626, 522, 692, 522, 3, WHISKER, 0.75);
thickLine(626, 544, 690, 558, 3, WHISKER, 0.75);

// little coral bow on the left ear
fillPolygon([[296, 330], [252, 306], [252, 354]], BOW, 1);
fillPolygon([[296, 330], [340, 306], [340, 354]], BOW, 1);
circle(296, 330, 14, [192, 62, 48], 1);

// ---------------------------------------------------------------------------
// Downsample supersampled buffer to 1024x1024 RGB
// ---------------------------------------------------------------------------
const rgb = Buffer.alloc(W * H * 3);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0;
    for (let sy = 0; sy < SS; sy++) {
      for (let sx = 0; sx < SS; sx++) {
        const i = ((y * SS + sy) * SW + (x * SS + sx)) * 3;
        r += buf[i];
        g += buf[i + 1];
        b += buf[i + 2];
      }
    }
    const o = (y * W + x) * 3;
    const n = SS * SS;
    rgb[o] = Math.round(r / n);
    rgb[o + 1] = Math.round(g / n);
    rgb[o + 2] = Math.round(b / n);
  }
}

// ---------------------------------------------------------------------------
// Minimal PNG encoder (stdlib zlib + CRC32, filter 0 per row)
// ---------------------------------------------------------------------------
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(data) {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(8 + data.length + 4);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  const crc = crc32(Buffer.concat([Buffer.from(type, "ascii"), data]));
  out.writeUInt32BE(crc, 8 + data.length);
  return out;
}

function encodePNG(width, height, rgbData) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type 2 = RGB
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  const raw = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 3)] = 0; // filter type 0 (None)
    rgbData.copy(raw, y * (1 + width * 3) + 1, y * width * 3, (y + 1) * width * 3);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Write the single output file and enforce the gate
// ---------------------------------------------------------------------------
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
const png = encodePNG(W, H, rgb);
if (png.length > 1048576) {
  throw new Error(`gate violated: entry.png is ${png.length} bytes (> 1 MiB)`);
}
writeFileSync(join(outDir, "entry.png"), png);
