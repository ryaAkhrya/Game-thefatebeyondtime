import Phaser from 'phaser';

/**
 * R2b (permintaan GD "latar battle dipoles matang"): memoles DUA panggung battle yang sudah ada (hutan & Benteng)
 * tanpa art karakter baru dan tanpa latar per area (itu jatah R2c). Semua lapisan digambar prosedural pada resolusi
 * PANGGUNG (piksel logis, kamera zoom bulat) dengan palet terbatas + dither Bayer agar tetap terbaca sebagai pixel art,
 * dan memakai ulang atlas props lingkungan yang sudah ada. Noise ber-seed: tampilan identik di tiap sesi/screenshot.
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

// ------------------------------------------------------------------ panggung hutan

const FOREST = {
  sky: pal('#0b160f', '#0f1d15', '#14261b', '#1a3022', '#213a2a', '#294533', '#33523d', '#3e5f48'),
  farLine: pal('#22392b', '#284232', '#2f4c39'),
  nearLine: pal('#132419', '#172b1e', '#1c3324'),
  canopy: pal('#060d09', '#0a140e', '#0f1d15'),
  grass: pal('#132419', '#16291d', '#1b3425', '#244330', '#2d543a', '#38653d', '#467a44', '#58904f'),
  dirt: pal('#3a2a22', '#45322a', '#5f4634', '#6d523a', '#7a5d40', '#8a6a48', '#957650'),
  pebble: pal('#5c6870', '#8a959c'),
  blade: pal('#467a44', '#5b9048', '#72a85c'),
} as const;

/** Garis lantai hutan (pecahan tinggi panggung). Batang pohon tengah berpijak antara FLOOR dan ±0.52. */
const FLOOR = 0.40;
/** Lahan tanah tempat para petarung berdiri (kaki di 0.56–0.70). */
const CLEARING = { cx: 0.54, cy: 0.66, rx: 0.52, ry: 0.13 } as const;

export function paintForestStage(scene: Phaser.Scene, view: StageView, add: StageAdd, opts: StageOpts = {}): void {
  const seed = 2111;
  // 1. Langit/kanopi + dua barisan siluet pohon jauh + kanopi gantung di tepi atas
  layer(scene, add, view, -9, (ctx, w, h) => {
    const floorY = Math.round(h * FLOOR);
    const farTop: number[] = [], nearTop: number[] = [], hang: number[] = [];
    for (let x = 0; x < w; x++) {
      farTop[x] = floorY - h * (0.17 + 0.11 * fbm(x / 34, 0.5, seed + 1)) - 5 * valueNoise(x / 4.5, 2, seed + 2);
      nearTop[x] = floorY - h * (0.07 + 0.10 * fbm(x / 19 + 40, 1.5, seed + 3)) - 4 * valueNoise(x / 3.5, 4, seed + 4);
      hang[x] = h * (0.03 + 0.075 * fbm(x / 21, 3.5, seed + 5)) + 4 * valueNoise(x / 3, 6, seed + 6);
    }
    pixels(ctx, w, h, 0, floorY + 8, (x, y) => {
      if (y < hang[x]!) return pick(FOREST.canopy, (y / hang[x]!) * 3, x, y);
      if (y >= nearTop[x]!) {
        const trunk = (x % 41 < 3 || (x + 17) % 59 < 2) && y > nearTop[x]! + 8;
        if (trunk) return FOREST.nearLine[0]!;
        return pick(FOREST.nearLine, y - nearTop[x]! < 2 ? 2.6 : 1 + fbm(x / 6, y / 6, seed + 7) * 1.4, x, y);
      }
      if (y >= farTop[x]!) return pick(FOREST.farLine, y - farTop[x]! < 2 ? 2.7 : 0.6 + fbm(x / 7, y / 7, seed + 8) * 1.6, x, y);
      const t = clamp01(y / floorY);
      return pick(FOREST.sky, Math.pow(t, 1.35) * (FOREST.sky.length - 1) + 0.5, x, y);
    });
  });

  // 2. Lantai hutan bertekstur: rumput berbintik (lebih gelap di bawah kanopi) + lahan tanah tempat petarung berdiri
  layer(scene, add, view, -8, (ctx, w, h) => {
    const floorY = Math.round(h * FLOOR);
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
        if (e < 0.8 && pebbleAt(x, y)) return FOREST.pebble[hash2(x >> 1, y, seed + 17) < 0.35 ? 1 : 0]!;
        if (e < 0.8 && pebbleAt(x, y - 1)) return FOREST.dirt[1]!;
        if (e > 0.9 && h1 < 0.08) return FOREST.blade[0]!;
        return pick(FOREST.dirt, s, x, y);
      }
      const n = fbm(u, v, seed + 14);
      const backShade = clamp01(1 - yy / (h * 0.12));
      let s = 1.6 + n * 3.4 + clamp01(1.5 - e) * 1.4 - backShade * 1.9 + depth * 0.4;
      if (e < 1.12) s -= 0.6; // bayangan rumput di tepi lahan
      if (h1 < 0.012 + depth * 0.012) return FOREST.blade[h1 < 0.004 ? 2 : 1]!;
      if (hash2(x, y + 1, seed + 15) < 0.010) s += 1.2; // ujung daun tersorot
      return pick(FOREST.grass, s, x, y);
    });
  });

  // 3. Kabut cakrawala (menyatukan pangkal pohon jauh dengan lantai)
  layer(scene, add, view, -7.5, (ctx, w, h) => {
    const fy = h * FLOOR;
    const g = ctx.createLinearGradient(0, fy - h * 0.16, 0, fy + h * 0.07);
    g.addColorStop(0, 'rgba(93,125,104,0)');
    g.addColorStop(0.68, 'rgba(93,125,104,0.30)');
    g.addColorStop(1, 'rgba(93,125,104,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, fy - h * 0.16, w, h * 0.23);
  });

  // 4. Pohon tengah dari atlas hutan yang sudah ada (bervariasi) + semak/pakis di pangkalnya
  const props = 'forest1_props';
  const { w, h } = view;
  if (scene.textures.exists(props)) {
    const tex = scene.textures.get(props);
    const put = (frame: string, fx: number, fy: number, depth: number, flip = false): void => {
      if (!tex.has(frame)) return;
      add(scene.add.image(Math.round(fx * w), Math.round(fy * h), props, frame).setOrigin(0.5, 1).setDepth(depth).setFlipX(flip));
    };
    const trees: [string, number, number, boolean][] = [
      ['tree_twin', 0.03, 0.52, false], ['tree_a', 0.15, 0.43, false], ['tree_pine', 0.255, 0.415, false], ['tree_c', 0.37, 0.46, true],
      ['tree_a', 0.57, 0.42, true], ['tree_fir', 0.685, 0.415, false], ['tree_b', 0.925, 0.445, false], ['tree_twin', 0.99, 0.52, true],
    ];
    for (const [frame, fx, fy, flip] of trees) put(frame, fx, fy, -7, flip);
    // semak di pangkal pohon (menutup akar yang "melayang")
    for (const [frame, fx, fy, flip] of [
      ['bush', 0.08, 0.535, false], ['bush_hedge', 0.21, 0.455, false], ['fern', 0.43, 0.47, true], ['bush_berry', 0.62, 0.445, false],
      ['bush', 0.79, 0.47, true], ['fern_b', 0.935, 0.535, false], ['bush_hedge', 0.5, 0.425, true],
    ] as const) put(frame, fx, fy, -6, flip);
    // Detail lantai hanya di zona aman: tepi kiri/kanan & celah tengah antara musuh (x 0.15–0.36) dan party (x 0.70–0.92),
    // supaya tidak ada prop yang tampak "menempel" di kepala petarung.
    for (const [frame, fx, fy, flip] of [
      ['rock_l', 0.045, 0.70, false], ['tuft_a', 0.11, 0.62, false], ['mushrooms', 0.415, 0.50, false], ['flowers_v', 0.47, 0.53, false],
      ['tuft_b', 0.6, 0.545, true], ['rock_s', 0.565, 0.495, false], ['flowers', 0.965, 0.70, true], ['fern', 0.995, 0.64, true],
      ['mushrooms_b', 0.635, 0.475, false], ['tuft_a', 0.52, 0.78, false],
    ] as const) put(frame, fx, fy, -3, flip);
  }

  // 5. Berkas cahaya miring dari celah kanopi (ADD, bernapas pelan)
  const shafts = layer(scene, add, view, -6.5, (ctx, w2, h2) => {
    for (const [x0, wTop, wBot, slant, a] of [[0.30, 0.035, 0.10, 0.13, 0.11], [0.50, 0.025, 0.075, 0.12, 0.08], [0.66, 0.04, 0.11, 0.14, 0.10]] as const) {
      const g = ctx.createLinearGradient(0, 0, 0, h2 * 0.74);
      g.addColorStop(0, `rgba(222,238,168,${a})`);
      g.addColorStop(0.6, `rgba(222,238,168,${a * 0.55})`);
      g.addColorStop(1, 'rgba(222,238,168,0)');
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

  // 6. Kunang-kunang/serbuk cahaya halus (piksel tunggal, melayang pelan)
  fireflies(scene, add, view, seed, opts, 0xd8e89a, 14);

  // 7. Vinyet lembut
  vignette(scene, add, view, '6,12,9', 0.5);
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

// ------------------------------------------------------------------ panggung Benteng (Bab IV)

const FORT = {
  brick: pal('#140f19', '#1a1421', '#211a2a', '#29212f', '#30273a', '#3a2f44'),
  mortar: hex('#0e0a12'),
  trim: pal('#1d1724', '#2a2232', '#3b3145', '#4b3f55'),
  stone: pal('#2e2824', '#3a332f', '#463d37', '#554a42', '#62564c', '#6f6358'),
  seam: hex('#231d1a'),
} as const;

export function paintFortressStage(scene: Phaser.Scene, view: StageView, add: StageAdd, opts: StageOpts = {}): void {
  const seed = 4409;
  const wallBottom = 0.49;
  // 1. Dinding bata gelap: gradasi turun dari atas, bata bervariasi, kilap tipis di tepi atas tiap bata, list bawah
  layer(scene, add, view, -9, (ctx, w, h) => {
    const by = Math.round(h * wallBottom);
    const trimTop = by - Math.round(h * 0.045);
    const BH = 10, BW = 24;
    pixels(ctx, w, h, 0, by + 2, (x, y) => {
      if (y >= trimTop) {
        const ty = y - trimTop;
        if (ty === 0) return FORT.trim[3]!;
        if (ty === 1) return FORT.trim[2]!;
        return pick(FORT.trim, 1.4 + fbm(x / 8, y / 3, seed + 1) * 1.2 - (ty / (by - trimTop)) * 0.8, x, y);
      }
      const row = Math.floor(y / BH);
      const off = row % 2 ? BW / 2 : 0;
      const col = Math.floor((x + off) / BW);
      const ly = y - row * BH, lx = (x + off) - col * BW;
      if (ly === BH - 1 || lx === BW - 1) return FORT.mortar;
      const t = clamp01(y / trimTop);
      let s = 0.6 + t * 2.6 + (hash2(col, row, seed + 2) - 0.5) * 1.4 + (fbm(x / 5, y / 5, seed + 3) - 0.5) * 1.2;
      if (ly === 0) s += 1.1;
      if (lx === 0) s += 0.5;
      if (hash2(x, y, seed + 4) < 0.006) s -= 2;
      return pick(FORT.brick, s, x, y);
    });
  });

  // 2. Lantai batu ubin berperspektif: baris makin renggang ke depan, sambungan vertikal menyatu ke titik hilang
  layer(scene, add, view, -8, (ctx, w, h) => {
    const fy = Math.round(h * wallBottom);
    const rows: number[] = [0];
    for (let k = 1, y = 0, step = 4; y < h; k++) { y += step; rows.push(Math.round(y)); step *= 1.33; }
    pixels(ctx, w, h, fy, h, (x, y) => {
      const yy = y - fy;
      let r = 0;
      while (r + 1 < rows.length && rows[r + 1]! <= yy) r++;
      if (rows[r] === yy && r > 0) return FORT.seam;
      const d = yy / Math.max(1, h - fy);
      const cu = (x - w / 2) / ((0.32 + 0.68 * d) * 34) + (r % 2) * 0.5;
      const ci = Math.floor(cu);
      const fx = cu - ci;
      const seamW = 1 / ((0.32 + 0.68 * d) * 34);
      if (fx < seamW) return FORT.seam;
      let s = 1.2 + (hash2(ci, r, seed + 5) - 0.5) * 1.6 + (fbm(x / 6, y / 4, seed + 6) - 0.5) * 1.4 + d * 1.3;
      if (yy === rows[r]! + 1) s += 1.0;
      if (hash2(x, y, seed + 7) < 0.006) s -= 1.8;
      return pick(FORT.stone, s, x, y);
    });
    // bayangan kontak dinding-lantai
    const g = ctx.createLinearGradient(0, fy, 0, fy + h * 0.06);
    g.addColorStop(0, 'rgba(14,10,18,0.55)');
    g.addColorStop(1, 'rgba(14,10,18,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, fy, w, h * 0.06);
  });

  // 3. Cahaya hangat anglo di dinding & genangan cahaya di lantai (ADD, berdenyut)
  const glow = layer(scene, add, view, -5.5, (ctx, w, h) => {
    for (const fx of [0.17, 0.46, 0.8]) {
      const gx = w * fx, gy = h * 0.40;
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, h * 0.22);
      g.addColorStop(0, 'rgba(240,150,70,0.22)');
      g.addColorStop(1, 'rgba(240,150,70,0)');
      ctx.fillStyle = g;
      ctx.fillRect(gx - h * 0.22, gy - h * 0.22, h * 0.44, h * 0.44);
      const p = ctx.createRadialGradient(gx, h * 0.53, 0, gx, h * 0.53, h * 0.12);
      p.addColorStop(0, 'rgba(240,160,80,0.14)');
      p.addColorStop(1, 'rgba(240,160,80,0)');
      ctx.fillStyle = p;
      ctx.fillRect(gx - h * 0.12, h * 0.41, h * 0.24, h * 0.24);
    }
  }).setBlendMode(Phaser.BlendModes.ADD);
  if (!opts.reducedMotion) scene.tweens.add({ targets: glow, alpha: 0.7, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

  // 4. Debu melayang + vinyet ungu
  fireflies(scene, add, view, seed, opts, 0xe8c79a, 10);
  vignette(scene, add, view, '10,6,14', 0.55);
}
