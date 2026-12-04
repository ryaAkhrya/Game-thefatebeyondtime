// R5b (B4): warga tak bernama Bab I-II (Aveloria, Liora, interior, Pengingat Jurus) pindah dari grafik kode (residentArt.ts)
// ke atlas 32x48 yang sebahasa dengan warga krisis Bab III: memakai pelukis yang SAMA (crisis-citizens.mjs drawFrame) supaya
// proporsi, palet, outline 1 px dan animasi jalan 4 frame identik. Kaki di y=46, pivot (0.5, 47/48). Arah side = menghadap
// kanan (kiri = flipX runtime). STATUS: DRAFT code-native, BUKAN identitas karakter bernama.
//
// Frame per varian:  res_<v>_idle_<down|side|up>_<0|1>, res_<v>_walk_<dir>_<0..3>
// Frame aktivitas (tampak samping):  res_<v>_<pose>  dengan pose sesuai residentActivities.ts / tugas warga:
//   hoe_up hoe_down hoe_rest | draw_a draw_b draw_carry | chat_a chat_b | sweep_0 sweep_1 | sort_0 sort_1 | dry_0 dry_1
// Anak (child: true) digambar asli lebih pendek (±34 px), bukan sprite dewasa yang diperkecil 0,72 (skala pecahan = blur).
import { Canvas, H } from './pixel.mjs';
import { AV } from './ave-palette.mjs';
import { R, INK } from './kit.mjs';
import { drawFrame, CLOTH } from './crisis-citizens.mjs';

const WOOD = [R(AV.wood, 0), R(AV.wood, 1), R(AV.wood, 2), R(AV.wood, 3)];
const IRON = [R(AV.iron, 1), R(AV.iron, 2), R(AV.iron, 3)];
const WATER = [H('#4f7f96'), H('#6a9ab0'), H('#a7c8d6')];
const ROPE = [H('#8a7550'), H('#b39a6c')];

/** Varian Bab I-II. `acts` = frame aktivitas yang dibuat untuk varian itu. */
export const RESIDENT_VARIANTS = [
  // Aveloria (CITIZENS, berjalan di rute)
  { id: 'porter', skin: 'a', hair: 'dark', style: 'short', tunic: 'teal', pants: 'brown', carry: 'crate' },
  { id: 'vendor', skin: 'c', hair: 'auburn', style: 'bun', tunic: 'mustard', pants: 'dark', apron: 'linen', carry: 'basket', acts: ['sort_0', 'sort_1'] },
  { id: 'sweeper', skin: 'b', hair: 'black', style: 'cap', tunic: 'earth', pants: 'brown', carry: 'none', acts: ['sweep_0', 'sweep_1'] },
  { id: 'guard', skin: 'a', hair: 'dark', style: 'helm', tunic: 'slate', pants: 'grey', carry: 'spear' },
  { id: 'sage', skin: 'b', hair: 'grey', style: 'hood', tunic: 'plum', pants: 'dark', robe: true, carry: 'staff' },
  // Aveloria (aktivitas)
  { id: 'gardener', skin: 'a', hair: 'dark', style: 'cap', tunic: 'grass', pants: 'brown', carry: 'none', acts: ['hoe_up', 'hoe_down', 'hoe_rest'] },
  { id: 'drawer', skin: 'c', hair: 'black', style: 'short', tunic: 'slate', pants: 'dark', carry: 'none', acts: ['draw_a', 'draw_b', 'draw_carry'] },
  { id: 'baker', skin: 'c', hair: 'auburn', style: 'bun', tunic: 'wood', pants: 'dark', apron: 'linen', carry: 'none', acts: ['chat_a', 'chat_b', 'sort_0', 'sort_1'] },
  { id: 'neighbor', skin: 'b', hair: 'blond', style: 'short', tunic: 'plum', pants: 'grey', carry: 'none', acts: ['chat_a', 'chat_b'] },
  { id: 'child_red', skin: 'a', hair: 'auburn', style: 'short', tunic: 'rose', pants: 'brown', carry: 'none', child: true },
  // Liora
  { id: 'farmer', skin: 'b', hair: 'dark', style: 'short', tunic: 'earth', pants: 'brown', carry: 'none', acts: ['hoe_up', 'hoe_down', 'hoe_rest', 'sort_0', 'sort_1'] },
  { id: 'drawer_b', skin: 'a', hair: 'grey', style: 'bun', tunic: 'teal', pants: 'dark', carry: 'none', acts: ['draw_a', 'draw_b', 'draw_carry'] },
  { id: 'villager_a', skin: 'c', hair: 'dark', style: 'short', tunic: 'wood', pants: 'earth', carry: 'none', acts: ['chat_a', 'chat_b'] },
  { id: 'villager_b', skin: 'a', hair: 'blond', style: 'bun', tunic: 'grass', pants: 'grey', carry: 'none', acts: ['chat_a', 'chat_b'] },
  { id: 'child_blue', skin: 'c', hair: 'black', style: 'short', tunic: 'teal', pants: 'dark', carry: 'none', child: true },
  { id: 'child_tan', skin: 'b', hair: 'blond', style: 'bun', tunic: 'mustard', pants: 'brown', carry: 'none', child: true, acts: ['dry_0', 'dry_1'] },
  { id: 'lookout', skin: 'b', hair: 'dark', style: 'cap', tunic: 'grass', pants: 'earth', carry: 'spear' },
  { id: 'dryer', skin: 'b', hair: 'auburn', style: 'bun', tunic: 'stone', pants: 'brown', apron: 'linen', carry: 'none', acts: ['dry_0', 'dry_1'] },
  // interior
  { id: 'weaver', skin: 'c', hair: 'grey', style: 'bun', tunic: 'plum', pants: 'dark', robe: true, carry: 'none' },
  { id: 'innkeeper', skin: 'a', hair: 'dark', style: 'bald', tunic: 'wood', pants: 'brown', apron: 'linen', carry: 'none' },
  // R5c (F6): event bandit Jalan Barat (kain merah = tanda geng)
  { id: 'bandit_golok', skin: 'a', hair: 'dark', style: 'bald', tunic: 'wood', pants: 'dark', carry: 'none', mark: 'bandana' },
  { id: 'bandit_pisau', skin: 'c', hair: 'black', style: 'short', tunic: 'slate', pants: 'dark', carry: 'none', mark: 'mask' },
  { id: 'merchant', skin: 'b', hair: 'grey', style: 'cap', tunic: 'mustard', pants: 'brown', apron: 'linen', carry: 'none' },
];
const GANG_RED = [H('#4e1f1f'), H('#73302a'), H('#9a4535')];
/** R5c: ikat kepala / masker kain merah geng di atas kepala warga (x0 11, lebar 10, puncak kepala hy). */
function gangMark(c, x, dir, mark) {
  const hy = 4 + x.bob, side = dir === 'side', back = dir === 'up';
  if (mark === 'bandana') {
    c.rect(11, hy + 1, 10, 2, GANG_RED[2]); c.hline(11, hy + 2, 10, GANG_RED[1]);
    if (side || back) { c.rect(side ? 8 : 14, hy + 2, 3, 2, GANG_RED[1]); c.set(side ? 7 : 15, hy + 4, GANG_RED[0]); }
  } else if (mark === 'mask' && !back) {
    const x0 = side ? 16 : 12, w = side ? 5 : 8;
    c.rect(x0, hy + 7, w, 4, GANG_RED[2]); c.hline(x0, hy + 10, w, GANG_RED[1]); c.set(x0 + w - 1, hy + 8, GANG_RED[1]);
  }
}

/** Lengan samping (menghadap kanan) dari bahu ke tangan: lengan baju 3 px + tangan 3x3. */
function arm(c, ctx, hx, hy) {
  const { bob, skin, tun } = ctx;
  const sx = 15, sy = 15 + bob;
  const n = Math.max(Math.abs(hx - sx), Math.abs(hy - sy), 1);
  for (let k = 0; k <= n; k++) {
    const x = Math.round(sx + ((hx - sx) * k) / n), y = Math.round(sy + ((hy - sy) * k) / n);
    if (k < n - 1) { c.rect(x, y, 3, 1, tun[1]); c.set(x, y, tun[2]); c.set(x + 2, y, tun[0]); }
  }
  c.rect(hx, hy, 3, 3, skin[1]); c.set(hx, hy, skin[2]); c.set(hx + 2, hy + 2, skin[0]);
}
function stick(c, x0, y0, x1, y1, col = WOOD) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let k = 0; k <= n; k++) {
    const x = Math.round(x0 + ((x1 - x0) * k) / n), y = Math.round(y0 + ((y1 - y0) * k) / n);
    c.set(x, y, col[2]); c.set(x + 1, y, col[1]);
  }
}

const ACT = {
  // nyangkul: cangkul terangkat ke belakang bahu -> menghantam tanah di depan -> bersandar
  hoe_up: (c, x) => { stick(c, 12, 3, 22, 17); c.rect(9, 1, 5, 3, IRON[1]); c.hline(9, 1, 5, IRON[2]); c.set(9, 4, IRON[0]); arm(c, x, 19, 11 + x.bob); },
  hoe_down: (c, x) => { stick(c, 19, 21, 27, 41); c.rect(26, 41, 3, 4, IRON[1]); c.vline(26, 41, 4, IRON[2]); c.set(29, 45, WOOD[1]); c.set(24, 45, WOOD[0]); arm(c, x, 20, 21 + x.bob); },
  hoe_rest: (c, x) => { stick(c, 23, 15, 23, 42); c.rect(22, 42, 6, 3, IRON[1]); c.hline(22, 42, 6, IRON[2]); arm(c, x, 21, 22 + x.bob); },
  // menimba: menarik tali katrol (tali naik ke luar sel, katrol sumur di peta)
  draw_a: (c, x) => { c.vline(22, 0, 12 + x.bob, ROPE[1]); arm(c, x, 21, 11 + x.bob); },
  draw_b: (c, x) => { c.vline(22, 0, 20 + x.bob, ROPE[1]); arm(c, x, 21, 19 + x.bob); },
  draw_carry: (c, x) => { c.rect(19, 29 + x.bob, 8, 8, WOOD[1]); c.vline(19, 29 + x.bob, 8, WOOD[2]); c.hline(19, 29 + x.bob, 8, WOOD[0]); c.hline(20, 30 + x.bob, 6, WATER[1]); c.set(21, 30 + x.bob, WATER[2]); c.hline(19, 33 + x.bob, 8, WOOD[0]); arm(c, x, 20, 25 + x.bob); },
  // mengobrol: diam / tangan terangkat memberi isyarat
  chat_a: (c, x) => arm(c, x, 16, 23 + x.bob),
  chat_b: (c, x) => arm(c, x, 21, 13 + x.bob),
  // menyapu: sapu menyapu kiri-kanan di depan kaki
  sweep_0: (c, x) => { stick(c, 18, 15, 24, 41); c.rect(21, 41, 8, 4, CLOTH.mustard[1]); c.hline(21, 41, 8, CLOTH.mustard[2]); c.set(21, 44, CLOTH.mustard[0]); arm(c, x, 19, 22 + x.bob); },
  sweep_1: (c, x) => { stick(c, 18, 15, 27, 41); c.rect(24, 41, 7, 4, CLOTH.mustard[1]); c.hline(24, 41, 7, CLOTH.mustard[2]); c.set(30, 44, CLOTH.mustard[0]); arm(c, x, 20, 21 + x.bob); },
  // memilah: tangan masuk-keluar keranjang di depan perut
  sort_0: (c, x) => { basket(c, x); arm(c, x, 19, 21 + x.bob); },
  sort_1: (c, x) => { basket(c, x); arm(c, x, 21, 17 + x.bob); c.set(23, 16 + x.bob, AV.tomato); },
  // menjemur / mengibas kain
  dry_0: (c, x) => { cloth(c, x, 0); arm(c, x, 20, 16 + x.bob); },
  dry_1: (c, x) => { cloth(c, x, 1); arm(c, x, 20, 14 + x.bob); },
};
function basket(c, x) {
  const b = x.bob;
  c.rect(17, 23 + b, 11, 7, WOOD[2]); c.hline(17, 23 + b, 11, WOOD[3]); c.hline(17, 29 + b, 11, WOOD[1]);
  for (const xx of [19, 22, 25]) c.vline(xx, 24 + b, 5, WOOD[1]);
  c.hline(18, 22 + b, 9, R(AV.leaf, 2)); c.set(20, 21 + b, AV.tomato); c.set(24, 21 + b, AV.squash);
}
function cloth(c, x, k) {
  const b = x.bob, L = CLOTH.linen;
  const pts = k ? [[21, 13 + b], [29, 12 + b], [30, 24 + b], [22, 25 + b]] : [[21, 15 + b], [28, 16 + b], [28, 28 + b], [21, 27 + b]];
  c.poly(pts, L[1]);
  c.line(pts[0][0], pts[0][1], pts[3][0], pts[3][1], L[2]);
  c.line(pts[1][0], pts[1][1], pts[2][0], pts[2][1], L[0]);
}

/** Staf Pengingat Jurus + tudung (gaya 'hood' digambar di atas kepala 'bald'). */
function sageExtra(c, x, dir) {
  const b = x.bob, P = CLOTH.plum;
  // tudung
  c.poly([[10, 6 + b], [13, 2 + b], [19, 2 + b], [22, 6 + b], [22, 12 + b], [20, 12 + b], [20, 7 + b], [12, 7 + b], [12, 12 + b], [10, 12 + b]], P[1]);
  c.hline(13, 2 + b, 6, P[2]); c.vline(10, 6 + b, 6, P[2]); c.vline(22, 6 + b, 6, P[0]);
  if (dir === 'up') c.rect(12, 6 + b, 9, 7, P[1]);
  // janggut uban
  if (dir === 'down') { c.rect(14, 13 + b, 4, 3, H('#d9d2c4')); c.hline(15, 16 + b, 2, H('#c4bcae')); }
  // tongkat kayu bengkok
  const sx = dir === 'side' ? 22 : dir === 'up' ? 6 : 25;
  stick(c, sx, 6, sx, 45); c.rect(sx - 1, 4, 3, 3, WOOD[1]); c.set(sx + 2, 3, WOOD[2]);
  // gulungan di pinggang
  if (dir !== 'up') { c.rect(dir === 'side' ? 13 : 9, 27 + b, 5, 2, H('#e6dcc4')); c.hline(dir === 'side' ? 13 : 9, 28 + b, 5, H('#bfb39a')); }
}

/** Anak: kepala tetap (sedikit lebih kecil terasa karena badan pendek), badan+kaki dipadatkan 33 -> 21 baris. */
function childify(src) {
  const out = new Canvas(32, 48);
  const HEAD_END = 15, DROP = 11, BODY = [15, 47], ROWS = 21;
  for (let y = 0; y < HEAD_END; y++) for (let x = 0; x < 32; x++) if (src.alpha(x, y)) out.set(x, y + DROP, src.get(x, y));
  for (let j = 0; j < ROWS; j++) {
    const sy = Math.round(BODY[0] + (j * (BODY[1] - BODY[0] - 1)) / (ROWS - 1));
    for (let x = 0; x < 32; x++) if (src.alpha(x, sy)) out.set(x, HEAD_END + DROP + j, src.get(x, sy));
  }
  return out;
}

function frame(v, dir, state, i, act) {
  const opts = {};
  const base = v.style === 'hood' ? { ...v, style: 'bald' } : v;
  if (act) { opts.arm = false; opts.extra = (c, x) => ACT[act](c, x); }
  else if (v.style === 'hood') opts.extra = (c, x) => sageExtra(c, x, dir);
  else if (v.mark) opts.extra = (c, x) => gangMark(c, x, dir, v.mark);
  if (v.carry === 'staff') base.carry = 'none';
  const c = drawFrame(base, act ? 'side' : dir, act ? 'idle' : state, act ? 0 : i, opts);
  return v.child ? childify(c) : c;
}

export function residentFrames() {
  const out = [];
  const pivot = { x: 0.5, y: 47 / 48 };
  for (const v of RESIDENT_VARIANTS) {
    for (const dir of ['down', 'side', 'up']) {
      for (let i = 0; i < 2; i++) out.push({ name: `res_${v.id}_idle_${dir}_${i}`, c: frame(v, dir, 'idle', i), pivot });
      for (let i = 0; i < 4; i++) out.push({ name: `res_${v.id}_walk_${dir}_${i}`, c: frame(v, dir, 'walk', i), pivot });
    }
    for (const act of v.acts ?? []) out.push({ name: `res_${v.id}_${act}`, c: frame(v, 'side', 'idle', 0, act), pivot });
  }
  return out;
}
