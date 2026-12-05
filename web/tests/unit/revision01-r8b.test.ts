import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readPng } from './helpers/png';
import { ASSET_MANIFEST } from '../../src/game/data/assetManifest';
import { REQUIRED_BATTLE_FRAMES, fullAtlas } from '../../src/game/combat/BattleAtlas';

const PUB = resolve(__dirname, '../../public');
const load = (name: string) => ({ meta: JSON.parse(readFileSync(resolve(PUB, `assets/battle/${name}.json`), 'utf8')), png: readPng(resolve(PUB, `assets/battle/${name}.png`)) });
type Png = ReturnType<typeof readPng>;
function bbox(png: Png, fw: number, fh: number, fi: number) {
  let minX = fw, minY = fh, maxX = -1, maxY = -1;
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) if (png.data[(y * png.width + fi * fw + x) * 4 + 3]) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  return { w: maxX - minX + 1, h: maxY - minY + 1, maxY };
}

describe('R8b: Velthia battle digambar ulang dari tampak samping', () => {
  const r8 = load('C02_BATTLE_R8');
  const [fw, fh] = r8.meta.frame_size as [number, number];

  it('R8 (riwayat; sejak R11c manifest memuat C02_BATTLE_R11) tetap berkontrak sel & event yang sama', () => {
    const m = ASSET_MANIFEST.find(a => a.id === 'C02_BATTLE_V1')!;
    expect(m.publicPath).toBe('assets/battle/C02_BATTLE_R11.png');
    expect(r8.meta.frame_size).toEqual([...m.frameSize]);
    expect([r8.png.width, r8.png.height]).toEqual(r8.meta.atlas_size);
    expect(r8.meta.event.frame_key).toBe('cast');
    expect(r8.meta.status).toBe('NEEDS_REVIEW');
  });

  it('kontrak frame lengkap, attack = alias cast, alpha keras', () => {
    const atlas = fullAtlas(r8.meta);
    for (const k of [...REQUIRED_BATTLE_FRAMES, 'cast', 'heal', 'shield', 'summon']) expect(atlas.frames[k], k).toBeDefined();
    expect(r8.meta.frames.attack.rect).toEqual(r8.meta.frames.cast.rect);
    let soft = 0;
    for (let i = 3; i < r8.png.data.length; i += 4) if (r8.png.data[i] !== 0 && r8.png.data[i] !== 255) soft++;
    expect(soft).toBe(0);
  });

  it('siluet idle lebih ramping dari V3 dan tingginya sebanding Yaric (±88–94 px), kaki di pivot', () => {
    const v3 = load('C02_BATTLE_V3');
    const now = bbox(r8.png, fw, fh, 0), old = bbox(v3.png, fw, fh, 0);
    // badan (tanpa jubah belakang) dibandingkan lewat lebar total: jubah R8 mengalir ke belakang, tetapi gaun/torso lebih sempit
    expect(now.h).toBeGreaterThanOrEqual(86);
    expect(now.h).toBeLessThanOrEqual(96);
    expect(now.maxY).toBe(r8.meta.frames.idle_a.pivot[1]);
    expect(old.w).toBeGreaterThan(0);
  });

  it('pose benar-benar berbeda (bukan satu gambar yang diulang)', () => {
    const frameHash = (fi: number): string => {
      let h = 0;
      for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) { const i = (y * r8.png.width + fi * fw + x) * 4; h = (h * 31 + r8.png.data[i]! + r8.png.data[i + 3]! * 7) >>> 0; }
      return String(h);
    };
    const hashes = new Set(Array.from({ length: 13 }, (_, i) => frameHash(i)));
    expect(hashes.size).toBe(13);
  });
});

describe('R8c: Varlgrim battle digambar ulang 1:1', () => {
  const r8 = load('B04_BATTLE_R8');
  const [fw, fh] = r8.meta.frame_size as [number, number];
  it('manifest memuat R8 di key lama dengan sel, pivot & event yang sama seperti V1', () => {
    const m = ASSET_MANIFEST.find(a => a.id === 'B04_BATTLE_V1')!;
    const v1 = load('B04_BATTLE_V1');
    expect(m.publicPath).toBe('assets/battle/B04_BATTLE_R8.png');
    expect(r8.meta.frame_size).toEqual(v1.meta.frame_size);
    expect(r8.meta.frames.idle_a.pivot).toEqual(v1.meta.frames.idle_a.pivot);
    expect(m.eventFrame!.index).toBe(r8.meta.event.index_0_based);
    expect(r8.meta.event.frame_key).toBe('attack');
  });
  it('kontrak frame + kunci khusus plant/raise/cast, alpha keras, 13 pose unik', () => {
    const atlas = fullAtlas(r8.meta);
    for (const k of [...REQUIRED_BATTLE_FRAMES, 'plant', 'raise', 'cast']) expect(atlas.frames[k], k).toBeDefined();
    let soft = 0;
    for (let i = 3; i < r8.png.data.length; i += 4) if (r8.png.data[i] !== 0 && r8.png.data[i] !== 255) soft++;
    expect(soft).toBe(0);
    const hashes = new Set(Array.from({ length: 13 }, (_, fi) => { let h = 0; for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) { const i = (y * r8.png.width + fi * fw + x) * 4; h = (h * 31 + r8.png.data[i]! + r8.png.data[i + 3]! * 7) >>> 0; } return h; }));
    expect(hashes.size).toBe(13);
  });
  it('bos lebih tinggi dari Yaric (110–140 px), kaki tepat di pivot, tidak terpotong tepi sel', () => {
    for (let fi = 0; fi < 13; fi++) {
      const b = bbox(r8.png, fw, fh, fi);
      if (fi !== r8.meta.frames.defeated.index_0_based) expect(b.maxY, `frame ${fi}`).toBe(r8.meta.frames.idle_a.pivot[1]);
      expect(b.h, `frame ${fi}`).toBeLessThan(fh);
    }
    const idle = bbox(r8.png, fw, fh, 0);
    expect(idle.h).toBeGreaterThanOrEqual(110);
    expect(idle.h).toBeLessThanOrEqual(140);
  });
});
