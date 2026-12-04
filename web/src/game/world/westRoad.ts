import type Phaser from 'phaser';
import type { ForestMap, MapProp } from '../data/maps/forest1.map.mjs';
import { CollisionMap } from './Collision';
import { footRectOf, type LoadedMap } from './forest1';

/**
 * R3b (F3): peta baru **Jalan Barat** (60×30 tile) antara Aveloria (timur) dan Liora (barat). Padang terbuka dengan jalan
 * tanah berkelok, rumput tinggi (zona encounter, lihat wildEncounters.ts), cabang selatan buntu berisi peti, dan cabang
 * utara ke **Tebing Angin** (lokasi naga, R3e). Tanah dilukis prosedural (palet + dither seperti panggung battle R2c),
 * prop memakai atlas hutan yang sudah ada. Geometri terpisah dari art (seperti peta lain).
 */
export const WEST_W = 1920;
export const WEST_H = 960;
export const WEST_FROM_AVELORIA = { x: 1868, y: 560, facing: 'left' } as const;
export const WEST_FROM_LIORA = { x: 52, y: 472, facing: 'right' } as const;
/** Titik tiba di kota/desa saat datang dari Jalan Barat. */
export const AVELORIA_FROM_WEST = { x: 640, y: 1320, facing: 'up' } as const;
/** R5d (F9): Liora diperluas ke selatan → tiba di ujung selatan jalan desa yang baru. */
export const LIORA_FROM_WEST = { x: 480, y: 1312, facing: 'up' } as const;
export const WEST_CHEST = { x: 600, y: 884 } as const;
export const CLIFF_SPOT = { x: 1008, y: 132 } as const;
/** R3 sisa (F3): pos istirahat — api unggun di pelataran tanah kecil utara jalan, di antara zona rumput barat & selatan. */
export const WEST_REST = { x: 600, y: 446 } as const;
export const WEST_REST_PACK = { x: 636, y: 432 } as const;
/** R3e: tempat Sayap Senja duduk di dataran tebing (pivot kaki). */
export const DRAGON_REST = { x: 1040, y: 150 } as const;

/** Polyline jalan (visual) + lebar. Cabang utara ke tebing, cabang selatan ke peti. */
export const WEST_ROAD_PATHS: readonly { pts: readonly (readonly [number, number])[]; width: number }[] = [
  { pts: [[1920, 560], [1560, 560], [1340, 482], [1010, 470], [700, 540], [380, 520], [0, 472]], width: 64 },
  { pts: [[1010, 470], [1010, 330], [1008, 200]], width: 44 },
  { pts: [[700, 540], [620, 640], [600, 860]], width: 40 },
  { pts: [[600, 512], [600, 456]], width: 92 }, // R3 sisa (F3): pelataran pos istirahat
];

const TREE_TOP: MapProp['type'][] = ['tree_a', 'tree_pine', 'tree_b', 'tree_fir', 'tree_c', 'tree_twin', 'tree_birch'];
function props(): MapProp[] {
  const out: MapProp[] = [];
  let n = 0;
  const add = (type: string, x: number, y: number): void => { out.push({ id: `wr_${n++}`, type, x, y } as MapProp); };
  // hutan batas utara & selatan: beberapa baris kanopi berselang-seling (celah untuk cabang tebing & cabang peti)
  const rowsTop = [322, 250, 178, 106, 34], rowsBottom = [800, 872, 944];
  rowsTop.forEach((ry, r) => {
    for (let x = 30 + (r % 2) * 58, i = 0; x < WEST_W + 40; x += 112, i++) {
      const gapHalf = 120 + r * 70; // celah melebar ke atas: dataran tebing terbuka
      if (Math.abs(x - 1008) < gapHalf && ry < 330) continue;
      add(TREE_TOP[(i + r * 2) % TREE_TOP.length]!, x + ((i * 7 + r * 13) % 17) - 8, ry + ((i + r) % 3) * 5);
    }
  });
  rowsBottom.forEach((ry, r) => {
    for (let x = 50 + (r % 2) * 56, i = 0; x < WEST_W + 40; x += 112, i++) {
      if (Math.abs(x - 600) < 110 + r * 40) continue;
      add(TREE_TOP[(i + 3 + r) % TREE_TOP.length]!, x + ((i * 5 + r * 11) % 15) - 7, ry + (i % 2) * 6);
    }
  });
  // pohon di sekitar tebing & cabang selatan
  for (const [t, x, y] of [['tree_fir', 846, 246], ['tree_pine', 1172, 240], ['tree_b', 470, 912], ['tree_fir', 740, 916]] as const) add(t, x, y);
  // batu di bibir Tebing Angin
  for (const [t, x, y] of [['rock_l', 900, 150], ['rock_slab', 1118, 136], ['rock_s', 948, 104], ['rock_c', 1080, 196], ['rock_s', 1134, 182]] as const) add(t, x, y);
  // R3 sisa (F3): pos istirahat — bangku kayu tumbang & tunggul di sisi api unggun (api digambar di WorldScene)
  add('log', WEST_REST.x - 92, WEST_REST.y + 6); add('stump', WEST_REST.x + 44, WEST_REST.y + 4); // kayu digeser kiri agar ujungnya tidak menutupi api
  // detail padang: batu, semak, bunga, kayu tumbang (di luar jalan)
  for (const [t, x, y] of [
    ['rock_l', 1500, 430], ['bush', 1220, 640], ['bush_berry', 860, 420], ['rock_s', 420, 640], ['log', 1700, 700], ['stump', 300, 400],
    ['flowers_y', 1640, 440], ['flowers', 980, 610], ['flowers_v', 240, 700], ['bush_hedge', 1810, 420], ['rock_c', 1300, 700], ['mushrooms', 520, 380],
    ['sign', 1760, 520], ['fern', 120, 380], ['tuft_a', 1460, 640], ['tuft_b', 760, 420],
  ] as const) add(t, x, y);
  return out;
}

export function buildWestRoad(): ForestMap {
  return {
    id: 'west_road', width: WEST_W, height: WEST_H, tile: 32, spawn: { ...WEST_FROM_AVELORIA },
    clearing: { cx: 0, cy: 0, rx: 0, ry: 0 }, road: { y0: 0, y1: 0, startX: 0 },
    zone: { start: 0, period: 0, copies: 0, wrapX: Infinity },
    trail: { localX: 0, gladeCY: 0, gladeRX: 0, gladeRY: 0, topY: 0, mouthY: 0 },
    props: props(), npcs: [],
    walkable: [
      { shape: 'rect', x: 0, y: 340, w: WEST_W, h: 420 },
      { shape: 'rect', x: 966, y: 170, w: 90, h: 190 },
      { shape: 'ellipse', cx: 1008, cy: 160, rx: 150, ry: 70 },
      { shape: 'rect', x: 566, y: 740, w: 76, h: 120 },
      { shape: 'ellipse', cx: 600, cy: 866, rx: 96, ry: 50 },
    ],
    solidRects: [],
    interactables: [
      { id: 'west_sign', kind: 'sign', verb: 'Baca', x: 1736, y: 520, w: 48, h: 28 },
      { id: 'west_chest', kind: 'chest', verb: 'Buka peti', x: WEST_CHEST.x - 22, y: WEST_CHEST.y - 30, w: 44, h: 40 },
      { id: 'cliff_view', kind: 'object', verb: 'Periksa', x: CLIFF_SPOT.x - 40, y: CLIFF_SPOT.y - 40, w: 80, h: 50 },
      { id: 'west_rest', kind: 'object', verb: 'Beristirahat', x: WEST_REST.x - 22, y: WEST_REST.y - 26, w: 44, h: 40 },
      { id: 'west_rest_pack', kind: 'object', verb: 'Periksa bungkusan', x: WEST_REST_PACK.x - 14, y: WEST_REST_PACK.y - 18, w: 28, h: 26 },
      // R5c (F6): gerobak kain dicegat bandit (aktif hanya selama event; diatur WorldScene)
      { id: 'bandit_cart', kind: 'npc', verb: 'Bicara', x: 1376, y: 420, w: 140, h: 60 },
    ],
    triggers: [
      { id: 'west_to_aveloria', x: WEST_W - 22, y: 340, w: 22, h: 420 },
      { id: 'west_to_liora', x: 0, y: 340, w: 22, h: 420 },
      { id: 'cliff_enter', x: 966, y: 236, w: 90, h: 10 }, // R3e: naik ke Tebing Angin
      { id: 'west_campfire', x: WEST_REST.x + 40, y: 340, w: 12, h: 420 }, // R4 (G7): pita melintang jalan di pos istirahat
      { id: 'bandit_near', x: 1300, y: 380, w: 320, h: 150 }, // R5c (F6): teriakan minta tolong saat mendekat (sekali); di luar zona rumput
    ],
  } as ForestMap;
}

export function loadWestRoad(): LoadedMap {
  const map = buildWestRoad();
  const footRects = map.props.flatMap(p => { const r = footRectOf(p.type, p.x, p.y); return r ? [r] : []; });
  footRects.push({ x: WEST_CHEST.x - 18, y: WEST_CHEST.y - 12, w: 36, h: 14 });
  footRects.push({ x: WEST_REST.x - 12, y: WEST_REST.y - 8, w: 24, h: 10 }); // lingkar batu api unggun
  return { map, footRects, interactables: map.interactables.map(i => ({ ...i })), collision: new CollisionMap(map.width, map.height, map.walkable, footRects) };
}

// ------------------------------------------------------------------ art tanah (prosedural, dibuat sekali per sesi)

type RGB = readonly [number, number, number];
const hex = (c: string): RGB => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const GRASS = ['#1f3a22', '#264528', '#2e522e', '#376036', '#426d3d', '#4f7b44', '#5e8a4c'].map(hex);
const DIRT = ['#4a3628', '#5a4230', '#6b5038', '#7a5d40', '#8a6b4a', '#957650'].map(hex);
const FOREST = ['#0d1a11', '#122216', '#17291b'].map(hex);
const ROCK = ['#4b4f4f', '#5d6262', '#717676', '#868a88'].map(hex);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
function h2(x: number, y: number, s: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x: number, y: number, s: number): number {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = h2(ix, iy, s), b = h2(ix + 1, iy, s), c = h2(ix, iy + 1, s), d = h2(ix + 1, iy + 1, s);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
const fbm = (x: number, y: number, s: number): number => (vnoise(x, y, s) * 0.6 + vnoise(x * 2, y * 2, s + 9) * 0.3 + vnoise(x * 4, y * 4, s + 19) * 0.1);
const pick = (p: readonly RGB[], v: number, x: number, y: number): RGB => p[Math.max(0, Math.min(p.length - 1, Math.floor(v + BAYER[(y & 3) * 4 + (x & 3)]! - 0.5)))]!;

function distToPaths(x: number, y: number): number {
  let best = Infinity;
  for (const path of WEST_ROAD_PATHS) for (let i = 0; i + 1 < path.pts.length; i++) {
    const [ax, ay] = path.pts[i]!, [bx, by] = path.pts[i + 1]!;
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(x - (ax + dx * t), y - (ay + dy * t)) - path.width / 2);
  }
  return best;
}

/** Grid kasar (langkah `step` px) + interpolasi bilinear: noise & jarak jalan dihitung ±1/16 kali per piksel. */
function grid(fn: (x: number, y: number) => number, step: number): (x: number, y: number) => number {
  const cols = Math.ceil(WEST_W / step) + 2, rows = Math.ceil(WEST_H / step) + 2;
  const g = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) g[j * cols + i] = fn(i * step, j * step);
  return (x, y) => {
    const fx = x / step, fy = y / step, i = Math.floor(fx), j = Math.floor(fy), tx = fx - i, ty = fy - j, k = j * cols + i;
    const a = g[k]!, b = g[k + 1]!, c = g[k + cols]!, d = g[k + cols + 1]!;
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };
}

export const WEST_GROUND_KEY = 'r3-west-road-ground';
export function drawWestRoadGround(scene: Phaser.Scene, loaded: LoadedMap): void {
  if (!scene.textures.exists(WEST_GROUND_KEY)) {
    const tex = scene.textures.createCanvas(WEST_GROUND_KEY, WEST_W, WEST_H)!;
    const ctx = tex.getContext();
    const img = ctx.createImageData(WEST_W, WEST_H), d = img.data;
    const shapes = loaded.map.walkable;
    const inShapes = (x: number, y: number): boolean => shapes.some(s => s.shape === 'rect' ? x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h : ((x - s.cx) / s.rx) ** 2 + ((y - s.cy) / s.ry) ** 2 <= 1);
    const road = grid((x, y) => distToPaths(x, y) + (fbm(x / 9, y / 9, 5) - 0.5) * 10, 4);
    const nForest = grid((x, y) => fbm(x / 18, y / 18, 3), 4);
    const nDirt = grid((x, y) => fbm(x / 14, y / 10, 7), 4);
    const nRock = grid((x, y) => fbm(x / 10, y / 10, 11), 4);
    const nGrass = grid((x, y) => fbm(x / 26, y / 20, 13), 4);
    const nEdge = grid((x) => fbm(x / 40, 1, 23), 8);
    for (let y = 0; y < WEST_H; y++) for (let x = 0; x < WEST_W; x++) {
      let c: RGB;
      // batas padang sedikit bergelombang agar tidak lurus kaku
      const inside = inShapes(x, y + (nEdge(x, 0) - 0.5) * 18);
      const plateau = ((x - 1008) / 150) ** 2 + ((y - 160) / 70) ** 2 < 1;
      if (!inside) {
        // muka tebing: pita batu gelap tepat di bawah bibir dataran (di luar padang)
        const cliffBand = !plateau && y > 160 && y < 250 && Math.abs(x - 1008) < 170 && ((x - 1008) / 150) ** 2 + ((y - 30 - 160) / 70) ** 2 < 1;
        c = cliffBand ? pick(ROCK, 0.2 + ((x + (y >> 2)) % 9 < 1 ? -0.5 : 0) + nRock(x, y) * 1.6, x, y) : pick(FOREST, nForest(x, y) * 3, x, y);
      }
      else {
        const r = road(x, y);
        if (r < 0) {
          let v = 1.3 + nDirt(x, y) * 3 + (r > -6 ? -1.2 : 0) + (h2(x >> 1, y >> 1, 31) - 0.5) * 0.8;
          if (h2(x, y, 37) < 0.008) v = 5; // kerikil terang
          c = pick(DIRT, v, x, y);
        }
        else if (plateau) {
          const rim = 1 - Math.hypot((x - 1008) / 150, (y - 160) / 70);
          let v = 0.9 + nRock(x, y) * 2.6 + (rim < 0.08 ? 1.2 : 0);
          if (h2(x >> 2, y >> 1, 41) < 0.02) v -= 1.6; // retakan halus
          if (h2(x, y, 43) < 0.02) c = GRASS[3]!; else c = pick(ROCK, v, x, y);
        }
        else {
          // rumput: gumpalan sedang + bintik helai per piksel (tegak 2 px) agar terbaca pixel art, bukan noise kabur
          let v = 1.4 + nGrass(x, y) * 3.2 + (h2(x >> 1, y >> 1, 29) - 0.5) * 0.9;
          if (r < 5) v -= 1.2; // bayangan tepi jalan
          const blade = h2(x, y >> 1, 17);
          if (blade < 0.022) v += 1.8; else if (blade > 0.985) v -= 1.4;
          c = pick(GRASS, v, x, y);
        }
      }
      const i = (y * WEST_W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    // tepi tebing: garis gelap di bawah dataran
    ctx.strokeStyle = 'rgba(20,24,24,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(1008, 160, 150, 70, 0, 0.1 * Math.PI, 0.9 * Math.PI, true); ctx.stroke();
    tex.refresh();
  }
  scene.add.image(0, 0, WEST_GROUND_KEY).setOrigin(0, 0).setDepth(-1000);
}
