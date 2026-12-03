import type Phaser from 'phaser';

/**
 * R3e: art naga "Sayap Senja" (DRAFT_IMPL, diganti art tangan di R5). Dirasterisasi dari bentuk sederhana ke grid piksel,
 * lalu diberi outline gelap 1 px dan bayangan/sorot berdasarkan tepi (cahaya dari kiri atas) — tanpa blur, tanpa skala.
 *  - `r3-dragon-sit`: duduk 3/4 menghadap kiri (96×80)
 *  - `r3-dragon-fly`: terbang, sayap terbentang (128×72)
 *  - `r3-dragon-shard`: pecahan retakan waktu di sayap (12×14)
 */
const PAL = {
  outline: '#1a1225', body: '#4b3566', bodyHi: '#6b4f8c', bodyLo: '#33244a',
  belly: '#d08a44', bellyHi: '#efb46a', membrane: '#c4733a', membraneLo: '#8f4a2a',
  horn: '#e9dcc0', eye: '#ffd76a', claw: '#e9dcc0',
} as const;
type Key = keyof typeof PAL;

class Grid {
  readonly px: (Key | null)[];
  constructor(readonly w: number, readonly h: number) { this.px = new Array(w * h).fill(null); }
  set(x: number, y: number, k: Key): void { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = k; }
  get(x: number, y: number): Key | null { return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.px[y * this.w + x]!; }
  ellipse(cx: number, cy: number, rx: number, ry: number, k: Key): void {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
      if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) this.set(x, y, k);
  }
  poly(pts: readonly (readonly [number, number])[], k: Key): void {
    const ys = pts.map(p => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const xs: number[] = [], sy = y + 0.5;
      pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]!; if ((a[1] <= sy && b[1] > sy) || (b[1] <= sy && a[1] > sy)) xs.push(a[0] + ((sy - a[1]) * (b[0] - a[0])) / (b[1] - a[1])); });
      xs.sort((p, q) => p - q);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.ceil(xs[i]! - 0.5); x <= Math.floor(xs[i + 1]! - 0.5); x++) this.set(x, y, k);
    }
  }
  /** Sorot di tepi kiri-atas, bayangan di tepi kanan-bawah (per warna dasar). */
  shade(): void {
    const copy = [...this.px];
    const at = (x: number, y: number): Key | null => (x < 0 || y < 0 || x >= this.w || y >= this.h ? null : copy[y * this.w + x]!);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const k = at(x, y);
      if (k === 'body') { if (at(x - 1, y - 1) !== 'body' && at(x - 1, y - 1) !== 'bodyHi') this.set(x, y, 'bodyHi'); else if (at(x + 1, y + 2) === null) this.set(x, y, 'bodyLo'); }
      if (k === 'belly' && at(x, y - 1) !== 'belly') this.set(x, y, 'bellyHi');
      if (k === 'membrane' && (at(x + 1, y + 1) === null || at(x, y + 2) === null)) this.set(x, y, 'membraneLo');
    }
  }
  outline(): void {
    const copy = [...this.px];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (copy[y * this.w + x]) continue;
      const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const xx = x + dx!, yy = y + dy!; return xx >= 0 && yy >= 0 && xx < this.w && yy < this.h && copy[yy * this.w + xx] && copy[yy * this.w + xx] !== 'outline'; });
      if (n) this.set(x, y, 'outline');
    }
  }
  toTexture(scene: Phaser.Scene, key: string): void {
    if (scene.textures.exists(key)) return;
    const t = scene.textures.createCanvas(key, this.w, this.h)!;
    const ctx = t.getContext();
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const k = this.px[y * this.w + x]; if (k) { ctx.fillStyle = PAL[k]; ctx.fillRect(x, y, 1, 1); } }
    t.refresh();
  }
}

function sitting(): Grid {
  const g = new Grid(96, 80);
  g.poly([[52, 54], [70, 50], [86, 58], [90, 70], [80, 74], [84, 66], [74, 60], [56, 62]], 'body'); // ekor melingkar
  g.poly([[44, 22], [70, 10], [86, 18], [78, 30], [70, 44], [52, 48]], 'membrane'); // sayap terlipat
  g.poly([[46, 24], [70, 12], [62, 26], [54, 46]], 'body'); // tulang sayap
  g.ellipse(48, 50, 19, 16, 'body'); // badan
  g.ellipse(42, 56, 11, 10, 'belly');
  g.poly([[30, 40], [40, 34], [44, 46], [34, 50]], 'body'); // leher
  g.ellipse(26, 30, 12, 10, 'body'); // kepala
  g.ellipse(15, 34, 8, 5, 'body'); // moncong
  g.poly([[30, 21], [36, 9], [38, 23]], 'horn'); g.poly([[24, 21], [26, 11], [31, 22]], 'horn');
  g.ellipse(36, 66, 6, 4, 'body'); g.ellipse(54, 67, 6, 4, 'body'); // kaki
  g.shade();
  g.set(21, 29, 'eye'); g.set(22, 29, 'eye'); g.set(10, 34, 'outline'); // mata & lubang hidung
  for (const x of [32, 34, 36, 50, 52, 54]) g.set(x, 70, 'claw');
  g.outline();
  return g;
}

function flying(): Grid {
  const g = new Grid(128, 72);
  g.poly([[60, 34], [30, 6], [4, 14], [18, 26], [6, 34], [28, 38], [50, 44]], 'membrane'); // sayap kiri
  g.poly([[68, 34], [98, 6], [124, 14], [110, 26], [122, 34], [100, 38], [78, 44]], 'membrane'); // sayap kanan
  g.poly([[60, 34], [30, 6], [36, 8], [58, 30]], 'body'); g.poly([[68, 34], [98, 6], [92, 8], [70, 30]], 'body');
  g.poly([[70, 44], [92, 52], [110, 64], [96, 60], [76, 54]], 'body'); // ekor
  g.ellipse(64, 42, 15, 10, 'body');
  g.ellipse(62, 46, 9, 5, 'belly');
  g.ellipse(46, 36, 9, 7, 'body'); g.ellipse(37, 38, 6, 4, 'body'); // kepala & moncong
  g.poly([[48, 29], [54, 20], [53, 31]], 'horn');
  g.shade(); g.set(42, 35, 'eye'); g.outline();
  return g;
}

function shard(): Grid {
  const g = new Grid(12, 14);
  g.poly([[6, 0], [11, 6], [7, 13], [1, 7]], 'bodyHi');
  g.poly([[6, 2], [9, 6], [6, 11], [3, 7]], 'horn');
  g.outline();
  return g;
}

export const DRAGON_TEX = { sit: 'r3-dragon-sit', fly: 'r3-dragon-fly', shard: 'r3-dragon-shard' } as const;
/** Pivot kaki (asal 0..1) untuk tekstur duduk. */
export const DRAGON_SIT_ORIGIN = { x: 0.5, y: 74 / 80 } as const;

export function ensureDragonTextures(scene: Phaser.Scene): void {
  sitting().toTexture(scene, DRAGON_TEX.sit);
  flying().toTexture(scene, DRAGON_TEX.fly);
  shard().toTexture(scene, DRAGON_TEX.shard);
}
