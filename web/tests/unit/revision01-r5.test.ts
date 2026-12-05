// Revisi 01 — R5a: Main Menu satu komposisi (B9/K10), lapangan & pohon Aveloria sebahasa hutan (B5), Velthia battle V2 (B7).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readPng } from './helpers/png';
import { ASSET_MANIFEST } from '../../src/game/data/assetManifest';
import { BATTLE_TEXTURE, fullAtlas, REQUIRED_BATTLE_FRAMES } from '../../src/game/combat/BattleAtlas';
import { crestY, paintCity, paintForeground, paintSky, titleArtSize, titleGeometry } from '../../src/game/scenes/titleArt';

const PUB = resolve(__dirname, '../../public');

describe('R5a B9 — key art Title', () => {
  it('skala art selalu bilangan bulat dan tinggi art ±256–270 di resolusi desktop umum', () => {
    for (const [w, h] of [[1920, 1080], [1366, 768], [1280, 720], [2560, 1440], [1600, 900]] as const) {
      const { k, aw, ah } = titleArtSize(w, h);
      expect(Number.isInteger(k)).toBe(true);
      expect(aw * k).toBeGreaterThanOrEqual(w);
      expect(ah * k).toBeGreaterThanOrEqual(h);
      expect(ah).toBeGreaterThanOrEqual(225);
      expect(ah).toBeLessThanOrEqual(300);
    }
    expect(titleArtSize(1920, 1080)).toEqual({ k: 4, aw: 480, ah: 270 });
  });

  it('dua tokoh berdiri di pelataran bukit kiri, berdampingan, di bawah kota, dan tidak di area menu kanan', () => {
    for (const [aw, ah] of [[480, 270], [456, 256], [427, 240]] as const) {
      const g = titleGeometry(aw, ah);
      expect(g.yaric.y).toBe(crestY(g.yaric.x, aw, ah));
      expect(g.velthia.y).toBe(crestY(g.velthia.x, aw, ah));
      expect(Math.abs(g.yaric.y - g.velthia.y)).toBeLessThanOrEqual(3);
      expect(g.velthia.x - g.yaric.x).toBeGreaterThanOrEqual(16); // tidak saling menumpuk (sprite 32 px, badan ±24)
      expect(g.velthia.x).toBeLessThan(g.hillEdge);
      expect(g.velthia.x / aw).toBeLessThan(0.45); // menu di x >= 660/960 = 0.69
      expect(g.city.base).toBeLessThan(g.yaric.y - 30);
      expect(g.city.cx / aw).toBeLessThan(0.62);
    }
  });

  it('lapisan dilukis penuh dengan alpha keras (pixel art, tanpa tepi lembut) dan deterministik', () => {
    const g = titleGeometry(240, 135);
    const sky = paintSky(g);
    for (let i = 3; i < sky.data.length; i += 4) expect(sky.data[i]).toBe(255);
    const fg = paintForeground(g);
    for (let i = 3; i < fg.data.length; i += 4) expect([0, 255]).toContain(fg.data[i]);
    expect(Buffer.from(paintForeground(g).data).equals(Buffer.from(fg.data))).toBe(true);
    const city = paintCity(titleGeometry(480, 270));
    expect(city.windows.length).toBeGreaterThan(10);
  });

  it('TitleScene tidak lagi memakai siluet crop referensi, busur, atau teks lime besar', () => {
    const src = readFileSync(resolve(__dirname, '../../src/game/scenes/TitleScene.ts'), 'utf8');
    expect(src).not.toMatch(/title_yaric|title_velthia|title_greatsword|paintArcs|drawArcs/);
    expect(src).not.toMatch(/'BEYOND TIME'[^\n]*bitterLime/);
    expect(src).toMatch(/battleFrame\(/);
  });
});

describe('R5b B7 — Velthia battle V3 berkepadatan piksel asli', () => {
  const meta = JSON.parse(readFileSync(resolve(PUB, 'assets/battle/C02_BATTLE_V3.json'), 'utf8'));
  const png = readPng(resolve(PUB, 'assets/battle/C02_BATTLE_V3.png'));
  const [fw, fh] = meta.frame_size as [number, number];
  const alpha = (x: number, y: number): number => png.data[(y * png.width + x) * 4 + 3]!;
  const bbox = (fi: number) => {
    let minX = fw, minY = fh, maxX = -1, maxY = -1;
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) if (alpha(fi * fw + x, y)) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
    return { minX, minY, maxX, maxY, h: maxY - minY + 1, w: maxX - minX + 1 };
  };

  it('V3 (riwayat R5b) berukuran sel sama dengan key manifest; sejak R11c manifest memuat C02_BATTLE_R11', () => {
    expect(BATTLE_TEXTURE.C02).toBe('C02_BATTLE_V1');
    const m = ASSET_MANIFEST.find(a => a.id === 'C02_BATTLE_V1')!;
    expect(m.publicPath).toBe('assets/battle/C02_BATTLE_R11.png');
    expect(meta.frame_size).toEqual([...m.frameSize]);
    // R11c: atlas aktif kini 32 frame (sekuens); V3 riwayat tetap 13 frame dengan sel yang sama
    expect([png.width, png.height]).toEqual(meta.atlas_size);
    expect(meta.status).toBe('NEEDS_REVIEW');
    expect(meta.notes).toMatch(/DRAFT/);
    expect(meta.event.frame_key).toBe(m.eventFrame!.name);
  });

  it('kontrak frame engine lengkap, attack = alias cast, alpha keras, palet tertutup', () => {
    const atlas = fullAtlas(meta);
    for (const k of REQUIRED_BATTLE_FRAMES) expect(atlas.frames[k], k).toBeDefined();
    for (const k of ['cast', 'heal', 'shield', 'summon']) expect(meta.frames[k], k).toBeDefined();
    expect(meta.frames.attack.rect).toEqual(meta.frames.cast.rect);
    const colors = new Set<number>();
    let softAlpha = 0; // R6: hitung dulu lalu satu assert (expect per piksel terlalu lambat, sempat timeout 5 s saat CPU sibuk)
    for (let i = 0; i < png.data.length; i += 4) {
      const a = png.data[i + 3]!;
      if (a !== 0 && a !== 255) softAlpha++;
      if (a) colors.add((png.data[i]! << 16) | (png.data[i + 1]! << 8) | png.data[i + 2]!);
    }
    expect(softAlpha, 'piksel alpha tidak keras').toBe(0);
    expect(colors.size).toBeLessThanOrEqual(32);
  });

  it('tinggi setara Yaric battle (±94 px), kaki di baris pivot, KO berbaring', () => {
    const idle = bbox(meta.frames.idle_a.index_0_based);
    expect(idle.h).toBeGreaterThanOrEqual(86);
    expect(idle.h).toBeLessThanOrEqual(100);
    expect(idle.maxY).toBe(meta.foot_pivot[1]);
    const ko = bbox(meta.frames.defeated.index_0_based);
    expect(ko.w).toBeGreaterThan(ko.h * 1.5);
    expect(ko.maxY).toBe(meta.foot_pivot[1]);
  });

  it('pose jurus menggerakkan tangan ke depan (kiri) dibanding idle; cast menjangkau lebih jauh', () => {
    const left = (k: string): number => bbox(meta.frames[k].index_0_based).minX;
    for (const k of ['cast', 'shield', 'followthrough']) expect(left(k), k).toBeLessThan(left('idle_a') - 4);
    expect(left('followthrough')).toBeLessThanOrEqual(left('cast'));
    const top = (k: string): number => bbox(meta.frames[k].index_0_based).minY;
    expect(top('death_start')).toBeGreaterThan(top('idle_a'));
  });

  it('piksel asli 1:1 (bukan sprite x2): blok 2x2 seragam jarang, outline = tinta Yaric', () => {
    let uniform = 0, opaque = 0;
    for (let y = 0; y + 1 < png.height; y += 2) for (let x = 0; x + 1 < png.width; x += 2) {
      const px = [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]].map(([u, v]) => (v! * png.width + u!) * 4);
      if (px.some(i => !png.data[i + 3])) continue;
      opaque++;
      if (px.every(i => png.data[i] === png.data[px[0]!] && png.data[i + 1] === png.data[px[0]! + 1] && png.data[i + 2] === png.data[px[0]! + 2])) uniform++;
    }
    expect(uniform / opaque).toBeLessThan(0.35); // V2 (Scale2x) ±0,8
    const yaric = readPng(resolve(PUB, 'assets/battle/C01_ATLAS_PIXEL_PASS_V3_3.png'));
    const has = (img: typeof png, rgb: number): boolean => { for (let i = 0; i < img.data.length; i += 4) if (img.data[i + 3] && ((img.data[i]! << 16) | (img.data[i + 1]! << 8) | img.data[i + 2]!) === rgb) return true; return false; };
    expect(has(yaric, 0x1e1017)).toBe(true);
    expect(has(png, 0x1e1017)).toBe(true);
  });
});

describe('R5a B5 — pohon Aveloria sebahasa hutan (palet & pelukis pohon Hutan 1)', () => {
  const atlas = JSON.parse(readFileSync(resolve(PUB, 'assets/environment/town/aveloria_atlas.json'), 'utf8'));
  const png = readPng(resolve(PUB, 'assets/environment/town/aveloria_atlas.png'));
  // ramp daun forest1Palette (scripts/lib/palettes.mjs) — juga dipakai pohon Hutan Awal & Tepi Hutan
  const LEAF = new Set(['0f2219', '17372a', '234d3a', '33683f', '4b8546', '70a753'].map(h => parseInt(h, 16)));
  const leafShare = (name: string): number => {
    const f = atlas.frames[name].frame as { x: number; y: number; w: number; h: number };
    let leaf = 0, green = 0;
    for (let y = f.y; y < f.y + f.h * 0.5; y++) for (let x = f.x; x < f.x + f.w; x++) {
      const i = (y * png.width + x) * 4;
      if (!png.data[i + 3]) continue;
      const r = png.data[i]!, g = png.data[i + 1]!, b = png.data[i + 2]!;
      if (g <= r || g <= b) continue; // hanya piksel kehijauan (daun), bukan outline/batang
      green++;
      if (LEAF.has((r << 16) | (g << 8) | b)) leaf++;
    }
    return green ? leaf / green : 0;
  };

  it('tajuk ave_oak / ave_tree_round / ave_tree_tall / ave_bush memakai ramp daun Hutan 1', () => {
    for (const n of ['ave_oak', 'ave_tree_round', 'ave_tree_tall', 'ave_bush']) {
      expect(atlas.frames[n], n).toBeDefined();
      expect(leafShare(n), n).toBeGreaterThan(0.9);
    }
  });
});
