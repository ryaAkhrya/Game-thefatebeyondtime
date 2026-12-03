/**
 * R5a (B9/K10) — key art Title Screen sebagai SATU adegan pixel art: senja di atas Aveloria dilihat dari bukit.
 * Semua lapisan dilukis pada resolusi art yang sama (tinggi ±256–270 px logis) lalu dibesarkan dengan kelipatan BULAT,
 * jadi kepadatan pikselnya sama dengan sprite eksplorasi (Yaric & Velthia memakai atlas Phase 10 di atas lapisan ini).
 * Palet terbatas + dither Bayer 4×4, noise ber-seed: hasil identik tiap sesi/screenshot. Tidak ada art eksternal baru.
 *
 * Modul ini murni (tanpa Phaser) supaya geometri komposisi bisa dites; TitleScene yang membuat tekstur & tween.
 */

export type RGB = readonly [number, number, number];
const hex = (c: string): RGB => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const pal = (...cs: string[]): RGB[] => cs.map(hex);

function hash2(ix: number, iy: number, seed: number): number {
  let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iy | 0, 668265263) ^ Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise1(x: number, seed: number): number {
  const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f);
  const a = hash2(i, 0, seed), b = hash2(i + 1, 0, seed);
  return a + (b - a) * s;
}
function fbm1(x: number, seed: number, oct = 4): number {
  let v = 0, amp = 0.5, fr = 1, n = 0;
  for (let i = 0; i < oct; i++) { v += amp * noise1(x * fr, seed + i * 31); n += amp; amp *= 0.5; fr *= 2; }
  return v / n;
}
function noise2(x: number, y: number, seed: number): number {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed), b = hash2(ix + 1, iy, seed), c = hash2(ix, iy + 1, seed), d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
function fbm2(x: number, y: number, seed: number, oct = 3): number {
  let v = 0, amp = 0.5, fr = 1, n = 0;
  for (let i = 0; i < oct; i++) { v += amp * noise2(x * fr, y * fr, seed + i * 17); n += amp; amp *= 0.5; fr *= 2; }
  return v / n;
}
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const bayer = (x: number, y: number): number => BAYER4[(y & 3) * 4 + (x & 3)]!;
const pick = (p: readonly RGB[], s: number, x: number, y: number): RGB => p[Math.max(0, Math.min(p.length - 1, Math.floor(s + bayer(x, y) - 0.5)))]!;
const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

// ------------------------------------------------------------------ palet senja

const SKY = pal('#0e0a16', '#140e1f', '#1a1229', '#221733', '#2d1b3c', '#3b2043', '#4d2646', '#632d48', '#7c3648', '#954447', '#ad5747', '#c26f4d', '#d58b59', '#e3a566');
const FAR = pal('#3f2744', '#4a2c4b', '#563250', '#653a55');
const FAR_RIM = hex('#9a5258');
const HILLS = pal('#2a1a33', '#30203a', '#372541');
const CITY = pal('#1b1324', '#21172b', '#281c33');
const CITY_RIM = pal('#7c3f4c', '#b4645a');
const WINDOW = pal('#f3cd7c', '#e0a557', '#b9773f');
const FOREST = pal('#120d19', '#181221', '#1f172a', '#272035', '#312840', '#3c304a', '#4a3a52');
const FOREST_LIT = hex('#6a4a58');
const GRASS = pal('#141a19', '#18211e', '#1d2923', '#233128', '#2b3a2d', '#354432');
const GRASS_RIM = pal('#5a5a3c', '#8a7048');
const ROCK = pal('#1d1720', '#261e2a', '#302635', '#3c3040');
const TREE = pal('#0b0810', '#100c16', '#16101d', '#1d1525');
const TREE_RIM = hex('#3e2a40');

// ------------------------------------------------------------------ geometri komposisi (pure, dites)

export interface TitleGeometry {
  aw: number; ah: number;
  horizon: number;
  sun: { x: number; y: number };
  city: { cx: number; base: number };
  /** Titik kaki dua tokoh (koordinat art). */
  yaric: { x: number; y: number };
  velthia: { x: number; y: number };
  /** Batas kanan bukit depan (setelahnya lembah). */
  hillEdge: number;
}

/** Ukuran art & skala bulat untuk kanvas perangkat. Tinggi art target 270 (1080p = 4×, 768p = 3× → 256). */
export function titleArtSize(pixelWidth: number, pixelHeight: number): { k: number; aw: number; ah: number } {
  const k = Math.max(1, Math.round(pixelHeight / 270));
  return { k, aw: Math.ceil(pixelWidth / k), ah: Math.ceil(pixelHeight / k) };
}

export function crestY(x: number, aw: number, ah: number): number {
  // Punggung bukit: naik pelan dari kiri ke pelataran tokoh, lalu tepi tebing jatuh ke lembah.
  const t = x / aw;
  const plateau = ah * 0.795;
  const rise = t < 0.3 ? (0.3 - t) * ah * 0.12 : 0;
  const bump = (fbm1(x / 23, 71) - 0.5) * 3;
  const edge = 0.5;
  if (t <= edge) return Math.round(plateau + rise + bump);
  const d = (t - edge) / 0.06; // jatuh curam selebar ±6% layar
  return Math.round(plateau + bump + Math.min(1, d) ** 1.6 * ah * 0.24);
}

export function titleGeometry(aw: number, ah: number): TitleGeometry {
  const horizon = Math.round(ah * 0.6);
  const yx = Math.round(aw * 0.3);
  const vx = yx + 21;
  return {
    aw, ah, horizon,
    sun: { x: Math.round(aw * 0.53), y: horizon - 2 },
    city: { cx: Math.round(aw * 0.53), base: Math.round(ah * 0.635) },
    yaric: { x: yx, y: crestY(yx, aw, ah) },
    velthia: { x: vx, y: crestY(vx, aw, ah) },
    hillEdge: Math.round(aw * 0.53),
  };
}

// ------------------------------------------------------------------ kanvas piksel

/** Buffer RGBA sederhana; dipindah ke kanvas lewat ImageData oleh pemanggil. */
export class PixelLayer {
  readonly data: Uint8ClampedArray;
  readonly w: number;
  readonly h: number;
  constructor(w: number, h: number) { this.w = w; this.h = h; this.data = new Uint8ClampedArray(w * h * 4); }
  set(x: number, y: number, c: RGB, a = 255): void {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    if (a >= 255) { this.data[i] = c[0]; this.data[i + 1] = c[1]; this.data[i + 2] = c[2]; this.data[i + 3] = 255; return; }
    const sa = a / 255, da = this.data[i + 3]! / 255, oa = sa + da * (1 - sa);
    if (oa <= 0) return;
    for (let k = 0; k < 3; k++) this.data[i + k] = Math.round((c[k]! * sa + this.data[i + k]! * da * (1 - sa)) / oa);
    this.data[i + 3] = Math.round(oa * 255);
  }
  rect(x: number, y: number, w: number, h: number, c: RGB): void { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.set(xx, yy, c); }
  opaque(x: number, y: number): boolean { return x >= 0 && y >= 0 && x < this.w && y < this.h && this.data[(y * this.w + x) * 4 + 3]! > 0; }
}

// ------------------------------------------------------------------ lapisan

/** Langit senja + bintang redup statis + cahaya matahari terbenam. */
export function paintSky(g: TitleGeometry): PixelLayer {
  const { aw, ah, horizon, sun } = g;
  const L = new PixelLayer(aw, ah);
  for (let y = 0; y < ah; y++) {
    const ty = clamp01(y / horizon);
    for (let x = 0; x < aw; x++) {
      const dx = (x - sun.x) / aw, dy = (y - sun.y) / ah;
      const glow = Math.exp(-(dx * dx * 9 + dy * dy * 26)) * 3.2;
      const s = ty ** 1.7 * (SKY.length - 3) + glow;
      L.set(x, y, pick(SKY, s, x, y));
    }
  }
  // bintang statis jarang di langit atas (yang berkedip ditambahkan scene sebagai objek)
  for (let i = 0; i < Math.round(aw * 0.16); i++) {
    const x = Math.floor(hash2(i, 1, 5) * aw), y = Math.floor(hash2(i, 2, 5) ** 1.6 * horizon * 0.55);
    L.set(x, y, hash2(i, 3, 5) > 0.7 ? hex('#8f7ea6') : hex('#5d4d72'));
  }
  return L;
}

/** Awan tipis memanjang, diterangi dari bawah (dua lapisan bergerak lambat). */
export function paintClouds(g: TitleGeometry, seed: number, y0: number, count: number): PixelLayer {
  const { aw, ah } = g;
  const W = aw * 2;
  const L = new PixelLayer(W, ah);
  const body = pal('#3a2140', '#4b2747', '#62304b');
  const lit = pal('#8a4450', '#b0605a', '#d08a66');
  for (let c = 0; c < count; c++) {
    const cx = hash2(c, 1, seed) * W, cy = y0 + (hash2(c, 2, seed) - 0.5) * ah * 0.12;
    const len = 50 + hash2(c, 3, seed) * 90, th = 3 + hash2(c, 4, seed) * 4;
    for (let x = Math.floor(cx - len / 2); x < cx + len / 2; x++) {
      const t = (x - (cx - len / 2)) / len;
      const prof = Math.sin(t * Math.PI) ** 0.7 * (0.7 + fbm1(x / 9, seed + c) * 0.6);
      const top = Math.round(cy - th * prof), bot = Math.round(cy + th * 0.4 * prof);
      for (let y = top; y <= bot; y++) {
        const fromBottom = (bot - y) / Math.max(1, bot - top);
        const xx = ((x % W) + W) % W;
        if (fromBottom < 0.35) L.set(xx, y, pick(lit, (1 - fromBottom / 0.35) * 2.2, xx, y));
        else L.set(xx, y, pick(body, (1 - fromBottom) * 2.4, xx, y));
      }
    }
  }
  return L;
}

/** Pegunungan jauh + bukit tengah (diterangi cahaya senja di punggungnya). */
export function paintMountains(g: TitleGeometry): PixelLayer {
  const { aw, ah, horizon, sun } = g;
  const L = new PixelLayer(aw, ah);
  for (let x = 0; x < aw; x++) {
    const peak = Math.exp(-((((x / aw) - 0.22) / 0.09) ** 2)) * 0.07 + Math.exp(-((((x / aw) - 0.86) / 0.07) ** 2)) * 0.06;
    const ridge = Math.round(horizon - ah * (0.05 + fbm1(x / 38, 13) * 0.07 + peak));
    const near = Math.max(0, 1 - Math.abs(x - sun.x) / (aw * 0.35));
    for (let y = ridge; y < ah; y++) {
      const d = y - ridge;
      if (d === 0 || (d === 1 && hash2(x, y, 3) < near)) { L.set(x, y, near > 0.15 ? FAR_RIM : FAR[3]!); continue; }
      L.set(x, y, pick(FAR, 3 - Math.min(3, d / 9) + near * 0.8, x, y));
    }
    const hill = Math.round(horizon + ah * 0.012 - fbm1(x / 26 + 40, 17) * ah * 0.035);
    for (let y = hill; y < ah; y++) L.set(x, y, pick(HILLS, 2 - Math.min(2, (y - hill) / 6), x, y));
  }
  return L;
}

/** Siluet Aveloria (tembok, rumah, menara lonceng, istana) dengan tepi diterangi matahari di belakangnya. */
export function paintCity(g: TitleGeometry): { layer: PixelLayer; windows: { x: number; y: number }[] } {
  const { aw, ah, city } = g;
  const L = new PixelLayer(aw, ah);
  const windows: { x: number; y: number }[] = [];
  const { cx, base } = city;
  const fill = (x: number, y: number, w: number, h: number, tone = 1): void => L.rect(x, y, w, h, CITY[tone]!);
  const roof = (x: number, y: number, w: number, h: number): void => {
    for (let i = 0; i < h; i++) { const inset = Math.round(((h - 1 - i) / h) * (w / 2)); fill(x + inset, y - h + i, Math.max(1, w - inset * 2), 1, 0); }
    fill(x + Math.floor(w / 2), y - h - 1, 1, 1, 0);
  };
  // rumah-rumah di balik tembok
  for (let i = 0; i < 22; i++) {
    const hx = Math.round(cx - 66 + hash2(i, 1, 9) * 128), hw = 5 + Math.round(hash2(i, 2, 9) * 6), hh = 5 + Math.round(hash2(i, 3, 9) * 8);
    fill(hx, base - 8 - hh, hw, hh, 1); roof(hx - 1, base - 8 - hh, hw + 2, 3 + Math.round(hash2(i, 4, 9) * 2));
    if (hash2(i, 5, 9) > 0.45) windows.push({ x: hx + 1 + Math.floor(hash2(i, 6, 9) * (hw - 2)), y: base - 8 - hh + 2 + Math.floor(hash2(i, 7, 9) * Math.max(1, hh - 4)) });
  }
  // tembok kota + menara sudut
  fill(cx - 72, base - 9, 144, 10, 2);
  for (let x = cx - 72; x < cx + 72; x += 4) fill(x, base - 11, 2, 2, 2);
  for (const tx of [cx - 76, cx - 26, cx + 22, cx + 70]) { fill(tx, base - 17, 7, 18, 2); for (let x = tx; x < tx + 7; x += 2) fill(x, base - 19, 1, 2, 2); windows.push({ x: tx + 3, y: base - 13 }); }
  // menara lonceng (kiri)
  const bx = cx - 40;
  fill(bx, base - 44, 7, 36, 1); roof(bx - 1, base - 44, 9, 10);
  windows.push({ x: bx + 3, y: base - 40 }, { x: bx + 3, y: base - 39 });
  // istana: badan + dua menara + puncak tengah
  const px = cx + 2;
  fill(px - 14, base - 30, 30, 22, 1);
  for (const tx of [px - 18, px + 14]) { fill(tx, base - 40, 6, 32, 0); roof(tx - 1, base - 40, 8, 9); windows.push({ x: tx + 2, y: base - 33 }); }
  fill(px - 1, base - 50, 5, 20, 0); roof(px - 2, base - 50, 7, 12);
  for (let i = 0; i < 4; i++) windows.push({ x: px - 10 + i * 6, y: base - 22 });
  // tepi terang: piksel paling atas tiap kolom bangunan mendapat cahaya senja
  for (let x = cx - 80; x < cx + 80; x++) {
    let first = -1;
    for (let y = base - 66; y < base; y++) if (L.opaque(x, y)) { first = y; break; }
    if (first < 0) continue;
    const toward = Math.max(0, 1 - Math.abs(x - g.sun.x) / 80);
    L.set(x, first, CITY_RIM[toward > 0.45 ? 1 : 0]!);
  }
  // jendela digambar di lapisan sama (kedipnya ditangani scene dengan objek kecil)
  for (const w of windows) L.set(w.x, w.y, WINDOW[1]!);
  void ah;
  return { layer: L, windows };
}

/** Hutan lembah: tajuk pohon membulat bertumpuk, tiap tajuk diterangi langit dari atas, makin gelap ke bawah. */
export function paintForest(g: TitleGeometry): PixelLayer {
  const { aw, ah } = g;
  const L = new PixelLayer(aw, ah);
  const top0 = ah * 0.655;
  const depth = new Float32Array(aw * ah).fill(-1);
  // tiga baris tajuk: belakang (kecil, terang) -> depan (besar, gelap)
  for (let row = 0; row < 3; row++) {
    const step = 6 + row * 3, rBase = 3.5 + row * 2.2, yOff = row * ah * 0.035;
    for (let i = -1; i < Math.ceil(aw / step) + 2; i++) {
      const cx = i * step + (hash2(i, row, 21) - 0.5) * step * 0.8;
      const r = rBase + hash2(i, row + 5, 21) * rBase * 0.8;
      const cy = top0 + yOff + fbm1(i / 5 + row * 7, 23) * ah * 0.04 + r;
      for (let y = Math.floor(cy - r); y < ah; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        if (x < 0 || x >= aw || y < 0) continue;
        const dx = x - cx, dy = y - cy;
        if (dy < 0 && dx * dx + dy * dy > r * r) continue;
        if (dy >= 0 && Math.abs(dx) > r) continue;
        // nilai terang: puncak tajuk paling terang, baris belakang lebih terang (jarak atmosferik)
        const lit = dy < 0 ? -dy / r : 0;
        const v = 2.6 - row * 0.9 + lit * 2.2 - Math.max(0, dy) / 5 - (dx > r * 0.45 ? 0.6 : 0);
        depth[y * aw + x] = v;
      }
    }
  }
  for (let y = 0; y < ah; y++) for (let x = 0; x < aw; x++) {
    const v = depth[y * aw + x]!;
    if (v === -1) continue;
    const above = y > 0 ? depth[(y - 1) * aw + x]! : -1;
    if (above === -1 && hash2(x, y, 25) < 0.7) { L.set(x, y, FOREST_LIT); continue; }
    L.set(x, y, pick(FOREST, v - ((y - top0) / (ah * 0.3)) * 1.5, x, y));
  }
  return L;
}

/** Kabut lembah: pita lavender transparan ber-dither (lapisan terpisah agar bisa melayang). */
export function paintMist(g: TitleGeometry): PixelLayer {
  const { aw, ah } = g;
  const W = aw * 2;
  const L = new PixelLayer(W, ah);
  const c = hex('#8a6f96');
  const y0 = Math.round(ah * 0.7);
  for (let y = y0 - 10; y < y0 + 12; y++) for (let x = 0; x < W; x++) {
    const v = Math.exp(-(((y - y0) / 7) ** 2)) * (0.45 + fbm1(x / 30, 41) * 0.75);
    if (v > 0.25 + bayer(x, y) * 1.1) L.set(x, y, c, 48);
  }
  return L;
}

/** Bukit depan dengan rumput, tepi tebing berbatu, dan pohon pembingkai di kiri. */
export function paintForeground(g: TitleGeometry): PixelLayer {
  const { aw, ah, sun } = g;
  const L = new PixelLayer(aw, ah);
  // pita tanah bawah sepanjang layar (lantai depan yang gelap) supaya menu kanan tetap berpijak pada komposisi
  const floorTop = (x: number): number => Math.round(ah * 0.94 + (fbm1(x / 17, 51) - 0.5) * 4);
  for (let x = 0; x < aw; x++) {
    const crest = crestY(x, aw, ah);
    const top = Math.min(crest, floorTop(x));
    const cliff = x / aw > 0.5 && crest > ah * 0.81;
    for (let y = top; y < ah; y++) {
      const d = y - top;
      if (cliff && y < floorTop(x) && x / aw < 0.58) {
        // dinding tebing: batu berlapis dengan retak
        const crack = hash2(Math.floor(x / 3), Math.floor(y / 5), 61) > 0.82;
        L.set(x, y, crack ? ROCK[0]! : pick(ROCK, 3 - d / 10 - (x / aw - 0.5) * 12, x, y));
        continue;
      }
      if (d === 0) { L.set(x, y, GRASS_RIM[Math.abs(x - sun.x) < aw * 0.4 && x / aw < 0.52 ? 1 : 0]!); continue; }
      L.set(x, y, pick(GRASS, 5 - Math.min(5, d / 3.2), x, y));
    }
    // helai rumput di punggung bukit
    if (hash2(x, 7, 53) > 0.55 && x / aw < 0.52) {
      const h = 1 + Math.floor(hash2(x, 8, 53) * 3);
      for (let i = 1; i <= h; i++) L.set(x, top - i, i === h ? GRASS_RIM[0]! : GRASS[3]!);
    }
  }
  // batu kecil di pelataran
  for (const [rx, rw] of [[0.2, 6], [0.43, 4], [0.47, 7]] as const) {
    const x0 = Math.round(aw * rx), y0 = crestY(x0, aw, ah);
    for (let i = 0; i < rw; i++) { const hh = Math.round(Math.sin((i + 0.5) / rw * Math.PI) * (rw / 2.4)); for (let j = 0; j <= hh; j++) L.set(x0 + i, y0 - j + 1, j === hh ? ROCK[3]! : ROCK[1]!); }
  }
  // pohon pembingkai di kiri: batang + tajuk menggantung di pojok kiri atas
  const tx = Math.round(aw * 0.07);
  for (let y = Math.round(ah * 0.16); y < crestY(tx, aw, ah) + 2; y++) {
    const w = 4 + Math.round(Math.max(0, (y - ah * 0.5) / 8));
    const bend = Math.round(Math.sin(y / (ah * 0.2)) * 2);
    for (let x = tx - w + bend; x <= tx + w + bend; x++) L.set(x, y, x === tx + w + bend ? TREE_RIM : pick(TREE, 1.5 + (x - tx - bend) / w, x, y));
  }
  // tajuk: gabungan elips besar dipotong noise kasar -> gumpalan daun bersih (dua nada), tepi kanan luar diterangi senja
  const blobs = [[tx - 6, ah * 0.05, 58, 34], [tx + 30, ah * 0.1, 42, 24], [tx - 22, ah * 0.19, 30, 17], [tx + 12, ah * 0.21, 30, 15], [tx + 62, ah * 0.02, 30, 14]] as const;
  const CW = Math.ceil(aw * 0.32), CH = Math.ceil(ah * 0.38);
  const leaf = new Uint8Array(CW * CH);
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    let f = 0;
    for (const [bx, by, rx, ry] of blobs) f = Math.max(f, 1 - (((x - bx) / rx) ** 2 + ((y - by) / ry) ** 2));
    if (f + (fbm2(x / 9, y / 9, 77) - 0.5) * 0.55 > 0.06) leaf[y * CW + x] = 1;
  }
  // hanya massa tajuk terbesar yang dipertahankan (tidak ada gumpalan daun melayang terpisah)
  const seen = new Uint8Array(CW * CH);
  const comps: number[][] = [];
  for (let i = 0; i < CW * CH; i++) {
    if (!leaf[i] || seen[i]) continue;
    const stack = [i], comp: number[] = []; seen[i] = 1;
    while (stack.length) {
      const j = stack.pop()!; comp.push(j);
      const jx = j % CW, jy = (j - jx) / CW;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const nx = jx + dx, ny = jy + dy, n = ny * CW + nx;
        if (nx >= 0 && ny >= 0 && nx < CW && ny < CH && leaf[n] && !seen[n]) { seen[n] = 1; stack.push(n); }
      }
    }
    comps.push(comp);
  }
  comps.sort((p, q) => q.length - p.length);
  for (const comp of comps.slice(1)) for (const j of comp) leaf[j] = 0;
  const on = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < CW && y < CH && leaf[y * CW + x] === 1;
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    if (!on(x, y)) continue;
    const outerRim = (!on(x + 1, y) || !on(x + 1, y + 1)) && x > tx && fbm2(x / 5, y / 5, 85) > 0.35;
    const clump = fbm2(x / 6, y / 6, 83) > 0.56;
    L.set(x, y, outerRim ? TREE_RIM : clump ? TREE[2]! : TREE[1]!);
  }
  return L;
}
