import Phaser from 'phaser';
import type { StageId } from '../combat/stageMap';

/**
 * Panggung battle prosedural. R2b memoles hutan & Benteng; R2c (§8.3) menjadikannya SATU LATAR PER AREA:
 * Hutan Awal, Tepi Hutan, Hutan Lama, Kuil Jejak, Benteng Penjaga, Puncak Benteng (pemetaan di combat/stageMap.ts).
 * Semua lapisan digambar pada resolusi PANGGUNG (piksel logis, kamera zoom bulat) dengan palet terbatas + dither Bayer
 * agar tetap terbaca sebagai pixel art, dan memakai ulang atlas props lingkungan yang sudah ada (tidak ada art baru).
 * Noise ber-seed: tampilan identik di tiap sesi/screenshot. Reduced Flashes = semua lapisan diam (tanpa tween).
 */

export type StageAdd = <T extends Phaser.GameObjects.GameObject>(o: T) => T;
export interface StageView { w: number; h: number }
export interface StageOpts { reducedMotion?: boolean }

let stageTexCount = 0;

// ------------------------------------------------------------------ utilitas noise & palet

type RGB = readonly [number, number, number];
const hex = (c: string): RGB => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const pal = (...cs: string[]): RGB[] => cs.map(hex);

function hash2(ix: number, iy: number, seed: number): number {
  let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iy | 0, 668265263) ^ Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function valueNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed), b = hash2(ix + 1, iy, seed), c = hash2(ix, iy + 1, seed), d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
function fbm(x: number, y: number, seed: number, octaves = 3): number {
  let v = 0, amp = 0.5, f = 1, n = 0;
  for (let i = 0; i < octaves; i++) { v += amp * valueNoise(x * f, y * f, seed + i * 17); n += amp; amp *= 0.5; f *= 2; }
  return v / n;
}
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const bayer = (x: number, y: number): number => BAYER4[(y & 3) * 4 + (x & 3)]!;
/** Nilai kontinu -> indeks palet dengan dither ordered (pixel art, tanpa gradasi halus). */
const pick = (p: readonly RGB[], s: number, x: number, y: number): RGB => p[Math.max(0, Math.min(p.length - 1, Math.floor(s + bayer(x, y) - 0.5)))]!;
const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

/** Satu lapisan kanvas seukuran panggung; teksturnya dibuang bersama objeknya. */
function layer(scene: Phaser.Scene, add: StageAdd, view: StageView, depth: number, paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): Phaser.GameObjects.Image {
  const w = Math.ceil(view.w), h = Math.ceil(view.h);
  const key = `battle-stage-${++stageTexCount}`;
  const tex = scene.textures.createCanvas(key, w, h)!;
  paint(tex.getContext(), w, h);
  tex.refresh();
  const img = add(scene.add.image(0, 0, key).setOrigin(0, 0).setDepth(depth));
  img.once(Phaser.GameObjects.Events.DESTROY, () => { if (scene.textures.exists(key)) scene.textures.remove(key); });
  return img;
}

/** Tulis piksel per piksel lewat ImageData (cepat; panggung paling besar ±700×400). */
function pixels(ctx: CanvasRenderingContext2D, w: number, h: number, y0: number, y1: number, fn: (x: number, y: number) => RGB | null): void {
  const top = Math.max(0, Math.floor(y0)), bottom = Math.min(h, Math.ceil(y1));
  if (bottom <= top) return;
  const img = ctx.createImageData(w, bottom - top);
  const d = img.data;
  for (let y = top; y < bottom; y++) for (let x = 0; x < w; x++) {
    const c = fn(x, y);
    if (!c) continue;
    const i = ((y - top) * w + x) * 4;
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, top);
}

function vignette(scene: Phaser.Scene, add: StageAdd, view: StageView, rgb: string, strength: number): void {
  layer(scene, add, view, -0.5, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h * 0.52, h * 0.42, w / 2, h * 0.52, Math.hypot(w, h) * 0.62);
    g.addColorStop(0, `rgba(${rgb},0)`);
    g.addColorStop(1, `rgba(${rgb},${strength})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

// ------------------------------------------------------------------ panggung hutan (dikonfigurasi per area)

type Shaft = readonly [x0: number, wTop: number, wBot: number, slant: number, alpha: number];
type Prop = readonly [frame: string, fx: number, fy: number, flip: boolean];

interface ForestCfg {
  seed: number;
  pal: {
    sky: readonly RGB[]; farLine: readonly RGB[]; nearLine: readonly RGB[]; canopy: readonly RGB[];
    grass: readonly RGB[]; dirt: readonly RGB[]; pebble: readonly RGB[]; blade: readonly RGB[];
  };
  /** Garis lantai (pecahan tinggi). */
  floor: number;
  /** Tinggi barisan pohon jauh/dekat [dasar, amplitudo] & frekuensi noise (besar = bukit landai). */
  far: { base: number; amp: number; freq: number; jag: number };
  near: { base: number; amp: number; freq: number; jag: number; trunks: boolean };
  /** 0 = kanopi gantung rapat, 1 = tidak ada kanopi di tengah (langit terbuka). */
  open: number;
  hang: number;
  skyCurve: number;
  fog: { rgb: string; a: number };
  /** Kabut tipis setinggi kaki yang bergeser pelan (Hutan Lama). */
  groundFog?: { rgb: string; a: number };
  /** Cahaya matahari rendah (ADD) di langit. */
  sun?: { x: number; y: number; r: number; rgb: string; a: number };
  atlas: string;
  /** true = origin dari pivot JSON atlas; false = (0.5, 1) seperti panggung R2b. */
  metaPivot: boolean;
  trees: readonly Prop[];
  bushes: readonly Prop[];
  decor: readonly Prop[];
  shafts: readonly Shaft[];
  shaftRgb: string;
  motes: { color: number; count: number };
  vignette: { rgb: string; a: number };
}

/** Hutan Awal (Hollowling Bab I) = panggung R2b yang sudah disetujui GD; angka dibiarkan persis. */
const FOREST_EARLY: ForestCfg = {
  seed: 2111,
  pal: {
    sky: pal('#0b160f', '#0f1d15', '#14261b', '#1a3022', '#213a2a', '#294533', '#33523d', '#3e5f48'),
    farLine: pal('#22392b', '#284232', '#2f4c39'),
    nearLine: pal('#132419', '#172b1e', '#1c3324'),
    canopy: pal('#060d09', '#0a140e', '#0f1d15'),
    grass: pal('#132419', '#16291d', '#1b3425', '#244330', '#2d543a', '#38653d', '#467a44', '#58904f'),
    dirt: pal('#3a2a22', '#45322a', '#5f4634', '#6d523a', '#7a5d40', '#8a6a48', '#957650'),
    pebble: pal('#5c6870', '#8a959c'),
    blade: pal('#467a44', '#5b9048', '#72a85c'),
  },
  floor: 0.40,
  far: { base: 0.17, amp: 0.11, freq: 34, jag: 5 },
  near: { base: 0.07, amp: 0.10, freq: 19, jag: 4, trunks: true },
  open: 0, hang: 1, skyCurve: 1.35,
  fog: { rgb: '93,125,104', a: 0.30 },
  atlas: 'forest1_props', metaPivot: false,
  trees: [
    ['tree_twin', 0.03, 0.52, false], ['tree_a', 0.15, 0.43, false], ['tree_pine', 0.255, 0.415, false], ['tree_c', 0.37, 0.46, true],
    ['tree_a', 0.57, 0.42, true], ['tree_fir', 0.685, 0.415, false], ['tree_b', 0.925, 0.445, false], ['tree_twin', 0.99, 0.52, true],
  ],
  // semak di pangkal pohon (menutup akar yang "melayang")
  bushes: [
    ['bush', 0.08, 0.535, false], ['bush_hedge', 0.21, 0.455, false], ['fern', 0.43, 0.47, true], ['bush_berry', 0.62, 0.445, false],
    ['bush', 0.79, 0.47, true], ['fern_b', 0.935, 0.535, false], ['bush_hedge', 0.5, 0.425, true],
  ],
  // Detail lantai hanya di zona aman: tepi kiri/kanan & celah tengah antara musuh (x 0.15–0.36) dan party (x 0.70–0.92),
  // supaya tidak ada prop yang tampak "menempel" di kepala petarung.
  decor: [
    ['rock_l', 0.045, 0.70, false], ['tuft_a', 0.11, 0.62, false], ['mushrooms', 0.415, 0.50, false], ['flowers_v', 0.47, 0.53, false],
    ['tuft_b', 0.6, 0.545, true], ['rock_s', 0.565, 0.495, false], ['flowers', 0.965, 0.70, true], ['fern', 0.995, 0.64, true],
    ['mushrooms_b', 0.635, 0.475, false], ['tuft_a', 0.52, 0.78, false],
  ],
  shafts: [[0.30, 0.035, 0.10, 0.13, 0.11], [0.50, 0.025, 0.075, 0.12, 0.08], [0.66, 0.04, 0.11, 0.14, 0.10]],
  shaftRgb: '222,238,168',
  motes: { color: 0xd8e89a, count: 14 },
  vignette: { rgb: '6,12,9', a: 0.5 },
};

/** Tepi Hutan (Mournfang): langit senja terbuka di tengah, bukit jauh, pohon hanya di tepi, rumput kering, matahari rendah. */
const FOREST_EDGE: ForestCfg = {
  seed: 3181,
  pal: {
    sky: pal('#141f2a', '#1a2830', '#223236', '#2d3d3b', '#3f4a3e', '#5a5840', '#7c6842', '#a07a46', '#c48d4e'),
    farLine: pal('#2c3a37', '#34433d', '#3d4c43'),
    nearLine: pal('#141f17', '#18251b', '#1d2b1f'),
    canopy: pal('#070c08', '#0b120c', '#101a11'),
    grass: pal('#1a2617', '#202d1b', '#28361f', '#344427', '#43532c', '#556332', '#6b7539', '#848744'),
    dirt: pal('#3d2c22', '#4a362a', '#634a36', '#73583e', '#836545', '#94744e', '#a38259'),
    pebble: pal('#6b6a66', '#9a958a'),
    blade: pal('#6b7539', '#848744', '#a0a052'),
  },
  floor: 0.43,
  far: { base: 0.07, amp: 0.07, freq: 110, jag: 0.8 },
  near: { base: 0.05, amp: 0.13, freq: 15, jag: 4, trunks: true },
  open: 0.82, hang: 0.9, skyCurve: 1.1,
  fog: { rgb: '170,140,96', a: 0.24 },
  sun: { x: 0.70, y: 0.34, r: 0.30, rgb: '255,196,120', a: 0.26 },
  atlas: 'forest1_props', metaPivot: false,
  trees: [
    ['tree_pine', 0.025, 0.50, false], ['tree_twin', 0.12, 0.47, true], ['tree_dead', 0.25, 0.445, false],
    ['tree_birch', 0.80, 0.445, true], ['tree_fir', 0.905, 0.48, false], ['tree_pine', 0.985, 0.52, true],
  ],
  bushes: [
    ['bush', 0.06, 0.52, false], ['bush_hedge', 0.18, 0.475, true], ['rock_slab', 0.41, 0.445, false], ['rock_c', 0.47, 0.45, false],
    ['bush', 0.86, 0.485, true], ['stump', 0.635, 0.455, false],
  ],
  decor: [
    ['rock_l', 0.04, 0.72, false], ['tuft_b', 0.12, 0.64, false], ['log', 0.50, 0.505, false], ['flowers_y', 0.43, 0.54, false],
    ['tuft_a', 0.61, 0.55, true], ['rock_s', 0.585, 0.50, false], ['flowers_y', 0.965, 0.72, true], ['tuft_a', 0.53, 0.79, false],
  ],
  shafts: [],
  shaftRgb: '255,210,150',
  motes: { color: 0xf0d090, count: 10 },
  vignette: { rgb: '14,10,6', a: 0.45 },
};

/** Hutan Lama (tutorial duo, patroli, Veyrath): pohon tua raksasa, kabut tebal kebiruan, nisan penjaga, spora pucat. */
const FOREST_OLD: ForestCfg = {
  seed: 5273,
  pal: {
    sky: pal('#070f0e', '#0a1513', '#0e1b19', '#12221f', '#172a26', '#1d322d', '#243a35', '#2c443e'),
    farLine: pal('#1a2d2a', '#1f3430', '#253b37'),
    nearLine: pal('#0d1a18', '#11201d', '#152622'),
    canopy: pal('#040a09', '#07100e', '#0b1714'),
    grass: pal('#0e1d18', '#12241d', '#172d23', '#1d382a', '#254431', '#2e5239', '#396343', '#48744e'),
    dirt: pal('#28221e', '#312924', '#43372d', '#4f4133', '#5a4a39', '#685642', '#735f49'),
    pebble: pal('#56625f', '#83908c'),
    blade: pal('#396343', '#48744e', '#5c8a5e'),
  },
  floor: 0.42,
  far: { base: 0.20, amp: 0.10, freq: 28, jag: 5 },
  near: { base: 0.10, amp: 0.10, freq: 17, jag: 5, trunks: true },
  open: 0, hang: 1.25, skyCurve: 1.5,
  fog: { rgb: '110,146,142', a: 0.42 },
  groundFog: { rgb: '150,182,176', a: 0.13 },
  atlas: 'forest2_props', metaPivot: true,
  trees: [
    ['tree_old_a', 0.03, 0.53, false], ['tree_gnarl', 0.16, 0.445, false], ['tree_spruce_old', 0.27, 0.43, false], ['tree_hollow', 0.385, 0.465, true],
    ['tree_old_b', 0.585, 0.435, true], ['tree_dead2', 0.70, 0.43, false], ['tree_spruce_old', 0.915, 0.46, true], ['tree_old_a', 0.995, 0.53, true],
  ],
  bushes: [
    ['bush', 0.11, 0.545, false], ['stump_old', 0.045, 0.60, false], ['fern', 0.44, 0.475, true], ['bush_hedge', 0.63, 0.455, false],
    ['bush', 0.80, 0.48, true], ['fern_b', 0.94, 0.545, false],
  ],
  decor: [
    ['marker_old', 0.475, 0.47, false], ['marker_broken', 0.535, 0.465, true], ['stake_a', 0.42, 0.52, false], ['stake_c', 0.60, 0.515, false],
    ['leaves_b', 0.13, 0.66, false], ['mushrooms', 0.565, 0.55, false], ['log_short', 0.975, 0.70, true],
    ['leaves_c', 0.62, 0.57, true], ['tuft_a', 0.52, 0.79, false],
  ],
  shafts: [[0.36, 0.02, 0.06, 0.10, 0.07], [0.62, 0.025, 0.07, 0.11, 0.06]],
  shaftRgb: '190,226,214',
  motes: { color: 0xa8d8c8, count: 18 },
  vignette: { rgb: '4,10,10', a: 0.58 },
};

const bell = (x: number, w: number, spread: number): number => Math.exp(-((((x / w) - 0.5) / spread) ** 2));

/** Kotak lahan tempat para petarung berdiri (kaki di 0.56–0.70). */
const CLEARING = { cx: 0.54, cy: 0.66, rx: 0.52, ry: 0.13 } as const;

function putProps(scene: Phaser.Scene, add: StageAdd, view: StageView, atlas: string, list: readonly Prop[], depth: number, metaPivot: boolean): void {
  if (!scene.textures.exists(atlas)) return;
  const tex = scene.textures.get(atlas);
  const meta = metaPivot ? scene.cache.json.get(`${atlas}:meta`) as { frames: Record<string, { pivot?: { x: number; y: number } }> } | undefined : undefined;
  for (const [frame, fx, fy, flip] of list) {
    if (!tex.has(frame)) continue;
    const pv = meta?.frames[frame]?.pivot ?? { x: 0.5, y: 1 };
    add(scene.add.image(Math.round(fx * view.w), Math.round(fy * view.h), atlas, frame).setOrigin(pv.x, pv.y).setDepth(depth).setFlipX(flip));
  }
}

function paintForestLike(cfg: ForestCfg, scene: Phaser.Scene, view: StageView, add: StageAdd, opts: StageOpts): void {
  const { seed, pal: P } = cfg;
  // 1. Langit/kanopi + dua barisan siluet pohon (atau bukit) jauh + kanopi gantung di tepi atas
  layer(scene, add, view, -9, (ctx, w, h) => {
    const floorY = Math.round(h * cfg.floor);
    const farTop: number[] = [], nearTop: number[] = [], hang: number[] = [];
    for (let x = 0; x < w; x++) {
      const openK = 1 - cfg.open * bell(x, w, 0.24);
      farTop[x] = floorY - h * (cfg.far.base + cfg.far.amp * fbm(x / cfg.far.freq, 0.5, seed + 1)) - cfg.far.jag * valueNoise(x / 4.5, 2, seed + 2);
      nearTop[x] = floorY - (h * (cfg.near.base + cfg.near.amp * fbm(x / cfg.near.freq + 40, 1.5, seed + 3)) + cfg.near.jag * valueNoise(x / 3.5, 4, seed + 4)) * openK;
      hang[x] = (h * (0.03 + 0.075 * fbm(x / 21, 3.5, seed + 5)) + 4 * valueNoise(x / 3, 6, seed + 6)) * cfg.hang * (1 - cfg.open * bell(x, w, 0.3));
    }
    pixels(ctx, w, h, 0, floorY + 8, (x, y) => {
      if (y < hang[x]!) return pick(P.canopy, (y / hang[x]!) * 3, x, y);
      if (y >= nearTop[x]!) {
        const trunk = cfg.near.trunks && (x % 41 < 3 || (x + 17) % 59 < 2) && y > nearTop[x]! + 8;
        if (trunk) return P.nearLine[0]!;
        return pick(P.nearLine, y - nearTop[x]! < 2 ? 2.6 : 1 + fbm(x / 6, y / 6, seed + 7) * 1.4, x, y);
      }
      if (y >= farTop[x]!) return pick(P.farLine, y - farTop[x]! < 2 ? 2.7 : 0.6 + fbm(x / 7, y / 7, seed + 8) * 1.6, x, y);
      const t = clamp01(y / floorY);
      return pick(P.sky, Math.pow(t, cfg.skyCurve) * (P.sky.length - 1) + 0.5, x, y);
    });
  });

  // 1b. Matahari rendah (ADD) di belakang bukit
  if (cfg.sun) {
    const sun = cfg.sun;
    layer(scene, add, view, -8.6, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w * sun.x, h * sun.y, 0, w * sun.x, h * sun.y, h * sun.r);
      g.addColorStop(0, `rgba(${sun.rgb},${sun.a})`);
      g.addColorStop(0.35, `rgba(${sun.rgb},${sun.a * 0.45})`);
      g.addColorStop(1, `rgba(${sun.rgb},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h * cfg.floor + 4);
    }).setBlendMode(Phaser.BlendModes.ADD);
  }

  // 2. Lantai hutan bertekstur: rumput berbintik (lebih gelap di bawah kanopi) + lahan tanah tempat petarung berdiri
  layer(scene, add, view, -8, (ctx, w, h) => {
    const floorY = Math.round(h * cfg.floor);
    const cx = w * CLEARING.cx, cy = h * CLEARING.cy, rx = w * CLEARING.rx, ry = h * CLEARING.ry;
    pixels(ctx, w, h, floorY, h, (x, y) => {
      const yy = y - floorY;
      const depth = yy / Math.max(1, h - floorY);
      const u = (x - w / 2) / (12 + yy * 0.16);
      const v = Math.log(1 + yy / 5) * 7;
      let e = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      e += (fbm(x / 9, y / 4, seed + 11) - 0.5) * 0.62;
      const h1 = hash2(x, y, seed + 12);
      if (e < 1) {
        // tanah: lebih terang di tengah lahan, tepi gelap; bekas jejak tipis
        const n = fbm(u * 1.7, v * 1.7, seed + 13);
        let s = 1.4 + n * 2.6 + (1 - e) * 2.0;
        if (e > 0.84) s -= 1.6;
        // kerikil jarang & menggerombol (noise rendah), sebagian 2 piksel dengan bayangan di bawahnya
        const cluster = fbm(x / 14, y / 7, seed + 16) > 0.58;
        const pebbleAt = (px: number, py: number): boolean => hash2(px >> 1, py, seed + 12) < (cluster ? 0.02 : 0.0035);
        if (e < 0.8 && pebbleAt(x, y)) return P.pebble[hash2(x >> 1, y, seed + 17) < 0.35 ? 1 : 0]!;
        if (e < 0.8 && pebbleAt(x, y - 1)) return P.dirt[1]!;
        if (e > 0.9 && h1 < 0.08) return P.blade[0]!;
        return pick(P.dirt, s, x, y);
      }
      const n = fbm(u, v, seed + 14);
      const backShade = clamp01(1 - yy / (h * 0.12)) * (1 - cfg.open * 0.6);
      let s = 1.6 + n * 3.4 + clamp01(1.5 - e) * 1.4 - backShade * 1.9 + depth * 0.4;
      if (e < 1.12) s -= 0.6; // bayangan rumput di tepi lahan
      if (h1 < 0.012 + depth * 0.012) return P.blade[h1 < 0.004 ? 2 : 1]!;
      if (hash2(x, y + 1, seed + 15) < 0.010) s += 1.2; // ujung daun tersorot
      return pick(P.grass, s, x, y);
    });
  });

  // 3. Kabut cakrawala (menyatukan pangkal pohon jauh dengan lantai)
  layer(scene, add, view, -7.5, (ctx, w, h) => {
    const fy = h * cfg.floor;
    const g = ctx.createLinearGradient(0, fy - h * 0.16, 0, fy + h * 0.07);
    g.addColorStop(0, `rgba(${cfg.fog.rgb},0)`);
    g.addColorStop(0.68, `rgba(${cfg.fog.rgb},${cfg.fog.a})`);
    g.addColorStop(1, `rgba(${cfg.fog.rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, fy - h * 0.16, w, h * 0.23);
  });

  // 4. Pohon tengah dari atlas lingkungan yang sudah ada + semak/pakis di pangkalnya + detail lantai di zona aman
  putProps(scene, add, view, cfg.atlas, cfg.trees, -7, cfg.metaPivot);
  putProps(scene, add, view, cfg.atlas, cfg.bushes, -6, cfg.metaPivot);
  putProps(scene, add, view, cfg.atlas, cfg.decor, -3, cfg.metaPivot);

  // 4b. Kabut tipis setinggi kaki yang bergeser pelan (di depan pohon, di belakang petarung)
  if (cfg.groundFog) {
    const gf = cfg.groundFog;
    const fogImg = layer(scene, add, view, -2.5, (ctx, w, h) => {
      for (let i = 0; i < 7; i++) {
        const fx = w * (0.08 + 0.14 * i + 0.05 * hash2(i, 9, seed)), fy = h * (0.50 + 0.12 * hash2(i, 10, seed));
        const r = h * (0.10 + 0.06 * hash2(i, 11, seed));
        const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, r);
        g.addColorStop(0, `rgba(${gf.rgb},${gf.a})`);
        g.addColorStop(1, `rgba(${gf.rgb},0)`);
        ctx.fillStyle = g;
        ctx.save(); ctx.translate(fx, fy); ctx.scale(2.6, 0.45); ctx.translate(-fx, -fy);
        ctx.fillRect(fx - r, fy - r, r * 2, r * 2);
        ctx.restore();
      }
    });
    if (!opts.reducedMotion) scene.tweens.add({ targets: fogImg, x: 10, duration: 7000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  // 5. Berkas cahaya miring dari celah kanopi (ADD, bernapas pelan)
  if (cfg.shafts.length) {
    const shafts = layer(scene, add, view, -6.5, (ctx, w2, h2) => {
      for (const [x0, wTop, wBot, slant, a] of cfg.shafts) {
        const g = ctx.createLinearGradient(0, 0, 0, h2 * 0.74);
        g.addColorStop(0, `rgba(${cfg.shaftRgb},${a})`);
        g.addColorStop(0.6, `rgba(${cfg.shaftRgb},${a * 0.55})`);
        g.addColorStop(1, `rgba(${cfg.shaftRgb},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(w2 * x0, 0);
        ctx.lineTo(w2 * (x0 + wTop), 0);
        ctx.lineTo(w2 * (x0 + slant + wBot), h2 * 0.74);
        ctx.lineTo(w2 * (x0 + slant), h2 * 0.74);
        ctx.closePath();
        ctx.fill();
      }
    }).setBlendMode(Phaser.BlendModes.ADD);
    if (!opts.reducedMotion) scene.tweens.add({ targets: shafts, alpha: 0.55, duration: 4200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  // 6. Kunang-kunang/serbuk cahaya halus (piksel tunggal, melayang pelan)
  fireflies(scene, add, view, seed, opts, cfg.motes.color, cfg.motes.count);

  // 7. Vinyet lembut
  vignette(scene, add, view, cfg.vignette.rgb, cfg.vignette.a);
}

export function paintForestStage(scene: Phaser.Scene, view: StageView, add: StageAdd, opts: StageOpts = {}): void {
  paintForestLike(FOREST_EARLY, scene, view, add, opts);
}

function fireflies(scene: Phaser.Scene, add: StageAdd, view: StageView, seed: number, opts: StageOpts, color: number, count: number): void {
  const { w, h } = view;
  for (let i = 0; i < count; i++) {
    const x = Math.round(w * (0.04 + 0.92 * hash2(i, 1, seed)));
    const y = Math.round(h * (0.16 + 0.42 * hash2(i, 2, seed)));
    const big = hash2(i, 3, seed) > 0.7;
    const mote = add(scene.add.rectangle(x, y, big ? 2 : 1, big ? 2 : 1, color, 0.15).setOrigin(0).setDepth(-2));
    if (opts.reducedMotion) { mote.setAlpha(0.5); continue; }
    scene.tweens.add({ targets: mote, alpha: 0.85, duration: 1400 + hash2(i, 4, seed) * 1800, yoyo: true, repeat: -1, delay: hash2(i, 5, seed) * 2400, ease: 'Sine.easeInOut' });
    scene.tweens.add({ targets: mote, y: y - 4 - Math.round(hash2(i, 6, seed) * 6), x: x + Math.round((hash2(i, 7, seed) - 0.5) * 10), duration: 3200 + hash2(i, 8, seed) * 2600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
}

// ------------------------------------------------------------------ interior batu: dinding bata + lantai ubin (parametrik)

interface WallCfg { brick: readonly RGB[]; mortar: RGB; trim: readonly RGB[]; bw: number; bh: number; top?: number }
interface FloorCfg { stone: readonly RGB[]; seam: RGB; tile: number }

/** Dinding bata: gradasi turun dari atas, bata bervariasi, kilap tipis di tepi atas tiap bata, list bawah. `top` = y awal (pecahan). */
function paintWall(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number, wallBottom: number, c: WallCfg, topEdge?: (x: number) => number): void {
  const by = Math.round(h * wallBottom);
  const trimTop = by - Math.round(h * 0.045);
  const { bw: BW, bh: BH } = c;
  pixels(ctx, w, h, 0, by + 2, (x, y) => {
    if (topEdge && y < topEdge(x)) return null;
    if (y >= trimTop) {
      const ty = y - trimTop;
      if (ty === 0) return c.trim[3]!;
      if (ty === 1) return c.trim[2]!;
      return pick(c.trim, 1.4 + fbm(x / 8, y / 3, seed + 1) * 1.2 - (ty / (by - trimTop)) * 0.8, x, y);
    }
    const row = Math.floor(y / BH);
    const off = row % 2 ? BW / 2 : 0;
    const col = Math.floor((x + off) / BW);
    const ly = y - row * BH, lx = (x + off) - col * BW;
    if (ly === BH - 1 || lx === BW - 1) return c.mortar;
    const t = clamp01(y / trimTop);
    let s = 0.6 + t * 2.6 + (hash2(col, row, seed + 2) - 0.5) * 1.4 + (fbm(x / 5, y / 5, seed + 3) - 0.5) * 1.2;
    if (ly === 0) s += 1.1;
    if (lx === 0) s += 0.5;
    if (topEdge && y - topEdge(x) < 2) s += 1.4; // tepi patahan tersorot langit
    if (hash2(x, y, seed + 4) < 0.006) s -= 2;
    return pick(c.brick, s, x, y);
  });
}

/** Lantai batu ubin berperspektif: baris makin renggang ke depan, sambungan vertikal menyatu ke titik hilang. */
function paintFloor(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number, wallBottom: number, c: FloorCfg, shadeRgb: string): void {
  const fy = Math.round(h * wallBottom);
  const rows: number[] = [0];
  for (let y = 0, step = 4; y < h; ) { y += step; rows.push(Math.round(y)); step *= 1.33; }
  pixels(ctx, w, h, fy, h, (x, y) => {
    const yy = y - fy;
    let r = 0;
    while (r + 1 < rows.length && rows[r + 1]! <= yy) r++;
    if (rows[r] === yy && r > 0) return c.seam;
    const d = yy / Math.max(1, h - fy);
    const cu = (x - w / 2) / ((0.32 + 0.68 * d) * c.tile) + (r % 2) * 0.5;
    const ci = Math.floor(cu);
    const fx = cu - ci;
    const seamW = 1 / ((0.32 + 0.68 * d) * c.tile);
    if (fx < seamW) return c.seam;
    let s = 1.2 + (hash2(ci, r, seed + 5) - 0.5) * 1.6 + (fbm(x / 6, y / 4, seed + 6) - 0.5) * 1.4 + d * 1.3;
    if (yy === rows[r]! + 1) s += 1.0;
    if (hash2(x, y, seed + 7) < 0.006) s -= 1.8;
    return pick(c.stone, s, x, y);
  });
  // bayangan kontak dinding-lantai
  const g = ctx.createLinearGradient(0, fy, 0, fy + h * 0.06);
  g.addColorStop(0, `rgba(${shadeRgb},0.55)`);
  g.addColorStop(1, `rgba(${shadeRgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, fy, w, h * 0.06);
}

/** Genangan cahaya hangat/dingin (ADD) di dinding & lantai pada posisi x tertentu, berdenyut. */
function glowPools(scene: Phaser.Scene, add: StageAdd, view: StageView, xs: readonly number[], rgb: string, a: number, opts: StageOpts, wallY = 0.40, floorY = 0.53, ms = 900): void {
  const glow = layer(scene, add, view, -5.5, (ctx, w, h) => {
    for (const fx of xs) {
      const gx = w * fx, gy = h * wallY;
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, h * 0.22);
      g.addColorStop(0, `rgba(${rgb},${a})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(gx - h * 0.22, gy - h * 0.22, h * 0.44, h * 0.44);
      const p = ctx.createRadialGradient(gx, h * floorY, 0, gx, h * floorY, h * 0.12);
      p.addColorStop(0, `rgba(${rgb},${a * 0.64})`);
      p.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = p;
      ctx.fillRect(gx - h * 0.12, h * (floorY - 0.12), h * 0.24, h * 0.24);
    }
  }).setBlendMode(Phaser.BlendModes.ADD);
  if (!opts.reducedMotion) scene.tweens.add({ targets: glow, alpha: 0.7, duration: ms, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
}

// ------------------------------------------------------------------ panggung Benteng (Bab IV)

const FORT_WALL: WallCfg = {
  brick: pal('#140f19', '#1a1421', '#211a2a', '#29212f', '#30273a', '#3a2f44'),
  mortar: hex('#0e0a12'),
  trim: pal('#1d1724', '#2a2232', '#3b3145', '#4b3f55'),
  bw: 24, bh: 10,
};
const FORT_FLOOR: FloorCfg = { stone: pal('#2e2824', '#3a332f', '#463d37', '#554a42', '#62564c', '#6f6358'), seam: hex('#231d1a'), tile: 34 };

export function paintFortressStage(scene: Phaser.Scene, view: StageView, add: StageAdd, opts: StageOpts = {}): void {
  const seed = 4409;
  const wallBottom = 0.49;
  layer(scene, add, view, -9, (ctx, w, h) => paintWall(ctx, w, h, seed, wallBottom, FORT_WALL));
  layer(scene, add, view, -8, (ctx, w, h) => paintFloor(ctx, w, h, seed, wallBottom, FORT_FLOOR, '14,10,18'));
  glowPools(scene, add, view, [0.17, 0.46, 0.8], '240,150,70', 0.22, opts);
  fireflies(scene, add, view, seed, opts, 0xe8c79a, 10);
  vignette(scene, add, view, '10,6,14', 0.55);
  // Props (DRAFT, atlas fortress_props): tiang, panji, anglo.
  const P: Prop[] = [
    ...[0.04, 0.3, 0.62, 0.96].map(fx => ['column', fx, 0.5, false] as const),
    ...[0.17, 0.46, 0.8].map(fx => ['banner_a', fx, 0.3, false] as const),
  ];
  putProps(scene, add, view, 'fortress_props', P, -6, true);
  putProps(scene, add, view, 'fortress_props', [0.17, 0.46, 0.8].map(fx => ['brazier_a', fx, 0.49, false] as const), -3, true);
}

// ------------------------------------------------------------------ panggung Kuil Jejak (Bab III)

const TEMPLE_WALL: WallCfg = {
  brick: pal('#121719', '#171e20', '#1d2527', '#232d2e', '#2a3536', '#323e3e'),
  mortar: hex('#0b0f10'),
  trim: pal('#161d1e', '#202a2a', '#2e3a39', '#3c4a47'),
  bw: 40, bh: 16,
};
const TEMPLE_FLOOR: FloorCfg = { stone: pal('#222827', '#2b3230', '#353c39', '#404743', '#4b524c', '#575d56'), seam: hex('#191d1c'), tile: 46 };
const TEMPLE_GLYPH = pal('#0d1314', '#2e5a4c', '#4f8f76', '#86c8a4');

export function paintTempleStage(scene: Phaser.Scene, view: StageView, add: StageAdd, opts: StageOpts = {}): void {
  const seed = 6337;
  const wallBottom = 0.50;
  // 1. Dinding batu besar + ceruk gelap berlengkung + pita glif terukir
  layer(scene, add, view, -9, (ctx, w, h) => {
    paintWall(ctx, w, h, seed, wallBottom, TEMPLE_WALL);
    // ceruk berlengkung (kedalaman) di antara tiang
    for (const fx of [0.17, 0.46, 0.80]) {
      const cx = w * fx, aw = w * 0.07, top = h * 0.17, bottom = h * (wallBottom - 0.045);
      const g = ctx.createLinearGradient(0, top, 0, bottom);
      g.addColorStop(0, 'rgba(4,7,8,0.92)');
      g.addColorStop(1, 'rgba(8,12,13,0.70)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(cx - aw, bottom);
      ctx.lineTo(cx - aw, top + aw);
      ctx.arc(cx, top + aw, aw, Math.PI, 0);
      ctx.lineTo(cx + aw, bottom);
      ctx.closePath();
      ctx.fill();
    }
    // pita glif: alur gelap + goresan jade samar (pola deterministik)
    const gy = Math.round(h * 0.10), gh = 9;
    pixels(ctx, w, h, gy, gy + gh, (x, y) => {
      const ly = y - gy;
      if (ly === 0 || ly === gh - 1) return TEMPLE_WALL.trim[3]!;
      if (ly === 1 || ly === gh - 2) return TEMPLE_GLYPH[0]!;
      const cell = Math.floor(x / 7), lx = x % 7;
      const on = lx > 0 && lx < 6 && ly > 2 && ly < gh - 3 && hash2(cell * 7 + lx, ly, seed + 21) < 0.42;
      if (on) return TEMPLE_GLYPH[hash2(cell, 1, seed + 22) < 0.25 ? 2 : 1]!;
      return TEMPLE_GLYPH[0]!;
    });
  });
  // 2. Lantai ubin batu besar
  layer(scene, add, view, -8, (ctx, w, h) => paintFloor(ctx, w, h, seed, wallBottom, TEMPLE_FLOOR, '6,9,10'));
  // 3. Lingkar waktu terukir di lantai (garis jade + 12 tanda jam), berdenyut pelan (ADD)
  const ring = layer(scene, add, view, -7.6, (ctx, w, h) => {
    const cx = w * 0.54, cy = h * 0.655, rx = w * 0.30, ry = h * 0.075;
    ctx.strokeStyle = 'rgba(96,180,146,0.30)';
    ctx.lineWidth = 1;
    for (const k of [1, 0.82]) { ctx.beginPath(); ctx.ellipse(cx, cy, rx * k, ry * k, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = 'rgba(134,200,164,0.42)';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.fillRect(Math.round(cx + Math.cos(a) * rx * 0.91) - 1, Math.round(cy + Math.sin(a) * ry * 0.91), 2, 1);
    }
  }).setBlendMode(Phaser.BlendModes.ADD);
  if (!opts.reducedMotion) scene.tweens.add({ targets: ring, alpha: 0.45, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  // 4. Cahaya ungu waktu dari dalam ceruk + jade di pita glif
  glowPools(scene, add, view, [0.17, 0.46, 0.80], '170,120,230', 0.17, opts, 0.33, 0.54, 1800);
  // 5. Props kuil (atlas temple_props): tiang, patung penjaga di ceruk, tanaman rambat, puing
  putProps(scene, add, view, 'temple_props', [
    ['column_ringed', 0.035, 0.505, false], ['column_cracked', 0.31, 0.505, false], ['column', 0.615, 0.505, false], ['column_ringed', 0.97, 0.505, true],
    ['statue_guard', 0.17, 0.485, false], ['statue_guard', 0.80, 0.485, true],
  ], -6, true);
  putProps(scene, add, view, 'temple_props', [
    ['vine_a', 0.035, 0.40, false], ['vine_b', 0.615, 0.39, true], ['vine_a', 0.97, 0.42, true],
    ['brazier_cold', 0.46, 0.505, false],
  ], -5.8, true);
  putProps(scene, add, view, 'temple_props', [
    ['rubble_a', 0.05, 0.75, false], ['rubble_b', 0.42, 0.54, false], ['fern', 0.58, 0.535, true], ['rubble_b', 0.975, 0.77, true], ['chips_a', 0.52, 0.80, false],
  ], -3, true);
  fireflies(scene, add, view, seed, opts, 0xc8a8f0, 14);
  vignette(scene, add, view, '6,6,12', 0.58);
}

// ------------------------------------------------------------------ panggung Puncak Benteng (Varlgrim)

const SUMMIT_SKY = pal('#08060f', '#0c0916', '#110d1f', '#171128', '#1e1430', '#291836', '#381c3a', '#4a213b', '#5e273c');

/**
 * Ruang Heart di puncak Benteng: atapnya runtuh sehingga "langit di atas ruangan" (naskah Bab IV) terlihat. Dinding bata
 * yang sama dengan Benteng tetapi bertepi patah, langit malam bergradasi ke merah redup, bintang, lambang Heart dipertahankan.
 * Siluet meteor (VFX) jatuh dari langit terbuka ini.
 */
export function paintSummitStage(scene: Phaser.Scene, view: StageView, add: StageAdd, opts: StageOpts = {}): void {
  const seed = 7717;
  const wallBottom = 0.49;
  // 1. Langit malam + bintang + siluet pegunungan jauh
  layer(scene, add, view, -9.5, (ctx, w, h) => {
    const by = Math.round(h * wallBottom);
    pixels(ctx, w, h, 0, by, (x, y) => {
      const mtn = by - h * (0.13 + 0.06 * fbm(x / 70, 0.5, seed + 1)) - 2 * valueNoise(x / 5, 1, seed + 2);
      if (y >= mtn) return pick(pal('#140e1c', '#181123', '#1d1429'), 0.5 + fbm(x / 9, y / 9, seed + 3) * 2, x, y);
      const t = clamp01(y / by);
      if (hash2(x, y, seed + 4) < 0.0035 * (1 - t)) return hex(hash2(x, y, seed + 5) < 0.3 ? '#f0e6d8' : '#a89cc0');
      return pick(SUMMIT_SKY, Math.pow(t, 1.6) * (SUMMIT_SKY.length - 1) + 0.5, x, y);
    });
  });
  // 2. Dinding bata bertepi patah (atap runtuh) + rangka kubah tersisa di sudut atas
  layer(scene, add, view, -9, (ctx, w, h) => {
    const edge = (x: number): number => {
      const side = Math.abs(x / w - 0.5) * 2; // 0 tengah .. 1 tepi
      return h * (0.30 - 0.30 * side ** 1.6) + h * 0.05 * (fbm(x / 13, 2, seed + 6) - 0.5) + 3 * valueNoise(x / 2.5, 3, seed + 7);
    };
    paintWall(ctx, w, h, seed, wallBottom, FORT_WALL, edge);
    // rusuk kubah patah: dua lengkung gelap dari tepi kiri/kanan
    ctx.strokeStyle = 'rgba(20,15,27,1)';
    ctx.lineWidth = 5;
    for (const [x0, dir] of [[0, 1], [w, -1]] as const) {
      ctx.beginPath();
      ctx.moveTo(x0, h * 0.30);
      ctx.quadraticCurveTo(x0 + dir * w * 0.10, -h * 0.02, x0 + dir * w * 0.24, h * 0.02);
      ctx.stroke();
    }
  });
  // 3. Cahaya merah redup dari cakrawala (ADD) — langit yang "ditahan"
  const sky = layer(scene, add, view, -8.8, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, h * 0.10, 0, h * 0.40);
    g.addColorStop(0, 'rgba(160,60,80,0)');
    g.addColorStop(1, 'rgba(160,60,80,0.18)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h * wallBottom);
  }).setBlendMode(Phaser.BlendModes.ADD);
  if (!opts.reducedMotion) scene.tweens.add({ targets: sky, alpha: 0.6, duration: 3200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  // 4. Lantai ubin Benteng
  layer(scene, add, view, -8, (ctx, w, h) => paintFloor(ctx, w, h, seed, wallBottom, FORT_FLOOR, '14,10,18'));
  // 5. Props: tiang patah di tepi, menara Heart menyala mengapit lambang Heart (dipertahankan dari latar lama), jendela busur
  putProps(scene, add, view, 'fortress_props', [
    ['column_broken', 0.04, 0.5, false], ['column_broken', 0.96, 0.5, false],
    ['heart_pylon_on', 0.40, 0.495, false], ['heart_pylon_on', 0.60, 0.495, false],
    ['heart_emblem_sealed', 0.5, 0.42, false],
  ], -6, true);
  putProps(scene, add, view, 'fortress_props', [
    ['rubble_a', 0.06, 0.74, false], ['crack_b_dead', 0.53, 0.57, false], ['rubble_c', 0.43, 0.54, false],
  ], -3, true);
  glowPools(scene, add, view, [0.40, 0.60], '220,120,160', 0.16, opts, 0.36, 0.53, 1400);
  fireflies(scene, add, view, seed, opts, 0xe8a0a0, 12);
  vignette(scene, add, view, '10,4,12', 0.6);
}

// ------------------------------------------------------------------ pintu masuk tunggal

/** Lukis panggung battle sesuai id area (R2c). */
export function paintStage(id: StageId, scene: Phaser.Scene, view: StageView, add: StageAdd, opts: StageOpts = {}): void {
  switch (id) {
    case 'forest_early': paintForestLike(FOREST_EARLY, scene, view, add, opts); return;
    case 'forest_edge': paintForestLike(FOREST_EDGE, scene, view, add, opts); return;
    case 'forest_old': paintForestLike(FOREST_OLD, scene, view, add, opts); return;
    case 'temple': paintTempleStage(scene, view, add, opts); return;
    case 'fortress': paintFortressStage(scene, view, add, opts); return;
    case 'fortress_summit': paintSummitStage(scene, view, add, opts); return;
  }
}
