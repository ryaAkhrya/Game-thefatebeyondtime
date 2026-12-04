// R5d (F9): perluasan Liora 30Ã—22 â†’ 60Ã—45 tile (1920Ã—1440). Desa inti lama TIDAK digeser (koordinat cerita, pintu, warga, save
// tetap); perluasan ke timur (kebun buah, kuil kecil, sungai + jembatan, 3 rumah baru, kandang) dan selatan (jalan desa
// diteruskan ke tepi baru, ladang, kebun sayur). Geometri di sini dipakai generator tanah (gen-town-art) DAN runtime
// (tabrakan), supaya visual = tabrakan. DRAFT / NEEDS_REVIEW.

export const LIO_MAP = { w: 1920, h: 1440 };
export const LIO_WALK = { x: 96, y: 96, w: 1728, h: 1248 };

/** Jalan tanah utama: utara-selatan (diteruskan ke tepi selatan baru), timur-barat (diteruskan ke jembatan & tepi timur). */
export const LIO_ROADS = [
  { x: 448, y: 96, w: 64, h: 1248 },
  { x: 96, y: 288, w: 1680, h: 72 },
  { x: 1424, y: 360, w: 48, h: 680 },   // lorong tepi timur (ke kandang & rumah tabib)
];
/** Jalan setapak (lebih sempit, tanah injak). */
export const LIO_PATHS = [
  { x: 968, y: 360, w: 28, h: 168 },     // jalan raya â†’ kuil kecil
  { x: 1472, y: 640, w: 216, h: 16 },    // lorong â†’ rumah peternak
  { x: 1472, y: 1000, w: 96, h: 16 },    // lorong â†’ rumah tabib
  { x: 512, y: 952, w: 420, h: 24 },     // jalan selatan â†’ kebun sayur
  { x: 1152, y: 560, w: 76, h: 14 },     // tepi sungai (tempat menimba)
];

// ---- sungai kecil (mengalir dari utara ke selatan, berkelok) ----
const RIVER_PTS = [[1236, 40], [1212, 300], [1248, 520], [1296, 760], [1268, 1000], [1324, 1240], [1352, 1480]];
export const RIVER_HALF = 30;
export function riverX(y) {
  let i = 0;
  while (i < RIVER_PTS.length - 2 && y > RIVER_PTS[i + 1][1]) i++;
  const [x0, y0] = RIVER_PTS[i], [x1, y1] = RIVER_PTS[i + 1];
  const t = Math.max(0, Math.min(1, (y - y0) / (y1 - y0)));
  return x0 + (x1 - x0) * t + 6 * Math.sin(y / 70);
}
/** Jembatan kayu di jalan timur-barat (lantai dibaking ke tanah; susur utara & selatan berupa sprite). */
const BRIDGE_CX = Math.round(riverX(324));
export const LIO_BRIDGE = { x: BRIDGE_CX - 56, y: 288, w: 112, h: 72, cx: BRIDGE_CX };
/** Tabrakan sungai: pita 8 px per baris, kecuali di jembatan; tepi 4 px tetap bisa dipijak (bibir sungai). */
export function riverSolids() {
  const out = [];
  for (let y = LIO_WALK.y; y < LIO_WALK.y + LIO_WALK.h; y += 8) {
    if (y + 8 > LIO_BRIDGE.y && y < LIO_BRIDGE.y + LIO_BRIDGE.h) continue;
    out.push({ x: Math.round(riverX(y + 4) - RIVER_HALF + 4), y, w: (RIVER_HALF - 4) * 2, h: 8 });
  }
  return out;
}

/** Ladang (tidak bisa dipijak; petani bekerja di tepinya). */
export const LIO_FIELDS = [
  { x: 128, y: 712, w: 288, h: 216, crop: 'wheat' },
  { x: 128, y: 984, w: 288, h: 264, crop: 'sprout' },
];

/** Rumah baru (bisa dimasuki, lihat interiors.ts). Jejak tabrakan mengikuti rumah asal varian. */
export const LIO_NEW_HOUSES = [
  { id: 'lio_house_river', f: 'lio_house_river', x: 1592, y: 280, solid: [-80, -120, 160, 120] },
  { id: 'lio_house_herder', f: 'lio_house_herder', x: 1680, y: 624, solid: [-72, -104, 144, 104] },
  { id: 'lio_house_healer', f: 'lio_house_healer', x: 1576, y: 1000, solid: [-72, -112, 144, 112] },
];
export const LIO_SHRINE = { x: 982, y: 540 };
/** Kolam kecil di padang selatan (air dibaking; tabrakan elips didekati pita 8 px). */
export const LIO_POND = { cx: 860, cy: 1180, rx: 76, ry: 36 };
export function pondSolids() {
  const { cx, cy, rx, ry } = LIO_POND, out = [];
  for (let y = cy - ry + 4; y < cy + ry - 4; y += 8) { const t = (y + 4 - cy) / (ry - 3), half = Math.sqrt(Math.max(0, 1 - t * t)) * (rx - 4); out.push({ x: Math.round(cx - half), y, w: Math.round(half * 2), h: 8 }); }
  return out;
}
export const LIO_PEN = { x0: 1536, y0: 704, x1: 1792, y1: 864 };

const fenceH = (x, y) => ({ f: 'lio_fence', x, y, sol: [-16, -4, 32, 4] });
const fenceV = (x, y) => ({ f: 'lio_fence_v', x, y, sol: [-4, -36, 8, 36] });

function penItems() {
  const out = [];
  const { x0, y0, x1, y1 } = LIO_PEN;
  for (let x = x0 + 16; x < x1; x += 32) { out.push(fenceH(x, y0)); if (Math.abs(x - (x0 + 16 + 32 * 3)) > 1) out.push(fenceH(x, y1)); } // celah gerbang di bawah
  for (let y = y0 + 36; y <= y1; y += 36) { out.push(fenceV(x0 - 2, y)); out.push(fenceV(x1 + 2, y)); }
  out.push({ f: 'lio_trough', x: x0 + 40, y: y0 + 40, sol: [-20, -8, 40, 8] });
  out.push({ f: 'lio_hay', x: x1 - 34, y: y0 + 44, sol: [-18, -10, 36, 10] });
  // hewan (frame berganti di runtime: mematuk / merumput)
  out.push({ f: 'lio_sheep_a', x: 1620, y: 776, id: 'anim_sheep_1', sol: [-10, -5, 20, 5] });
  out.push({ f: 'lio_sheep_a', x: 1700, y: 812, id: 'anim_sheep_2', flip: true, sol: [-10, -5, 20, 5] });
  out.push({ f: 'lio_sheep_a', x: 1590, y: 806, id: 'anim_sheep_3', sol: [-10, -5, 20, 5] });
  out.push({ f: 'lio_hen_a', x: 1576, y: 836, id: 'anim_hen_1' });
  out.push({ f: 'lio_hen_a', x: 1752, y: 760, id: 'anim_hen_2', flip: true });
  out.push({ f: 'lio_hen_a', x: 1522, y: 672, id: 'anim_hen_3' });
  out.push({ f: 'lio_hen_a', x: 1560, y: 690, id: 'anim_hen_4', flip: true });
  return out;
}

function riverItems() {
  const out = [];
  out.push({ f: 'lio_bridge_rail', x: LIO_BRIDGE.cx, y: LIO_BRIDGE.y - 2, sh: false });
  out.push({ f: 'lio_bridge_rail', x: LIO_BRIDGE.cx, y: LIO_BRIDGE.y + LIO_BRIDGE.h + 6, sh: false });
  // alang-alang di bibir sungai (di luar jalur pijak)
  for (const [y, side] of [[140, -1], [200, 1], [452, -1], [640, 1], [700, -1], [860, 1], [1090, -1], [1150, 1], [1290, -1], [420, 1], [940, -1]]) {
    out.push({ f: 'lio_reeds', x: Math.round(riverX(y) + side * (RIVER_HALF + 6)), y, sh: false });
  }
  return out;
}

function orchardAndYard() {
  const out = [];
  for (const [x, y] of [[940, 156], [1026, 144], [1110, 160], [984, 236], [1068, 228], [1340, 150], [1764, 168]]) out.push({ f: 'lio_apple', x, y, sol: [-6, -5, 12, 5] });
  out.push({ f: 'lio_shrine', x: LIO_SHRINE.x, y: LIO_SHRINE.y, sol: [-46, -14, 92, 14] });
  out.push({ f: 'lio_lantern', x: LIO_SHRINE.x - 28, y: LIO_SHRINE.y + 18, sol: [-5, -4, 10, 4] });
  out.push({ f: 'lio_bush', x: 900, y: 520 }, { f: 'lio_fern', x: 1060, y: 520 }, { f: 'lio_bush', x: 1080, y: 640 });
  // rumah baru + perlengkapan halamannya
  for (const h of LIO_NEW_HOUSES) out.push({ f: h.f, x: h.x, y: h.y });
  out.push({ f: 'lio_barrel_water', x: 1488, y: 268, sol: [-8, -6, 16, 6] }, { f: 'lio_washline', x: 1720, y: 440, sols: [[-46, -6, 8, 6], [42, -6, 8, 6]] });
  out.push({ f: 'lio_woodpile', x: 1770, y: 270, sol: [-24, -16, 48, 16] }, { f: 'lio_bench', x: 1500, y: 1060, sol: [-20, -8, 40, 8] });
  out.push({ f: 'lio_garden_b', x: 1700, y: 1010, sol: [-26, -12, 52, 12] }, { f: 'lio_garden_a', x: 1700, y: 1090, sol: [-34, -14, 68, 14] });
  out.push(...penItems());
  return out;
}

function southItems() {
  const out = [];
  out.push({ f: 'lio_scarecrow', x: 272, y: 846 });
  for (let x = 144; x < 416; x += 32) out.push(fenceH(x, 704)); // pagar utara ladang gandum
  out.push({ f: 'lio_hay', x: 446 - 26, y: 960, sol: [-18, -10, 36, 10] });
  // kebun sayur & halaman kerja di timur jalan selatan
  for (const [f, x, y] of [['lio_garden_a', 620, 900], ['lio_garden_b', 700, 904], ['lio_garden_a', 620, 1040], ['lio_garden_b', 704, 1044], ['lio_garden_a', 860, 1040]]) out.push({ f, x, y, sol: f === 'lio_garden_a' ? [-34, -14, 68, 14] : [-26, -12, 52, 12] });
  out.push({ f: 'lio_hay', x: 900, y: 860, sol: [-18, -10, 36, 10] }, { f: 'lio_hay', x: 940, y: 880, sol: [-18, -10, 36, 10] });
  out.push({ f: 'lio_cart', x: 1010, y: 920, sol: [-28, -10, 54, 10] });
  out.push({ f: 'lio_washline', x: 724, y: 1262, sols: [[-46, -6, 8, 6], [42, -6, 8, 6]] });
  // kolam: alang-alang & batu di tepinya, rumpun pohon peneduh di utara kolam
  for (const [dx, dy] of [[-80, -6], [-60, 30], [70, -22], [82, 14], [20, 40], [-20, -36]]) out.push({ f: 'lio_reeds', x: LIO_POND.cx + dx, y: LIO_POND.cy + dy, sh: false });
  for (const [f, x, y] of [['lio_linden', 760, 760], ['lio_apple', 840, 740], ['lio_linden', 1090, 800], ['lio_apple', 1040, 1080], ['lio_linden', 1180, 1110], ['lio_apple', 990, 1260]]) out.push({ f, x, y, sol: f === 'lio_linden' ? [-7, -6, 14, 6] : [-6, -5, 12, 5] });
  out.push({ f: 'lio_bench', x: 860, y: 1110, sol: [-20, -8, 40, 8] });
  out.push({ f: 'lio_bench', x: 560, y: 1140, sol: [-20, -8, 40, 8] }, { f: 'lio_linden', x: 556, y: 1236, sol: [-7, -6, 14, 6] });
  out.push({ f: 'lio_barrel', x: 540, y: 760, sol: [-8, -6, 16, 6] }, { f: 'lio_lantern', x: 532, y: 1260, sol: [-5, -4, 10, 4] });
  out.push({ f: 'lio_signpost', x: 532, y: 1320, sol: [-4, -3, 8, 3], id: 'sign_city' });
  for (const [x, y] of [[980, 1180], [1100, 1240], [760, 1290], [1500, 1220], [1640, 1260], [1760, 1180], [1180, 760], [1380, 520]]) out.push({ f: x % 3 ? 'lio_bush' : 'lio_fern', x, y });
  for (const [x, y] of [[1000, 1300], [1200, 1300], [1600, 1310], [1440, 1180], [1780, 1320], [1100, 680]]) out.push({ f: 'lio_fir', x, y, sol: [-6, -5, 12, 5] });
  return out;
}

/** Cincin pohon di luar area pijak (deterministik; celah jalan utara & selatan). */
function ring() {
  let seed = 11;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const kinds = ['lio_fir', 'lio_apple', 'lio_fir'];
  const out = [];
  const R = LIO_WALK, x1 = R.x + R.w, y1 = R.y + R.h;
  for (let x = 98; x < x1 + 20; x += 44 + Math.floor(rnd() * 14)) { if (x > 404 && x < 556) continue; if (Math.abs(x - riverX(80)) < 40) continue; out.push({ f: kinds[Math.floor(rnd() * 3)], x: x + Math.floor(rnd() * 12), y: 88 + Math.floor(rnd() * 6) }); }
  for (let y = 150; y < y1 + 40; y += 56 + Math.floor(rnd() * 16)) { out.push({ f: kinds[Math.floor(rnd() * 3)], x: 60 + Math.floor(rnd() * 22), y }); out.push({ f: kinds[Math.floor(rnd() * 3)], x: x1 + 30 + Math.floor(rnd() * 22), y: y + 20 }); }
  for (let x = 110; x < x1 + 20; x += 40 + Math.floor(rnd() * 14)) { if (x > 420 && x < 540) continue; if (Math.abs(x - riverX(1380)) < 44) continue; out.push({ f: rnd() < 0.5 ? 'lio_bush' : 'lio_fir', x, y: y1 + 34 + Math.floor(rnd() * 8) }); }
  out.push({ f: 'lio_fir', x: 70, y: y1 + 40 }, { f: 'lio_fir', x: x1 + 50, y: y1 + 44 }, { f: 'lio_fir', x: 30, y: y1 - 10 }, { f: 'lio_fir', x: x1 + 80, y: y1 - 10 });
  return out;
}

export const LIO_R5D_ITEMS = [...riverItems(), ...orchardAndYard(), ...southItems(), ...ring()];

/** Jejak tabrakan rumah baru (bangunan lama memakai solid lama di chapter2Maps). */
export function newHouseSolids() {
  return LIO_NEW_HOUSES.map(h => ({ x: h.x + h.solid[0], y: h.y + h.solid[1], w: h.solid[2], h: h.solid[3] }));
}
export function fieldSolids() { return LIO_FIELDS.map(f => ({ x: f.x + 4, y: f.y + 4, w: f.w - 8, h: f.h - 8 })); }
