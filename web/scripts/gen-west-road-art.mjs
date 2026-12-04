// R10a: generator dasar peta Jalan Barat (west_road). Menulis public/assets/environment/west_road/ground.png.
// Sebelumnya tanah dilukis saat runtime dengan noise + dither Bayer (berderau, buram, area luar padang = blok hitam).
// Kini dipanggang dengan GroundKit + palet Hutan 1 (sebahasa dengan Hutan 1 / Tepi Hutan): rumput bergumpal menurut cahaya,
// lantai hutan teduh di bawah barisan pohon, jalan dengan tepi bergelombang, jejak roda, kerikil, kubangan, dataran batu
// Tebing Angin, jumput rumput, serasah, bayangan pohon. Geometri: src/game/data/maps/westRoad.map.mjs.
//   node scripts/gen-west-road-art.mjs        (deterministik)
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WEST_W as W, WEST_H as H, WEST_ROAD_PATHS, WEST_WALKABLE, WEST_REST, WEST_CHEST, westRoadProps } from '../src/game/data/maps/westRoad.map.mjs';
import { clamp, encodePNG, hash, makeNoise, shade, smooth, writeFileDeep } from './lib/pixelkit.mjs';
import { forest1Palette } from './lib/palettes.mjs';
import { GroundKit, SHADOW_OF } from './lib/groundKit.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const P = forest1Palette();
const { u, vnoise } = makeNoise(1e9, 1);
const kit = new GroundKit(P, W, H, { zs: 1e9, PP: 0, copies: 0, u, vnoise });
const D = P.dirt, S = P.stone;
const props = westRoadProps();

const segDist = (x, y, x0, y0, x1, y1) => {
  const dx = x1 - x0, dy = y1 - y0, t = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy), 0, 1);
  return Math.hypot(x - (x0 + dx * t), y - (y0 + dy * t));
};
function pathDist(x, y) {
  let best = Infinity;
  for (const p of WEST_ROAD_PATHS) for (let i = 0; i + 1 < p.pts.length; i++) {
    const [ax, ay] = p.pts[i], [bx, by] = p.pts[i + 1];
    best = Math.min(best, segDist(x, y, ax, ay, bx, by) - p.width / 2);
  }
  return best;
}
const inShape = (s, x, y) => s.shape === 'rect' ? x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h : ((x - s.cx) / s.rx) ** 2 + ((y - s.cy) / s.ry) ** 2 <= 1;
/** Jarak lembut ke tepi padang (positif di dalam): dipakai untuk cahaya & bayangan barisan pohon. */
const meadowIn = (x, y) => {
  const wob = (vnoise(x, 0, 60, 23) - 0.5) * 18;
  return WEST_WALKABLE.some(s => inShape(s, x, y + wob));
};
const plateau = { cx: 1008, cy: 160, rx: 150, ry: 70 };
const plat = (x, y) => Math.hypot((x - plateau.cx) / plateau.rx, (y - plateau.cy) / plateau.ry);

/** f > 0 di dalam tanah jalan (px dari tepi), tepi bergelombang. */
function dirtField(x, y) {
  const wob = (vnoise(x, y, 14, 7) - 0.5) * 6 + (vnoise(x, y, 40, 8) - 0.5) * 7;
  return -pathDist(x, y) + wob * 0.5;
}
/** Jarak (px) ke bentuk area pijak; 0 di dalam. */
const shapeDist = (s, x, y) => {
  if (s.shape === 'rect') return Math.hypot(Math.max(s.x - x, 0, x - s.x - s.w), Math.max(s.y - y, 0, y - s.y - s.h));
  return Math.max(0, (Math.hypot((x - s.cx) / s.rx, (y - s.cy) / s.ry) - 1) * Math.min(s.rx, s.ry));
};
/** Kedalaman (px) ke dalam padang utama; negatif = di bawah barisan pohon. Cabang & dataran dihitung sebagai padang. */
const meadowDepth = (x, y) => {
  const wob = (vnoise(x, 0, 60, 23) - 0.5) * 18 + (vnoise(x, y, 17, 24) - 0.5) * 8;
  let d = Math.min(y - 340, 760 - y) + wob;
  for (const s of WEST_WALKABLE.slice(1)) d = Math.max(d, 26 - shapeDist(s, x, y) * 0.9);
  return d;
};
/** Cahaya 0..1: padang terbuka terang, meredup bertahap ke barisan pohon, lantai hutan teduh (tanpa tepi keras). */
const sunAt = (x, y) => {
  const depth = meadowDepth(x, y);
  if (depth < 0) return 0.06 + 0.3 * smooth(-70, 0, depth);
  let s = 0.36 + smooth(0, 120, depth) * 0.54;
  s = Math.max(s, 1 - smooth(10, 70, pathDist(x, y))) * 0.95;
  if (plat(x, y) < 1.2) s = 0.9;
  return clamp(s, 0, 1);
};

kit.paintBase({
  grassTone: (x, y) => {
    const n = vnoise(x, y, 32, 4) * 0.4 + vnoise(x, y, 12, 5) * 0.4 + vnoise(x, y, 5, 6) * 0.2;
    let t = 1.2 + sunAt(x, y) * 2.8 + (n - 0.5) * 2.1;
    return clamp(Math.round(t), 1, 6);
  },
  dirtField,
  dirtTone: (x, y) => {
    const n = vnoise(x, y, 9, 41) * 0.55 + vnoise(x, y, 4, 43) * 0.45;
    let t = 3 + (n - 0.5) * 2.2;
    if (Math.hypot(x - WEST_REST.x, (y - WEST_REST.y) * 1.6) < 50) t -= 0.6; // pelataran api: tanah terinjak lebih gelap
    return clamp(Math.round(t), 2, 4);
  },
});

// ---- Tebing Angin: dataran batu (lempeng retak, bibir terang di sisi cahaya) + muka tebing gelap di bawah bibir
kit.overlay((x, y, c) => {
  const d = plat(x, y) + (vnoise(x, y, 9, 51) - 0.5) * 0.12;
  if (d < 1) {
    if (dirtField(x, y) > 0) return null;          // jalan setapak menembus dataran
    let t = 2.4 + (vnoise(x, y, 11, 52) - 0.5) * 1.8 + (d > 0.9 ? 1 : 0);
    if (hash(x >> 2, y >> 1, 53) < 0.03) t -= 1.4;   // retakan
    if (hash(x, y, 54) < 0.02) return P.grass[3];    // rumput di sela batu
    return S[clamp(Math.round(t), 1, 4)];
  }
  const below = y > plateau.cy && y < plateau.cy + 64 && Math.abs(x - plateau.cx) < 168
    && ((x - plateau.cx) / plateau.rx) ** 2 + ((y - 34 - plateau.cy) / plateau.ry) ** 2 < 1 && !meadowIn(x, y);
  if (below) {
    const band = (y - plateau.cy) % 9 < 1 ? -1 : 0;
    return S[clamp(Math.round(1.2 + band + (vnoise(x, y, 6, 55) - 0.5) * 1.6), 0, 2)];
  }
  return null;
});

// ---- jejak roda di jalan utama, kerikil, kubangan
const main = WEST_ROAD_PATHS[0].pts;
for (let i = 0; i + 1 < main.length; i++) {
  const [ax, ay] = main[i], [bx, by] = main[i + 1];
  const len = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / len, ny = (bx - ax) / len;
  for (let s = 0; s < len; s++) for (const off of [-10, 10]) {
    const x = Math.round(ax + (bx - ax) * s / len + nx * off), y = Math.round(ay + (by - ay) * s / len + ny * off);
    if (vnoise(x, off, 26, 61) < 0.34) continue;
    const c = kit.get(x, y);
    if (c && c.ramp === D && kit.F[y * W + x] > 8) { kit.set(x, y, D[1]); kit.set(x, y + 1, D[4]); }
  }
}
for (const [x, y, rx, ry] of [[1460, 538, 16, 5], [1180, 476, 12, 4], [820, 512, 18, 5.5], [430, 512, 13, 4.5], [1012, 400, 9, 3.5]]) kit.puddle(x, y, rx, ry, 91 + x);
for (let x = 40; x < W; x += 74) {
  const y = Math.round(472 + (x > 380 ? 48 : 0) + (hash(x, 1, 7) - 0.5) * 30);
  if (dirtField(x, y) > 4) kit.pebbles(x, y, 2 + (x % 3));
}
for (const [x, y] of [[1010, 300], [1006, 250], [620, 650], [606, 760], [600, 820], [WEST_CHEST.x - 30, WEST_CHEST.y + 6]]) kit.pebbles(x, y, 3);

// ---- bunga kecil bergerombol di padang terang (bukan sebar acak)
for (const [cx, cy, n, col] of [[1640, 446, 9, 0], [980, 616, 8, 1], [240, 700, 10, 2], [1380, 680, 7, 0], [300, 404, 6, 1], [760, 690, 7, 2]]) {
  for (let k = 0; k < n; k++) {
    const x = Math.round(cx + (hash(cx, k, 3) - 0.5) * 44), y = Math.round(cy + (hash(cy, k, 4) - 0.5) * 20);
    if (!kit.isGrass(kit.get(x, y))) continue;
    const petal = [P.litter[2], [222, 210, 236], [235, 199, 96]][col];
    kit.set(x, y, petal); kit.set(x, y + 1, shade(kit.get(x, y + 1) ?? P.grass[3], -1));
  }
}

kit.tufts({ sunAt, dirtField });
kit.litterNearTrees(props.map(p => ({ ...p, y: Math.max(400, Math.min(620, p.y)) })));
kit.shadows(props, SHADOW_OF);
kit.finish();

const out = resolve(here, '../public/assets/environment/west_road/ground.png');
writeFileDeep(out, encodePNG(W, H, kit.canvas.d));
console.log(`west_road ground.png ${W}x${H}, ${props.length} prop`);
