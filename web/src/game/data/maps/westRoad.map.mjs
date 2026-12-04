// R10a: geometri Jalan Barat (dipindah dari src/game/world/westRoad.ts) agar dipakai bersama oleh game dan generator art
// scripts/gen-west-road-art.mjs (tanah dipanggang dengan GroundKit, sebahasa dengan Hutan 1). Isi tidak berubah.
export const WEST_W = 1920;
export const WEST_H = 960;
export const WEST_FROM_AVELORIA = { x: 1868, y: 560, facing: 'left' };
export const WEST_FROM_LIORA = { x: 52, y: 472, facing: 'right' };
/** Titik tiba di kota/desa saat datang dari Jalan Barat. */
export const AVELORIA_FROM_WEST = { x: 640, y: 1320, facing: 'up' };
/** R5d (F9): Liora diperluas ke selatan → tiba di ujung selatan jalan desa yang baru. */
export const LIORA_FROM_WEST = { x: 480, y: 1312, facing: 'up' };
export const WEST_CHEST = { x: 600, y: 884 };
export const CLIFF_SPOT = { x: 1008, y: 132 };
/** R3 sisa (F3): pos istirahat — api unggun di pelataran tanah kecil utara jalan, di antara zona rumput barat & selatan. */
export const WEST_REST = { x: 600, y: 446 };
export const WEST_REST_PACK = { x: 636, y: 432 };
/** R3e: tempat Sayap Senja duduk di dataran tebing (pivot kaki). */
export const DRAGON_REST = { x: 1040, y: 150 };

/** Polyline jalan (visual) + lebar. Cabang utara ke tebing, cabang selatan ke peti. */
export const WEST_ROAD_PATHS = [
  { pts: [[1920, 560], [1560, 560], [1340, 482], [1010, 470], [700, 540], [380, 520], [0, 472]], width: 64 },
  { pts: [[1010, 470], [1010, 330], [1008, 200]], width: 44 },
  { pts: [[700, 540], [620, 640], [600, 860]], width: 40 },
  { pts: [[600, 512], [600, 456]], width: 92 }, // R3 sisa (F3): pelataran pos istirahat
];

/** Area pijak (padang, cabang tebing, dataran tebing, cabang peti). */
export const WEST_WALKABLE = [
  { shape: 'rect', x: 0, y: 340, w: WEST_W, h: 420 },
  { shape: 'rect', x: 966, y: 170, w: 90, h: 190 },
  { shape: 'ellipse', cx: 1008, cy: 160, rx: 150, ry: 70 },
  { shape: 'rect', x: 566, y: 740, w: 76, h: 120 },
  { shape: 'ellipse', cx: 600, cy: 866, rx: 96, ry: 50 },
];

const TREE_TOP = ['tree_a', 'tree_pine', 'tree_b', 'tree_fir', 'tree_c', 'tree_twin', 'tree_birch'];
export function westRoadProps() {
  const out = [];
  let n = 0;
  const add = (type, x, y) => { out.push({ id: `wr_${n++}`, type, x, y }); };
  // hutan batas utara & selatan: beberapa baris kanopi berselang-seling (celah untuk cabang tebing & cabang peti)
  const rowsTop = [322, 250, 178, 106, 34], rowsBottom = [800, 872, 944];
  rowsTop.forEach((ry, r) => {
    for (let x = 30 + (r % 2) * 58, i = 0; x < WEST_W + 40; x += 112, i++) {
      const gapHalf = 120 + r * 70; // celah melebar ke atas: dataran tebing terbuka
      if (Math.abs(x - 1008) < gapHalf && ry < 330) continue;
      add(TREE_TOP[(i + r * 2) % TREE_TOP.length], x + ((i * 7 + r * 13) % 17) - 8, ry + ((i + r) % 3) * 5);
    }
  });
  rowsBottom.forEach((ry, r) => {
    for (let x = 50 + (r % 2) * 56, i = 0; x < WEST_W + 40; x += 112, i++) {
      if (Math.abs(x - 600) < 110 + r * 40) continue;
      add(TREE_TOP[(i + 3 + r) % TREE_TOP.length], x + ((i * 5 + r * 11) % 15) - 7, ry + (i % 2) * 6);
    }
  });
  // pohon di sekitar tebing & cabang selatan
  for (const [t, x, y] of [['tree_fir', 846, 246], ['tree_pine', 1172, 240], ['tree_b', 470, 912], ['tree_fir', 740, 916]] ) add(t, x, y);
  // batu di bibir Tebing Angin
  for (const [t, x, y] of [['rock_l', 900, 150], ['rock_slab', 1118, 136], ['rock_s', 948, 104], ['rock_c', 1080, 196], ['rock_s', 1134, 182]] ) add(t, x, y);
  // R3 sisa (F3): pos istirahat — bangku kayu tumbang & tunggul di sisi api unggun (api digambar di WorldScene)
  add('log', WEST_REST.x - 92, WEST_REST.y + 6); add('stump', WEST_REST.x + 44, WEST_REST.y + 4); // kayu digeser kiri agar ujungnya tidak menutupi api
  // detail padang: batu, semak, bunga, kayu tumbang (di luar jalan)
  for (const [t, x, y] of [
    ['rock_l', 1500, 430], ['bush', 1220, 640], ['bush_berry', 860, 420], ['rock_s', 420, 640], ['log', 1700, 700], ['stump', 300, 400],
    ['flowers_y', 1640, 440], ['flowers', 980, 610], ['flowers_v', 240, 700], ['bush_hedge', 1810, 420], ['rock_c', 1300, 700], ['mushrooms', 520, 380],
    ['sign', 1760, 520], ['fern', 120, 380], ['tuft_a', 1460, 640], ['tuft_b', 760, 420],
  ] ) add(t, x, y);
  return out;
}

