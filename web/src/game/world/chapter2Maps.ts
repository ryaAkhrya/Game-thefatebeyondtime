import type Phaser from 'phaser';
import type { ForestMap } from '../data/maps/forest1.map.mjs';
import { CollisionMap, type Rect } from './Collision';
import type { LoadedMap } from './forest1';
import { FOREST2_SPAWN, LIORA_SPAWN } from '../story/chapter2Flags';
import { FOREST2_EXTRA_SOLIDS } from '../data/maps/forest2.map.mjs';
import { LIORA_ITEMS, decorSolids } from '../data/maps/town.layout.mjs';
import { LIO_MAP, LIO_PEN, LIO_SHRINE, LIO_WALK, fieldSolids, newHouseSolids, pondSolids, riverSolids } from '../data/maps/liora.r5d.mjs';
import { drawTown, type TownArt } from './townArt';
import { INTERIORS, doorInteractableId, doorRect } from './interiors';
import { ACTIVITY_RESIDENTS } from './residentActivities';

/** DRAFT layout: a lived-in village and an observed, branching woodland. 32 px map grid. */
const VILLAGE_SOLIDS: Rect[] = [
  { x: 152, y: 160, w: 160, h: 120 }, { x: 648, y: 160, w: 160, h: 120 },
  { x: 160, y: 400, w: 144, h: 112 }, { x: 664, y: 408, w: 144, h: 104 },
  { x: 504, y: 304, w: 96, h: 32 }, // Zira's frame-repair bench
  { x: 344, y: 408, w: 48, h: 32 }, // drying rack, off the main path
  ...decorSolids(LIORA_ITEMS), // dekorasi baru Liora (sumur, pagar, kebun, jemuran...) dengan jejak sesuai dasar visualnya
  // R5d (F9): perluasan — rumah baru, ladang, sungai (kecuali jembatan), kolam
  ...newHouseSolids(), ...fieldSolids(), ...riverSolids(), ...pondSolids(),
];
/** R5d (F9): pintu keluar selatan pindah ke tepi selatan baru (jalan desa diteruskan). */
export const LIORA_SOUTH_EXIT = { x: 432, y: LIO_WALK.y + LIO_WALK.h - 10, w: 96, h: 10 } as const;
const FOREST_SOLIDS: Rect[] = [
  { x: 344, y: 512, w: 24, h: 16 }, // old marker: can be read from the southern trail
  { x: 888, y: 368, w: 32, h: 16 }, // second marker / deliberate branch landmark
  { x: 544, y: 568, w: 64, h: 16 }, // worked log, evidence of nearby villagers
];

function base(id: 'liora' | 'forest_2', width: number, height: number, spawn: ForestMap['spawn']): ForestMap {
  return { id, width, height, tile: 32, spawn, clearing: { cx: 0, cy: 0, rx: 0, ry: 0 },
    road: { y0: 0, y1: 0, startX: 0 }, zone: { start: 0, period: 0, copies: 0, wrapX: Infinity },
    trail: { localX: 0, gladeCY: 0, gladeRX: 0, gladeRY: 0, topY: 0, mouthY: 0 },
    props: [], npcs: [], walkable: [], solidRects: [], interactables: [], triggers: [] };
}
export function buildLiora(): ForestMap {
  const m = base('liora', LIO_MAP.w, LIO_MAP.h, { ...LIORA_SPAWN });
  m.walkable = [{ shape: 'rect', ...LIO_WALK }]; // R5d (F9): 30×22 → 60×45 tile; desa inti lama tidak bergeser
  m.solidRects = VILLAGE_SOLIDS.map((s, i) => ({ ...s, id: `liora_solid_${i}` }));
  m.interactables = [
    { id: 'zira', kind: 'npc', verb: 'Bicara', x: 460, y: 312, w: 44, h: 40 },
    { id: 'carving_a', kind: 'object', verb: 'Periksa ukiran', x: 506, y: 336, w: 42, h: 24 },
    { id: 'carving_b', kind: 'object', verb: 'Periksa ukiran', x: 552, y: 336, w: 42, h: 24 },
    { id: 'village_guard', kind: 'npc', verb: 'Bicara', x: 408, y: 568, w: 40, h: 36 },
    { id: 'drying_worker', kind: 'npc', verb: 'Bicara', x: 328, y: 452, w: 40, h: 36 },
    { id: 'liora_to_forest', kind: 'sign', verb: 'Ke Hutan 2', x: 460, y: 112, w: 40, h: 24 },
    { id: 'liora_to_city', kind: 'sign', verb: 'Ke Aveloria', x: 516, y: LIORA_SOUTH_EXIT.y - 34, w: 36, h: 24 },
    // R5d (F9): kuil kecil & kandang di perluasan timur
    { id: 'lio_shrine', kind: 'object', verb: 'Periksa kuil', x: LIO_SHRINE.x - 30, y: LIO_SHRINE.y - 4, w: 60, h: 20 },
    { id: 'lio_pen', kind: 'object', verb: 'Lihat kandang', x: LIO_PEN.x0 + 96, y: LIO_PEN.y1 - 8, w: 32, h: 20 },
    { id: 'lio_scarecrow', kind: 'object', verb: 'Periksa', x: 252, y: 928, w: 40, h: 16 },
    // R3 sisa (F7): warga beraktivitas
    ...ACTIVITY_RESIDENTS.liora.map(n => ({ id: n.id, kind: 'npc' as const, verb: 'Bicara', x: n.x - 12, y: n.y - 14, w: 24, h: 28 })),
    // R3c (K9): semua rumah Liora bisa dimasuki
    ...INTERIORS.filter(d => d.area === 'liora').map(d => ({ id: doorInteractableId(d.id), kind: 'object' as const, verb: 'Masuk', ...doorRect(d) })),
  ];
  // R3b (F2): keluar desa dengan berjalan melewati tepi jalan (selatan → Jalan Barat, utara → Hutan Lama)
  m.triggers = [{ id: 'liora_south_exit', ...LIORA_SOUTH_EXIT }, { id: 'liora_north_exit', x: 432, y: 96, w: 96, h: 10 }];
  return m;
}
export function loadLiora(): LoadedMap {
  const map = buildLiora();
  return { map, footRects: VILLAGE_SOLIDS, interactables: map.interactables.map(i => ({ ...i })),
    collision: new CollisionMap(map.width, map.height, map.walkable, VILLAGE_SOLIDS) };
}
/**
 * R3 sisa (D6, R2_BATTLE_DESIGN §10.1): foreshadowing Veyrath sebelum boss — makam penjaga di tikungan Torvan dan dua potongan
 * catatan sumpah (jalur penebang, jalur jaga lama sebelum pemicu Veyrath). Prop memakai atlas Hutan Lama + pedang grafik kode.
 * Teks DRAFT_IMPL (naskah final R4); tidak menyinggung Varlgrim.
 */
export const OATH_PROPS = {
  grave: { x: 648, y: 396 },
  note1: { x: 476, y: 500 },
  note2: { x: 900, y: 240 },
} as const;
/** Jejak kakinya ada di FOREST2_EXTRA_SOLIDS (data/maps/forest2.map.mjs, sumber geometri bersama). */
export function buildForest2(): ForestMap {
  const m = base('forest_2', 1280, 768, { ...FOREST2_SPAWN });
  m.walkable = [
    { shape: 'rect', x: 96, y: 480, w: 768, h: 160 }, // woodcutters' east-west trail
    { shape: 'rect', x: 608, y: 336, w: 256, h: 304 }, // Torvan's bend
    { shape: 'rect', x: 768, y: 208, w: 416, h: 240 }, // quiet old guard route
  ];
  m.solidRects = [
    ...FOREST_SOLIDS.map((s, i) => ({ ...s, id: `forest2_solid_${i}` })),
    { id: 'veyrath_passage', x: 992, y: 208, w: 16, h: 240, dynamic: true },
  ];
  m.interactables = [
    { id: 'forest2_marker', kind: 'object', verb: 'Periksa batu', x: 336, y: 504, w: 40, h: 32 },
    { id: 'torvan', kind: 'npc', verb: 'Bicara', x: 660, y: 480, w: 48, h: 40 },
    { id: 'forest2_second_marker', kind: 'object', verb: 'Periksa penanda', x: 880, y: 352, w: 48, h: 32 },
    { id: 'forest2_rest', kind: 'object', verb: 'Beristirahat', x: 800, y: 344, w: 40, h: 32 },
    { id: 'forest2_patrol', kind: 'object', verb: 'Periksa jejak', x: 824, y: 400, w: 40, h: 32 },
    { id: 'veyrath', kind: 'npc', verb: 'Dekati', x: 1008, y: 256, w: 48, h: 56 },
    { id: 'fragment_a', kind: 'object', verb: 'Baca catatan', x: 1072, y: 272, w: 48, h: 32 },
    { id: 'fragment_b', kind: 'object', verb: 'Periksa fragmen', x: 1128, y: 320, w: 40, h: 32 },
    { id: 'forest2_return', kind: 'sign', verb: 'Ke Liora', x: 112, y: 544, w: 40, h: 32 },
    { id: 'forest2_to_city', kind: 'sign', verb: 'Kembali melapor', x: 1080, y: 384, w: 64, h: 32 },
    // R3 sisa (D6): foreshadowing Veyrath
    { id: 'oath_grave', kind: 'object', verb: 'Periksa makam', x: OATH_PROPS.grave.x - 24, y: OATH_PROPS.grave.y - 20, w: 48, h: 36 },
    { id: 'oath_note_1', kind: 'object', verb: 'Baca catatan', x: OATH_PROPS.note1.x - 18, y: OATH_PROPS.note1.y - 16, w: 36, h: 32 },
    { id: 'oath_note_2', kind: 'object', verb: 'Baca catatan', x: OATH_PROPS.note2.x - 18, y: OATH_PROPS.note2.y - 16, w: 36, h: 32 },
  ];
  m.triggers = [
    { id: 'forest2_west_exit', x: 96, y: 480, w: 20, h: 160 }, // R3b: kembali ke Liora dengan berjalan ke barat (R3 sisa: lebar 10→20, kaki baru bisa berdiri di x≥104)
    { id: 'forest2_shadow', x: 264, y: 488, w: 56, h: 144 },
    { id: 'forest2_tutorial', x: 768, y: 456, w: 96, h: 184 },
    { id: 'forest2_veyrath', x: 944, y: 208, w: 48, h: 240 },
  ];
  return m;
}
export function loadForest2(): LoadedMap {
  const map = buildForest2();
  const solids: Rect[] = [...FOREST_SOLIDS, ...FOREST2_EXTRA_SOLIDS]; // + kaki prop dekoratif Hutan 2 + makam/catatan sumpah R3 (forest2.map.mjs)
  return { map, footRects: solids, interactables: map.interactables.map(i => ({ ...i })),
    collision: new CollisionMap(map.width, map.height, map.walkable, solids) };
}

/** Small code-native environment DRAFT. Geometry and landmarks are shared with the collision data above. */
export function drawChapter2Ground(scene: Phaser.Scene, area: 'liora' | 'forest_2'): TownArt | undefined {
  if (area === 'liora') return drawTown(scene, 'liora'); // art Liora: tanah hasil baking + sprite atlas (gen-town-art.mjs)
  const g = scene.add.graphics().setDepth(-1000);
  const rect = (x: number, y: number, w: number, h: number, c: number): void => { g.fillStyle(c); g.fillRect(x, y, w, h); };
  {
    rect(0, 0, 1280, 768, 0x263f36);
    rect(96, 480, 768, 160, 0x59684d); rect(608, 336, 256, 304, 0x59684d); rect(768, 208, 416, 240, 0x59684d);
    rect(112, 536, 744, 48, 0x756e55); rect(704, 352, 64, 232, 0x756e55); rect(768, 280, 400, 48, 0x756e55);
    for (let x = 160; x < 1180; x += 72) {
      const y = x < 640 ? (x % 144 ? 480 : 616) : x < 832 ? 384 : (x % 144 ? 208 : 424);
      rect(x, y - 24, 32, 32, 0x425c45); rect(x + 4, y - 34, 24, 22, 0x56704e); rect(x + 12, y + 8, 8, 12, 0x514b38);
    }
    rect(344, 512, 24, 16, 0x8e8973); rect(348, 508, 16, 4, 0xb0aa8a);
    rect(544, 568, 64, 16, 0x76583e); rect(888, 368, 32, 16, 0x8e8973);
    rect(800, 344, 40, 32, 0x5d533f); rect(808, 340, 24, 6, 0xa79b77);
    rect(824, 412, 32, 4, 0x887e61); rect(832, 420, 26, 3, 0x887e61);
    rect(1072, 272, 48, 32, 0x5d5546); rect(1128, 320, 40, 32, 0x696358);
  }
  const label = (x: number, y: number, value: string): void => { scene.add.text(x, y, value, { fontFamily: "'Source Sans 3', sans-serif", fontStyle: '600', fontSize: '9px', color: '#e1d9bd', backgroundColor: '#3b4240', padding: { x: 4, y: 2 }, resolution: Math.max(2, scene.cameras.main.zoom) }).setDepth(-500); };
  label(128, 488, 'LIORA'); label(792, 304, 'BERISTIRAHAT'); label(1064, 424, 'JALAN LAMA');
  return undefined;
}
