// Revisi 01 — R5b: warga Bab I–II beratlas (B4), frame lari follower (A2), frame duduk istirahat + Zira duduk.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readPng, type RawPng } from './helpers/png';
import { FakeScene } from './helpers/fakeScene';
import type Phaser from 'phaser';
import { ACTIVITY_RESIDENTS } from '../../src/game/world/residentActivities';
import { ActivityResident } from '../../src/game/world/ActivityResident';
import { CollisionMap } from '../../src/game/world/Collision';
import { RESIDENT_VARIANT, TASK_POSES, residentVariant } from '../../src/game/world/residentSprites';
import { CITIZENS } from '../../src/game/world/aveloria';
import { resolveAnims, type CharacterAnimMeta } from '../../src/game/world/CharacterAnims';
import { ENV_ATLASES } from '../../src/game/data/environmentAssets';

const PUB = resolve(__dirname, '../../public');
const SRC = resolve(__dirname, '../../src');

interface Frame { frame: { x: number; y: number; w: number; h: number } }
const atlas = JSON.parse(readFileSync(resolve(PUB, 'assets/environment/town/town_residents_atlas.json'), 'utf8')) as { frames: Record<string, Frame> };
const png = readPng(resolve(PUB, 'assets/environment/town/town_residents_atlas.png'));

function bboxIn(img: RawPng, x0: number, y0: number, w: number, h: number) {
  let minY = h, maxY = -1, minX = w, maxX = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (img.data[((y0 + y) * img.width + x0 + x) * 4 + 3]) {
    minY = Math.min(minY, y); maxY = Math.max(maxY, y); minX = Math.min(minX, x); maxX = Math.max(maxX, x);
  }
  return { minY, maxY, minX, maxX, h: maxY - minY + 1 };
}
const frameBox = (name: string) => { const f = atlas.frames[name]!.frame; return bboxIn(png, f.x, f.y, f.w, f.h); };

describe('R5b B4 — warga Bab I–II memakai atlas town_residents', () => {
  it('atlas dimuat BootScene dan semua frame 32x48, alpha keras', () => {
    expect(ENV_ATLASES.some(a => a.key === 'town_residents')).toBe(true);
    for (const [name, f] of Object.entries(atlas.frames)) {
      expect([f.frame.w, f.frame.h], name).toEqual([32, 48]);
    }
    let soft = 0;
    for (let i = 3; i < png.data.length; i += 4) if (png.data[i] !== 0 && png.data[i] !== 255) soft++;
    expect(soft).toBe(0);
  });

  it('setiap varian punya idle (2) + jalan (4) untuk tiga arah', () => {
    for (const v of new Set(Object.values(RESIDENT_VARIANT))) for (const dir of ['down', 'side', 'up']) {
      for (let i = 0; i < 2; i++) expect(atlas.frames[`res_${v}_idle_${dir}_${i}`], `${v} idle ${dir} ${i}`).toBeDefined();
      for (let i = 0; i < 4; i++) expect(atlas.frames[`res_${v}_walk_${dir}_${i}`], `${v} walk ${dir} ${i}`).toBeDefined();
    }
  });

  it('setiap warga beraktivitas punya frame untuk semua pose siklusnya', () => {
    const POSES = { hoe: ['hoe_up', 'hoe_down', 'hoe_rest'], draw: ['draw_a', 'draw_b', 'draw_carry'], chat: ['chat_a', 'chat_b'], child: [] } as const;
    for (const def of [...ACTIVITY_RESIDENTS.aveloria, ...ACTIVITY_RESIDENTS.liora]) {
      const v = residentVariant(def.id);
      expect(RESIDENT_VARIANT[def.id], def.id).toBeDefined();
      for (const p of POSES[def.kind]) expect(atlas.frames[`res_${v}_${p}`], `${def.id} ${p}`).toBeDefined();
    }
    for (const c of CITIZENS) {
      expect(RESIDENT_VARIANT[c.id], c.id).toBeDefined();
      for (const p of TASK_POSES[c.task] ?? []) expect(atlas.frames[`res_${residentVariant(c.id)}_${p}`], `${c.id} ${p}`).toBeDefined();
    }
  });

  it('kaki menapak y=46; anak digambar asli lebih pendek (tanpa skala pecahan)', () => {
    for (const v of ['porter', 'gardener', 'sage']) expect(frameBox(`res_${v}_idle_down_0`).maxY, v).toBe(46);
    for (const v of ['child_red', 'child_blue', 'child_tan']) {
      const b = frameBox(`res_${v}_idle_down_0`);
      expect(b.maxY, v).toBe(46);
      expect(b.h, v).toBeLessThanOrEqual(36);
    }
    expect(frameBox('res_porter_idle_down_0').h).toBeGreaterThanOrEqual(42);
    const act = readFileSync(join(SRC, 'game/world/ActivityResident.ts'), 'utf8');
    expect(act).not.toMatch(/CHILD_SCALE|setScale\(/);
  });

  it('jalan benar-benar berganti frame (kaki bergerak), aktivitas berbeda dari idle', () => {
    const pix = (name: string): string => { const f = atlas.frames[name]!.frame; const out: number[] = []; for (let y = 0; y < 48; y++) for (let x = 0; x < 32; x++) out.push(png.data[((f.y + y) * png.width + f.x + x) * 4 + 3]!); return out.join(''); };
    expect(pix('res_porter_walk_side_0')).not.toBe(pix('res_porter_walk_side_1'));
    expect(pix('res_gardener_hoe_up')).not.toBe(pix('res_gardener_hoe_down'));
    expect(pix('res_sweeper_sweep_0')).not.toBe(pix('res_sweeper_sweep_1'));
  });

  it('tidak ada lagi warga grafik kode (drawResident) di kode game', () => {
    const files: string[] = [];
    const walk = (d: string): void => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.ts')) files.push(p); } };
    walk(join(SRC, 'game'));
    for (const f of files) expect(readFileSync(f, 'utf8'), f).not.toMatch(/drawResident\(/);
  });

  it('ActivityResident: pose aktivitas = frame atlas; anak berjalan memutar animasi jalan', () => {
    const scene = new FakeScene();
    const col = new CollisionMap(1280, 1408, [], []);
    const hoe = ACTIVITY_RESIDENTS.aveloria.find(a => a.kind === 'hoe')!;
    const r = new ActivityResident(scene as unknown as Phaser.Scene, hoe, col, []);
    expect((r.graphic as unknown as { frame: string }).frame).toBe('res_gardener_hoe_rest');
    r.update(16, false);
    expect((r.graphic as unknown as { frame: string }).frame).toMatch(/^res_gardener_hoe_(up|down)$/);
    expect((r.graphic as unknown as { flipX: boolean }).flipX).toBe(true); // gardener menghadap kiri
    const child = ACTIVITY_RESIDENTS.aveloria.find(a => a.kind === 'child')!;
    const c = new ActivityResident(scene as unknown as Phaser.Scene, child, col, []);
    for (let i = 0; i < 40; i++) c.update(50, false);
    expect((c.graphic as unknown as { anims: { currentAnim: { key: string } } }).anims.currentAnim.key).toMatch(/^res_child_red_walk_(side|down|up)$/);
  });
});

describe('R5b A2 — frame lari follower Velthia & Torvan', () => {
  for (const cid of ['C02', 'C03']) {
    it(`${cid}: sprint memakai frame lari sendiri (bukan frame jalan dipercepat)`, () => {
      const meta = JSON.parse(readFileSync(resolve(PUB, `assets/characters/final/${cid}_explore.json`), 'utf8')) as CharacterAnimMeta & { cols: number; r5b: { base_rows: number } };
      const img = readPng(resolve(PUB, `assets/characters/final/${cid}_explore.png`));
      expect(img.height).toBe((meta.r5b.base_rows + 4) * 48);
      for (const dir of ['down', 'left', 'right', 'up'] as const) {
        const set = resolveAnims(meta, 6, dir);
        expect(set.sprint.frames.length).toBe(4);
        for (const f of set.sprint.frames) {
          expect(set.walk.frames).not.toContain(f);
          expect(Math.floor(f / meta.cols)).toBeGreaterThanOrEqual(meta.r5b.base_rows);
          const b = bboxIn(img, (f % meta.cols) * 32, Math.floor(f / meta.cols) * 48, 32, 48);
          expect(b.h, `${cid} ${dir} ${f}`).toBeGreaterThan(30);
        }
        expect(set.sprint.fps).toBeGreaterThan(set.walk.fps);
      }
    });
  }
});

describe('R5b — frame duduk istirahat (Yaric, Velthia, Torvan, Zira)', () => {
  for (const cid of ['C01', 'C02', 'C03', 'C07']) {
    it(`${cid}: dua frame duduk, lebih pendek dari berdiri, kaki tetap di y=46`, () => {
      const meta = JSON.parse(readFileSync(resolve(PUB, `assets/characters/final/${cid}_explore.json`), 'utf8')) as CharacterAnimMeta & { cols: number };
      const img = readPng(resolve(PUB, `assets/characters/final/${cid}_explore.png`));
      const sit = meta.r5b!.sit!;
      expect(sit.length).toBe(2);
      const box = (f: number) => bboxIn(img, (f % meta.cols) * 32, Math.floor(f / meta.cols) * 48, 32, 48);
      const stand = box(meta.anims!.down!.idle!.frames[0]!);
      for (const f of sit) {
        const b = box(f);
        expect(b.maxY).toBe(46);
        expect(stand.h - b.h, `${cid} ${f}`).toBeGreaterThanOrEqual(7);
      }
    });
  }

  it('istirahat beranimasi mendudukkan Yaric + follower; Zira duduk di adegan teh', () => {
    const world = readFileSync(join(SRC, 'game/scenes/WorldScene.ts'), 'utf8');
    expect(world).toMatch(/registerSitAnim\(this, yt\.key, yt\.tag/); // R5c: tekstur pakaian aktif
    expect(world).toMatch(/this\.followers\?\.sit\(true\)/);
    expect(world).toMatch(/this\.followers\?\.sit\(false\)/);
    const interior = readFileSync(join(SRC, 'game/scenes/InteriorScene.ts'), 'utf8');
    expect(interior).toMatch(/registerSitAnim\(this, 'C07_CH2_EXPLORE'/);
  });
});
