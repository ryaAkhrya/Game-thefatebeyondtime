// Revisi 01 — R5c (H2): pakaian Yaric mengubah tampilan lewat palette swap mantel (eksplorasi, battle, potret).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readPng, type RawPng } from './helpers/png';
import { ITEMS } from '../../src/game/rpg/definitions';
import { equip } from '../../src/game/rpg/actions';
import { DERRRIA_DEFAULT_STOCK, derrriaShop } from '../../src/game/rpg/derrria';
import { activeOutfit, OUTFIT_BASE_KEYS, OUTFIT_BY_ARMOR, outfitKey, outfitPaths, outfitTag, yaricOutfit } from '../../src/game/rpg/outfits';
import { portraitKey } from '../../src/game/dialogue/types';
import { createNewGameData, GameState } from '../../src/game/systems/GameState';

const PUB = resolve(__dirname, '../../public');
const SRC = resolve(__dirname, '../../src');

/** Piksel mantel merah (sama dengan kriteria hue di scripts/r5c_outfits.py, tanpa filter komponen). */
function reddish(img: RawPng, i: number): boolean {
  const r = img.data[i]! / 255, g = img.data[i + 1]! / 255, b = img.data[i + 2]! / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (d === 0) return false;
  const s = d / (l > 0.5 ? 2 - mx - mn : mx + mn);
  let h = mx === r ? (g - b) / d : mx === g ? 2 + (b - r) / d : 4 + (r - g) / d;
  h = ((h / 6) % 1 + 1) % 1;
  return (h < 0.032 || h > 0.95) && s > 0.28 && l > 0.1 && l < 0.62; // sedikit lebih longgar dari generator (0.951 / 0.12)
}

describe('R5c H2 — data pakaian', () => {
  it('tiga pakaian Yaric: Mantel Pengembara (bawaan), Jaket Pasar, Rompi Penjaga', () => {
    expect(ITEMS.travel_coat!.name).toBe('Mantel Pengembara');
    expect(ITEMS.market_jacket).toMatchObject({ slot: 'armor', classes: ['swordsman'], bonus: { DEF: 2, MDEF: 2 }, buy: 45 });
    expect(ITEMS.warden_vest).toMatchObject({ slot: 'armor', classes: ['swordsman'], bonus: { DEF: 3, SPD: 1 }, buy: 70 });
    expect(OUTFIT_BY_ARMOR).toEqual({ travel_coat: 'default', market_jacket: 'market', warden_vest: 'warden' });
  });

  it('pakaian aktif mengikuti armor Yaric lewat GameState (load/apply/clear); kunci & tag varian', () => {
    const gs = new GameState();
    gs.startNewGame();
    expect(activeOutfit()).toBe('default');
    const d = gs.snapshot()!; d.items.market_jacket = 1; gs.load(d);
    expect(gs.apply(equip(gs.snapshot()!, 'armor', 'market_jacket', 'C01'))).toBeTruthy();
    expect(yaricOutfit(gs.snapshot())).toBe('market');
    expect(activeOutfit()).toBe('market');
    expect(outfitKey('C01_YARIC_EXPLORE')).toBe('C01_YARIC_EXPLORE__market');
    expect(outfitTag('c01')).toBe('c01_market');
    expect(portraitKey('C01', 'NEUTRAL')).toBe('C01_NEUTRAL__market');
    expect(portraitKey('C02', 'NEUTRAL')).toBe('C02_NEUTRAL');
    gs.clear();
    expect(activeOutfit()).toBe('default');
    expect(portraitKey('C01', 'NEUTRAL')).toBe('C01_NEUTRAL');
  });

  it('Velthia/Torvan tidak bisa memakai Jaket/Rompi (khusus Yaric)', () => {
    const d = createNewGameData();
    d.items.market_jacket = 1;
    expect(equip(d, 'armor', 'market_jacket', 'C01').ok).toBe(true);
    for (const cls of ['mage', 'royal_mage']) expect(ITEMS.market_jacket!.classes).not.toContain(cls);
  });

  it('Derria: Jaket Pasar sejak Bab I, Rompi Penjaga sesudah event bandit; save lama dengan stok tersimpan ikut mendapat item baru', () => {
    expect(DERRRIA_DEFAULT_STOCK.market_jacket).toBe(1);
    const d = createNewGameData();
    d.world.shops = { derrria: { potion: 2, travel_coat: 0, warding_item: 1 } };
    expect(derrriaShop(d).stock.market_jacket).toBe(1);
    expect(derrriaShop(d).stock.warden_vest).toBeUndefined();
    d.chapter = 'II';
    expect(derrriaShop(d).stock.warden_vest).toBeUndefined();
    d.flags['r5c.bandit_done'] = true;
    expect(derrriaShop(d).stock.warden_vest).toBe(1);
    expect(derrriaShop(d).stock.potion).toBe(2);
  });
});

describe('R5c H2 — aset varian (hanya mantel yang berubah)', () => {
  const pairs: [string, string, number, number][] = [];
  for (const o of ['market', 'warden'] as const) {
    const p = outfitPaths(o);
    pairs.push(['assets/characters/final/C01_explore.png', p.explore, 32, 48]);
    pairs.push(['assets/battle/C01_ATLAS_PIXEL_PASS_V3_3.png', p.battle, 96, 96]);
    for (const k of OUTFIT_BASE_KEYS.portraits) pairs.push([`assets/portraits_hd/${k}.png`, p.portrait(k), 0, 0]);
  }

  it.each(pairs)('%s -> %s: ukuran sama, alpha sama, hanya piksel mantel merah yang berganti', (base, variant) => {
    const a = readPng(resolve(PUB, base)), b = readPng(resolve(PUB, variant));
    expect([b.width, b.height]).toEqual([a.width, a.height]);
    let changed = 0;
    for (let i = 0; i < a.data.length; i += 4) {
      expect(b.data[i + 3]).toBe(a.data[i + 3]);
      const diff = a.data[i] !== b.data[i] || a.data[i + 1] !== b.data[i + 1] || a.data[i + 2] !== b.data[i + 2];
      if (diff) { changed++; expect(reddish(a, i)).toBe(true); }
    }
    expect(changed).toBeGreaterThan(base.includes('portraits') ? 300 : 5000);
  });

  it('atlas eksplorasi varian membawa meta yang sama (anims, baris R5b lari/duduk)', () => {
    const base = JSON.parse(readFileSync(resolve(PUB, 'assets/characters/final/C01_explore.json'), 'utf8'));
    for (const o of ['market', 'warden'] as const) {
      const m = JSON.parse(readFileSync(resolve(PUB, outfitPaths(o).explore.replace('.png', '.json')), 'utf8'));
      expect(m.anims).toEqual(base.anims);
      expect(m.r5b).toEqual(base.r5b);
      expect(m.r5c_outfit).toBe(o);
    }
  });

  it('runtime memakai kunci varian di eksplorasi, interior, battle, potret dialog, menu status & modal jurus', () => {
    const read = (f: string): string => readFileSync(resolve(SRC, f), 'utf8');
    expect(read('game/scenes/BootScene.ts')).toMatch(/outfitPaths\(o\)/);
    expect(read('game/scenes/WorldScene.ts')).toMatch(/refreshOutfit\(\)/);
    expect(read('game/scenes/InteriorScene.ts')).toMatch(/outfitKey\(SPRITE_KEYS\.yaric\)/);
    expect(read('game/scenes/BattleScene.ts')).toMatch(/outfitKey\(BATTLE_TEXTURE\.C01\)/);
    expect(read('game/scenes/RpgMenuScene.ts')).toMatch(/outfitKey\('C01_NEUTRAL'\)/);
    expect(read('ui/components/NewMoveModal.ts')).toMatch(/outfitKey\(k\)/);
    // Title & Ending sengaja tetap tampilan bawaan
    expect(read('game/scenes/TitleScene.ts')).not.toMatch(/outfitKey/);
  });
});

describe('R5c F6 — alur cerita event bandit', () => {
  it('aktif hanya di Bab II pulang (Torvan + fragmen), sebelum Bab II ditutup; urutan dialog → battle → Kepala → penutup → Derria', async () => {
    const { banditEventActive, WestRoadStory } = await import('../../src/game/story/westRoadStory');
    const { AveloriaStory } = await import('../../src/game/story/AveloriaStory');
    const { C2 } = await import('../../src/game/story/chapter2Flags');
    const { CITY_FLAG } = await import('../../src/game/story/aveloriaFlags');
    const { BANDIT_EVENT } = await import('../../src/game/dialogue/r5cLines');
    const { BANDIT_FLAGS } = await import('../../src/game/combat/r5cEnemies');
    const { DEV_PRESETS } = await import('../../src/game/systems/DevMode');
    const d = DEV_PRESETS.find(p => p.id === 'c2_veyrath_intro')!.build(); d.area = 'west_road';
    expect(banditEventActive(d.flags, d.chapter)).toBe(false); // belum membawa fragmen
    for (const f of [C2.veyrath, C2.veyrathSeen, C2.fragmentA, C2.fragments]) d.flags[f] = true;
    expect(banditEventActive(d.flags, d.chapter)).toBe(true);
    const gs = new GameState(); gs.load(d);
    const story = new WestRoadStory(gs);
    expect(story.interact('bandit_cart').map(a => a.type)).toEqual(['dialogue', 'battle']);
    expect(story.trigger('bandit_near').map(a => a.type)).toEqual(['toast', 'setFlag']);
    expect(story.onStart()).toEqual([]);
    gs.setFlag(BANDIT_FLAGS.ambush);
    expect(story.interact('bandit_cart')).toEqual([]);
    expect(story.onStart().map(a => a.type)).toEqual(['dialogue', 'setFlag', 'battle']);
    gs.setFlag(BANDIT_EVENT.chiefSeen); gs.setFlag(BANDIT_FLAGS.chief);
    expect(story.onStart().map(a => a.type)).toEqual(['dialogue', 'reward', 'dialogue', 'setFlag']);
    gs.setFlag(BANDIT_EVENT.done);
    expect(story.onStart()).toEqual([]);
    expect(banditEventActive(gs.snapshot()!.flags, 'II')).toBe(false);
    // Derria: terima kasih sekali, lalu toko
    gs.setFlag(CITY_FLAG.gate);
    const shop = new AveloriaStory(gs).interact('derrria');
    expect(shop.map(a => a.type)).toEqual(['dialogue', 'setFlag', 'shop']);
    gs.setFlag(BANDIT_EVENT.derriaSeen);
    expect(new AveloriaStory(gs).interact('derrria').at(-1)!.type).toBe('shop');
  });
});
