import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readPng } from './helpers/png';
import { ASSET_MANIFEST } from '../../src/game/data/assetManifest';
import { R5C_BATTLE_ASSETS } from '../../src/game/data/r5cAssets';
import { REQUIRED_BATTLE_FRAMES, expandFrames, fullAtlas, idleLoop, type BattleAtlas } from '../../src/game/combat/BattleAtlas';
import { PIXELFX_SHEETS } from '../../src/game/vfx/pixelFxSheets';
import { pixelFxDurationMs, pixelFxTravelMs } from '../../src/game/vfx/pixelFxTiming';
import { motionFor, isApproach } from '../../src/game/combat/motion';

const PUB = resolve(__dirname, '../../public');
type Meta = BattleAtlas & { atlas_size: [number, number]; status: string; facing: string };
const load = (name: string) => ({ meta: JSON.parse(readFileSync(resolve(PUB, `assets/battle/${name}.json`), 'utf8')) as Meta, png: readPng(resolve(PUB, `assets/battle/${name}.png`)) });

/** R11e: atlas boleh berbaris (lebar maks 4096 px): indeks byte piksel (x, y) di sel frame ke-fi, baris demi baris. */
function at(png: ReturnType<typeof readPng>, fw: number, fh: number, fi: number, x: number, y: number): number {
  const cols = Math.floor(png.width / fw);
  return ((Math.floor(fi / cols) * fh + y) * png.width + (fi % cols) * fw + x) * 4;
}
function bbox(png: ReturnType<typeof readPng>, fw: number, fh: number, fi: number) {
  let minY = fh, maxY = -1, minX = fw, maxX = -1;
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) if (png.data[at(png, fw, fh, fi, x, y) + 3]) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); minX = Math.min(minX, x); maxX = Math.max(maxX, x); }
  return { h: maxY - minY + 1, maxY, minX, maxX };
}

const ATLASES = [
  { name: 'B04_BATTLE_R11', heights: [96, 112] as const, extra: ['plant', 'raise', 'cast', 'special'] },
  { name: 'M07_BATTLE_R11', heights: [86, 97] as const, extra: ['cast', 'guard', 'special'] },
  { name: 'M08_BATTLE_R11', heights: [86, 97] as const, extra: ['cast', 'guard', 'special'] },
  { name: 'M09_BATTLE_R11', heights: [86, 97] as const, extra: ['cast', 'guard', 'special'] },
];

describe('R11d: Varlgrim + bandit dari paket sprite GD', () => {
  it('Varlgrim dimuat lewat key manifest lama (sel 192x128); bandit lewat key texture R5C lama dengan sel 152x100 — semua setinggi Yaric', () => {
    const v = ASSET_MANIFEST.find(a => a.id === 'B04_BATTLE_V1')!;
    const b04 = load('B04_BATTLE_R11');
    expect(v.publicPath).toBe('assets/battle/B04_BATTLE_R11.png');
    expect(v.frameCount).toBe((b04.meta as Meta & { frame_count: number }).frame_count);
    expect(v.atlasSize).toEqual(b04.meta.atlas_size);
    expect(v.eventFrame!.index).toBe(b04.meta.event.index_0_based);
    expect(v.frameSize).toEqual([192, 128]);
    expect(b04.meta.frame_size).toEqual([192, 128]);
    for (const id of ['M07', 'M08', 'M09']) {
      const a = R5C_BATTLE_ASSETS.find(x => x.key === `${id}_BATTLE_R5C`)!;
      expect(a.png).toBe(`assets/battle/${id}_BATTLE_R11.png`);
      expect(a.frame).toEqual([152, 100]);
      expect(load(`${id}_BATTLE_R11`).meta.frame_size).toEqual([152, 100]);
    }
  });

  for (const { name, heights, extra } of ATLASES) {
    describe(name, () => {
      const { meta, png } = load(name);
      const [fw, fh] = meta.frame_size;
      it('kontrak pose + sekuens lengkap, menghadap kanan, NEEDS_REVIEW, alpha keras', () => {
        const atlas = fullAtlas(meta);
        for (const k of [...REQUIRED_BATTLE_FRAMES, ...extra]) expect(atlas.frames[k], k).toBeDefined();
        for (const [k, s] of Object.entries(meta.sequences!)) for (const f of s.frames) expect(meta.frames[f], `${k}:${f}`).toBeDefined();
        expect(meta.facing).toBe('right');
        expect(meta.status).toBe('NEEDS_REVIEW');
        expect([png.width, png.height]).toEqual(meta.atlas_size);
        let soft = 0;
        for (let i = 3; i < png.data.length; i += 4) if (png.data[i] !== 0 && png.data[i] !== 255) soft++;
        expect(soft).toBe(0);
      });
      it('semua frame menapak tepat di pivot, tidak terpotong tepi sel, tinggi idle dalam rentang', () => {
        const n = (meta as Meta & { frame_count: number }).frame_count;
        for (let i = 0; i < n; i++) {
          const b = bbox(png, fw, fh, i);
          expect(b.maxY, `${name} frame ${i}`).toBe(meta.frames.idle_a!.pivot[1]);
          expect(b.minX, `${name} frame ${i} kiri`).toBeGreaterThan(0);
          expect(b.maxX, `${name} frame ${i} kanan`).toBeLessThan(fw - 1);
        }
        const idle = bbox(png, fw, fh, meta.frames.idle_a!.index_0_based);
        expect(idle.h).toBeGreaterThanOrEqual(heights[0]);
        expect(idle.h).toBeLessThanOrEqual(heights[1]);
      });
      it('napas idle 4 frame berbeda; serangan = animasi multi-frame dengan satu dampak', () => {
        const loop = idleLoop(meta);
        expect(loop).toHaveLength(4);
        expect(new Set(loop.map(f => meta.frames[f]!.index_0_based)).size).toBe(4);
        const atk = expandFrames(meta, ['attack']);
        expect(atk.length).toBeGreaterThanOrEqual(2);
        expect(atk.filter(s => s.mark)).toHaveLength(1);
      });
    });
  }

  it('Kepala Bandit pemanah menembak di tempat (tidak menerjang); bandit jarak dekat tetap menerjang', () => {
    expect(isApproach(motionFor('M09', 'attack'))).toBe(false);
    expect(isApproach(motionFor('M09', 'ayunan_lebar'))).toBe(false);
    expect(isApproach(motionFor('M07', 'attack'))).toBe(true);
    expect(isApproach(motionFor('M08', 'attack'))).toBe(true);
  });
});

describe('R11d fix: sprite paket GD tanpa latar/outline hitam', () => {
  // GD: tidak boleh ada bercak latar hitam atau outline hitam tebal. Patokan: porsi piksel sangat gelap tidak melebihi Yaric (+ sedikit
  // untuk bandit berpakaian gelap). Sebelum perbaikan: Varlgrim 34%, bandit 25-27%.
  const share = (name: string, frame: string): number => {
    const { meta, png } = load(name);
    const [fw, fh] = meta.frame_size, i = meta.frames[frame]!.index_0_based;
    let op = 0, dark = 0;
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
      const k = at(png, fw, fh, i, x, y);
      if (!png.data[k + 3]) continue;
      op++;
      if (0.299 * png.data[k]! + 0.587 * png.data[k + 1]! + 0.114 * png.data[k + 2]! < 22) dark++;
    }
    return dark / op;
  };
  // R11e: skala asli 1:1 (jernih) -> jubah/kain gelap asli utuh, jadi ukuran yang dijaga = tepi siluet hampir hitam (outline hitam)
  // dan bercak latar terjepit (porsi piksel hampir hitam keseluruhan dibatasi longgar).
  const edgeBlack = (name: string, frame: string): number => {
    const { meta, png } = load(name);
    const [fw, fh] = meta.frame_size, i = meta.frames[frame]!.index_0_based;
    const op = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < fw && y < fh && !!png.data[at(png, fw, fh, i, x, y) + 3];
    let edge = 0, black = 0;
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
      if (!op(x, y) || (op(x - 1, y) && op(x + 1, y) && op(x, y - 1) && op(x, y + 1))) continue;
      edge++;
      const k = at(png, fw, fh, i, x, y);
      if (0.299 * png.data[k]! + 0.587 * png.data[k + 1]! + 0.114 * png.data[k + 2]! < 14) black++;
    }
    return black / edge;
  };
  it('tepi siluet hampir tanpa outline hitam (<= 6%) dan porsi hampir hitam keseluruhan terbatas', () => {
    for (const n of ['B04_BATTLE_R11', 'M07_BATTLE_R11', 'M08_BATTLE_R11', 'M09_BATTLE_R11', 'C02_BATTLE_R11']) {
      expect(edgeBlack(n, 'idle_a'), n).toBeLessThanOrEqual(0.06);
      expect(share(n, 'idle_a'), n).toBeLessThanOrEqual(0.22);
    }
  });
});

describe('R11e fix: semua tekstur publik <= 4096 px (batas GPU umum; atlas Varlgrim 4608 px rusak di perangkat GD)', () => {
  it('tidak ada PNG publik yang lebar atau tingginya melebihi 4096 px', () => {
    const big: string[] = [];
    const walk = (dir: string): void => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const f = resolve(dir, e.name);
        if (e.isDirectory()) walk(f);
        else if (e.name.endsWith('.png')) {
          const b = readFileSync(f);
          const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
          if (w > 4096 || h > 4096) big.push(`${f} ${w}x${h}`);
        }
      }
    };
    walk(resolve(PUB, 'assets'));
    expect(big).toEqual([]);
  });
});

describe('R11d: efek battle skill pixelfx', () => {
  it('registry unik, tiap sheet ada di publik dengan grid frame yang cocok dan pivot di dalam frame', () => {
    expect(new Set(PIXELFX_SHEETS.map(s => s.id)).size).toBe(PIXELFX_SHEETS.length);
    for (const s of PIXELFX_SHEETS) {
      const file = resolve(PUB, s.png);
      expect(existsSync(file), s.id).toBe(true);
      const png = readPng(file);
      const [fw, fh] = s.frameSize;
      expect(png.width % fw, s.id).toBe(0);
      expect(png.height % fh, s.id).toBe(0);
      expect((png.width / fw) * (png.height / fh), s.id).toBeGreaterThanOrEqual(s.frames);
      expect(s.pivot[0] >= 0 && s.pivot[0] < fw && s.pivot[1] >= 0 && s.pivot[1] < fh, s.id).toBe(true);
      expect(s.fps).toBeGreaterThan(0);
      if (s.travel) expect(s.loop, `${s.id} proyektil harus loop`).toBe(true);
      const dur = pixelFxDurationMs(s.id as never);
      expect(dur, s.id).toBeGreaterThan(0);
      expect(dur, s.id).toBeLessThanOrEqual(4500);
    }
  });

  it('lama terbang proyektil sebanding jarak dan punya batas bawah', () => {
    expect(pixelFxTravelMs(0)).toBe(180);
    expect(pixelFxTravelMs(520, 520)).toBe(1000);
    expect(pixelFxTravelMs(1040, 520)).toBeGreaterThan(pixelFxTravelMs(520, 520));
  });
});
