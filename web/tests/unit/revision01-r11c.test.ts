import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readPng } from './helpers/png';
import { ASSET_MANIFEST } from '../../src/game/data/assetManifest';
import { REQUIRED_BATTLE_FRAMES, expandFrames, fullAtlas, idleLoop, type BattleAtlas } from '../../src/game/combat/BattleAtlas';

const PUB = resolve(__dirname, '../../public');
const meta = JSON.parse(readFileSync(resolve(PUB, 'assets/battle/C02_BATTLE_R11.json'), 'utf8')) as BattleAtlas & { atlas_size: [number, number]; status: string; facing: string };
const png = readPng(resolve(PUB, 'assets/battle/C02_BATTLE_R11.png'));
const [fw, fh] = meta.frame_size;
function bbox(fi: number) {
  let minX = fw, minY = fh, maxX = -1, maxY = -1;
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) if (png.data[(y * png.width + fi * fw + x) * 4 + 3]) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  return { w: maxX - minX + 1, h: maxY - minY + 1, maxY };
}

describe('R11c: Velthia battle dari paket sprite GD + animasi multi-frame', () => {
  it('manifest memuat R11 di key lama dengan sel, jumlah frame & event yang cocok', () => {
    const m = ASSET_MANIFEST.find(a => a.id === 'C02_BATTLE_V1')!;
    expect(m.publicPath).toBe('assets/battle/C02_BATTLE_R11.png');
    expect(meta.frame_size).toEqual([...m.frameSize]);
    expect([png.width, png.height]).toEqual(meta.atlas_size);
    expect(png.width / fw).toBe(m.frameCount);
    expect(m.eventFrame!.index).toBe(meta.event.index_0_based);
    expect(meta.event.frame_key).toBe('cast');
    expect(meta.status).toBe('NEEDS_REVIEW');
    expect(meta.facing).toBe('left');
  });

  it('kontrak pose lengkap + semua frame sekuens ada di atlas, alpha keras', () => {
    const atlas = fullAtlas(meta);
    for (const k of [...REQUIRED_BATTLE_FRAMES, 'cast', 'heal', 'shield', 'summon', 'special', 'victory']) expect(atlas.frames[k], k).toBeDefined();
    for (const [k, s] of Object.entries(meta.sequences!)) {
      expect(s.frames.length, k).toBeGreaterThan(0);
      for (const f of s.frames) expect(meta.frames[f], `${k}:${f}`).toBeDefined();
    }
    let soft = 0;
    for (let i = 3; i < png.data.length; i += 4) if (png.data[i] !== 0 && png.data[i] !== 255) soft++;
    expect(soft).toBe(0);
  });

  it('tinggi sedikit di bawah Yaric (R11d: 78–88 px, lajur belakang; GD: dulu kebesaran) & kaki di pivot di semua frame', () => {
    const idle = bbox(meta.frames.idle_a!.index_0_based);
    expect(idle.h).toBeGreaterThanOrEqual(78);
    expect(idle.h).toBeLessThanOrEqual(88);
    for (let i = 0; i < png.width / fw; i++) expect(bbox(i).maxY, `frame ${i}`).toBe(meta.frames.idle_a!.pivot[1]);
  });

  it('napas idle = 4 frame berbeda; sekuens memecah durasi kunci & menandai satu sub-frame dampak', () => {
    const loop = idleLoop(meta);
    expect(loop).toHaveLength(4);
    expect(new Set(loop.map(f => meta.frames[f]!.index_0_based)).size).toBe(4);
    const steps = expandFrames(meta, ['anticipation', 'cast']);
    const castSteps = steps.filter(s => s.key === 'cast');
    expect(castSteps.length).toBe(meta.sequences!.cast!.frames.length);
    expect(castSteps.filter(s => s.mark)).toHaveLength(1);
    expect(castSteps.reduce((a, s) => a + s.ms, 0)).toBeCloseTo(meta.frames.cast!.duration_ms, 5);
  });

  it('atlas tanpa sekuens tetap berperilaku lama (satu langkah per kunci, idle_a/idle_b)', () => {
    const plain: BattleAtlas = { frame_size: [8, 8], event: { frame_key: 'attack', index_0_based: 0 }, frames: {
      idle_a: { index_0_based: 0, rect: [0, 0, 8, 8], pivot: [4, 8], duration_ms: 500 },
      attack: { index_0_based: 1, rect: [8, 0, 8, 8], pivot: [4, 8], duration_ms: 200 } } };
    expect(expandFrames(plain, ['attack'])).toEqual([{ frame: 'attack', key: 'attack', ms: 200, mark: true }]);
    expect(idleLoop(plain)).toEqual(['idle_a', 'idle_b']);
  });
});
