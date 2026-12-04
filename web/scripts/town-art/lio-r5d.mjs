// R5d (F9): prop baru perluasan Liora. Sprite kecil (ayam, domba, orang-orangan sawah) digambar dengan skill pixel-art
// jalur Grid (sprite-text di lio-r5d/*.txt, sumber kebenaran); jembatan, kuil kecil dua ukiran, pagar tegak, alang-alang,
// dan varian rumah dibuat dengan kit proyek. Semua DRAFT / NEEDS_REVIEW.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas, H, hash } from './pixel.mjs';
import { INK, R, planks } from './kit.mjs';
import { LI, lframe } from './lio-sprites.mjs';
import * as S from './lio-sprites.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const W = LI.wood, ST = LI.stone;

/** Sprite-text skill pixel-art → Canvas (palet `K = #rrggbb`, `---`, satu karakter per piksel, `.` transparan). */
function fromText(file) {
  const [head, grid] = readFileSync(resolve(here, 'lio-r5d', file), 'utf8').replace(/\r/g, '').split('---\n');
  const pal = {};
  for (const line of head.split('\n')) { const m = line.match(/^(\S)\s*=\s*(#[0-9a-fA-F]{6})/); if (m) pal[m[1]] = H(m[2]); }
  const rows = grid.split('\n').filter(r => r.length);
  const c = new Canvas(rows[0].length, rows.length);
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') c.set(x, y, pal[ch]); }));
  return c;
}
const gridFrame = (name, file) => { const c = fromText(file); let b = c.h - 1; while (b > 0 && ![...Array(c.w).keys()].some(x => c.alpha(x, b))) b--; return lframe(name, c, b); };

export const lioHenA = () => gridFrame('lio_hen_a', 'hen_a.txt');
export const lioHenB = () => gridFrame('lio_hen_b', 'hen_b.txt');
export const lioSheepA = () => gridFrame('lio_sheep_a', 'sheep_a.txt');
export const lioSheepB = () => gridFrame('lio_sheep_b', 'sheep_b.txt');
export const lioScarecrow = () => gridFrame('lio_scarecrow', 'scarecrow.txt');

/** Pagar tegak (berjalan utara-selatan), satu segmen 36 px: palang papan menerus + tiang bertopi di ujung bawah. */
export function lioFenceV() {
  const c = new Canvas(12, 46), B = 43;
  // palang: papan tebal 4 px memanjang utara-selatan (sisi kiri terang, kanan bayangan), dua papan berjajar
  for (const x of [2, 7]) { c.rect(x, B - 40, 3, 36, R(W, 2)); c.vline(x, B - 40, 36, R(W, 3)); c.vline(x + 2, B - 40, 36, R(W, 1)); for (let y = B - 36; y < B - 4; y += 9) c.set(x + 1, y, R(W, 1)); }
  // tiang bertopi di ujung bawah segmen (tiang segmen berikutnya menutup ujung atas)
  c.rect(2, B - 10, 8, 11, R(W, 2)); c.vline(2, B - 10, 11, R(W, 3)); c.vline(9, B - 10, 11, R(W, 0)); c.rect(1, B - 12, 10, 3, R(W, 3)); c.hline(1, B - 12, 10, R(W, 4));
  c.outline(INK); return lframe('lio_fence_v', c, B);
}

/** Pagar pembatas jembatan (utara & selatan): balok susur di atas tiang pendek. Lantai jembatan dibaking ke tanah. */
function bridgeRail(name, w) {
  const c = new Canvas(w + 4, 18), B = 15;
  for (let x = 2; x < w; x += 22) { c.rect(x, B - 12, 4, 13, R(W, 2)); c.vline(x, B - 12, 13, R(W, 3)); c.vline(x + 3, B - 12, 13, R(W, 0)); c.rect(x - 1, B - 13, 6, 2, R(W, 3)); }
  c.rect(0, B - 11, w + 4, 3, R(W, 3)); c.hline(0, B - 11, w + 4, R(W, 4)); c.hline(0, B - 8, w + 4, R(W, 1));
  for (let x = 4; x < w; x += 9) c.set(x, B - 10, R(W, 2));
  c.outline(INK); return lframe(name, c, B);
}
export const lioBridgeRail = () => bridgeRail('lio_bridge_rail', 108);

/** Alang-alang tepi sungai. */
export function lioReeds() {
  const c = new Canvas(22, 24), B = 22;
  const blades = [[3, 14, -1], [6, 20, 0], [9, 17, 1], [12, 21, 0], [15, 15, 1], [18, 18, 0]];
  for (const [x, h, lean] of blades) for (let j = 0; j < h; j++) { const xx = x + Math.round((j / h) * lean * 2); c.set(xx, B - j, R(LI.leaf, j > h - 4 ? 2 : j < 4 ? 0 : 1)); }
  for (const [x, h] of [[6, 20], [12, 21]]) { c.rect(x, B - h - 3, 2, 5, R(W, 2)); c.set(x, B - h - 3, R(W, 3)); }
  c.outline(INK); return lframe('lio_reeds', c, B);
}

/** Kuil kecil desa: atap batu di atas dua tiang, altar, dan dua batu berukir (pola sungai & pola bintang) di kiri-kanan. */
export function lioShrine() {
  const c = new Canvas(96, 72), B = 68;
  // dua batu berukir
  const stone = (x, h, motif) => {
    c.rect(x, B - h, 16, h, R(ST, 2)); c.vline(x, B - h, h, R(ST, 3)); c.vline(x + 15, B - h, h, R(ST, 1)); c.hline(x + 1, B - h - 1, 14, R(ST, 3));
    c.hline(x, B, 16, R(ST, 0));
    for (let j = 0; j < h; j++) for (let i = 1; i < 15; i++) if (hash(x + i, j, 5) > 0.9) c.set(x + i, B - h + j, R(ST, 1));
    if (motif === 'river') for (let j = 0; j < h - 8; j += 6) for (let i = 0; i < 10; i++) c.set(x + 3 + i, B - h + 5 + j + Math.round(Math.sin(i * 0.9) * 1.2), R(LI.indigo, 1));
    else for (const [cx, cy] of [[8, 8], [5, 18], [11, 24]]) { const yy = B - h + cy; c.set(x + cx, yy, R(LI.ochre, 3)); c.set(x + cx - 1, yy, R(LI.ochre, 1)); c.set(x + cx + 1, yy, R(LI.ochre, 1)); c.set(x + cx, yy - 1, R(LI.ochre, 1)); c.set(x + cx, yy + 1, R(LI.ochre, 1)); }
  };
  stone(4, 34, 'river'); stone(76, 34, 'star');
  // tiang & atap
  for (const x of [26, 64]) { c.rect(x, B - 40, 6, 41, R(W, 2)); c.vline(x, B - 40, 41, R(W, 3)); c.vline(x + 5, B - 40, 41, R(W, 0)); }
  for (let j = 0; j < 14; j++) { const inset = Math.round((13 - j) * 1.2); c.rect(20 + inset - 4, B - 58 + j, 56 - 2 * inset + 8, 1, R(LI.shingle, j < 3 ? 3 : j > 10 ? 1 : 2)); }
  for (let x = 18; x < 78; x += 5) c.vline(x, B - 47, 3, R(LI.shingle, 0));
  c.rect(16, B - 45, 64, 4, R(LI.shingle, 1)); c.hline(16, B - 45, 64, R(LI.shingle, 3)); c.hline(16, B - 42, 64, R(LI.shingle, 0));
  c.rect(45, B - 63, 6, 6, R(LI.ochre, 2)); c.set(46, B - 63, R(LI.ochre, 3));
  // altar: batu datar dengan lilin & mangkuk persembahan
  c.rect(34, B - 14, 28, 14, R(ST, 2)); c.hline(34, B - 14, 28, R(ST, 4)); c.hline(34, B - 13, 28, R(ST, 3)); c.hline(34, B, 28, R(ST, 0)); c.vline(61, B - 14, 15, R(ST, 1));
  c.rect(38, B - 19, 3, 5, R(LI.linen, 2)); c.set(39, B - 21, R(LI.ochre, 3)); c.set(39, B - 20, H('#f6d27a'));
  c.rect(46, B - 17, 8, 3, R(LI.madder, 1)); c.hline(46, B - 17, 8, R(LI.madder, 2)); c.set(48, B - 18, LI.apple); c.set(51, B - 18, LI.pale);
  c.outline(INK); return lframe('lio_shrine', c, B);
}

/** Varian rumah: ganti ramp warna (atap, dinding) agar rumah baru tepi sungai tidak kembar dengan rumah lama. */
function recolor(frame, name, pairs) {
  const near = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 6;
  frame.c.map((r, g, b) => {
    const col = [r, g, b];
    for (const [from, to] of pairs) for (let i = 0; i < from.length; i++) if (near(col, from[i])) return to[Math.round((i / Math.max(1, from.length - 1)) * (to.length - 1))];
    return col;
  });
  return { ...frame, name };
}
export const lioHouseRiver = () => recolor(S.lioHouseNE(), 'lio_house_river', [[LI.thatch, LI.shingle], [LI.ochre, LI.daub]]);
export const lioHouseHerder = () => recolor(S.lioHouseSE(), 'lio_house_herder', [[LI.shingle, LI.thatch]]);
export const lioHouseHealer = () => recolor(S.lioHouseSW(), 'lio_house_healer', [[LI.thatch, LI.shingle], [LI.daub, LI.linen]]);

export function lioR5dFrames() {
  return [lioHenA(), lioHenB(), lioSheepA(), lioSheepB(), lioScarecrow(), lioFenceV(), lioBridgeRail(), lioReeds(), lioShrine(),
    lioHouseRiver(), lioHouseHerder(), lioHouseHealer()];
}
