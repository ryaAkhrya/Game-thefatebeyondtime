import { describe, expect, it } from 'vitest';
import { CHRONOLITH_REWARD, DUO_REWARD, MOURNFANG_REWARD, OATHGUARD_REWARD, PATROL_REWARD, TEMPLE_MIXED_REWARD, VEYRATH_REWARD } from '../../src/game/combat/encounters';
import { CHAPTER4_REWARDS, VARLGRIM_REWARD } from '../../src/game/rpg/chapter4Rewards';
import { EXP_CAP, HOLLOWLING_REWARD, ITEMS } from '../../src/game/rpg/definitions';
import { levelForExp } from '../../src/game/rpg/progression';
import { AREA_ENCOUNTERS, WILD_EXP_CEILING, wildExpCeiling, wildReward, type Weighted } from '../../src/game/world/wildEncounters';
import { C2 } from '../../src/game/story/chapter2Flags';
import { WARD_ITEM, WARD_STEPS, WardTracker, useWard, wardLeft } from '../../src/game/rpg/warding';
import { itemUseReason } from '../../src/game/rpg/inventory';
import { useItem } from '../../src/game/rpg/actions';
import { DERRRIA_DEFAULT_STOCK, derrriaShop } from '../../src/game/rpg/derrria';
import { GameState, validateGameStateData, type GameStateData } from '../../src/game/systems/GameState';
import { DustEmitter, DUST_EVERY_PX } from '../../src/game/world/runDust';
import { DEV_PRESETS } from '../../src/game/systems/DevMode';

/**
 * R3 sisa (F4): simulasi kurva EXP dengan encounter liar. Hadiah naskah diimpor langsung dari sumbernya; encounter liar memakai
 * nilai harapan tabel berbobot area (dengan pembatas level `wildLevelCap`). Target level dari PROGRESSION_LEVEL10.md + R2 balance:
 * Mournfang L2 (jalur wajib), Veyrath L3, akhir Bab II L3–5, Bab III L5–7, pra-Varlgrim L7–8, pasca L8–10.
 */
type Seg = { flags: Record<string, boolean>; chapter: string; table: readonly Weighted[]; n: number };
function wildExpected(exp: number, seg: Seg): number {
  const total = seg.table.reduce((s, e) => s + e.w, 0);
  return seg.table.reduce((s, e) => s + (e.w / total) * wildReward(e.id, { ...seg, exp }).exp, 0);
}
function runWild(exp: number, seg: Seg): number { for (let i = 0; i < seg.n; i++) exp += wildExpected(exp, seg); return exp; }
const t = (area: string, flags: Record<string, boolean>, chapter: string, party: string[]): readonly Weighted[] =>
  AREA_ENCOUNTERS[area]!.table({ flags, chapter, party })!;

interface Plan { f1: number; westOut: number; f2Pre: number; f2Post: number; westBack: number; patrol: boolean; temple: boolean; fortressFull: boolean }
function simulate(p: Plan): Record<string, number> {
  const f1Flags = { 'battle.first_hollowling': true, 'story.c1_loop': true };
  const c2Pre = { [C2.tutorial]: true }, c2Post = { [C2.tutorial]: true, [C2.veyrath]: true };
  let exp: number = HOLLOWLING_REWARD.exp;
  exp = runWild(exp, { flags: f1Flags, chapter: 'I', table: t('forest_1', f1Flags, 'I', ['C01']), n: p.f1 });
  const preMournfang = exp;
  exp += MOURNFANG_REWARD.exp;
  exp = runWild(exp, { flags: {}, chapter: 'II', table: t('west_road', {}, 'II', ['C01']), n: p.westOut });
  exp += DUO_REWARD.exp;
  exp = runWild(exp, { flags: c2Pre, chapter: 'II', table: t('forest_2', c2Pre, 'II', ['C01', 'C03']), n: p.f2Pre });
  if (p.patrol) exp += PATROL_REWARD.exp;
  const preVeyrath = exp;
  exp += VEYRATH_REWARD.exp;
  exp = runWild(exp, { flags: c2Post, chapter: 'II', table: t('forest_2', c2Post, 'II', ['C01', 'C03']), n: p.f2Post });
  exp = runWild(exp, { flags: c2Post, chapter: 'II', table: t('west_road', c2Post, 'II', ['C01', 'C03']), n: p.westBack });
  const endC2 = exp;
  if (p.temple) exp += OATHGUARD_REWARD.exp + TEMPLE_MIXED_REWARD.exp;
  const preChronolith = exp;
  exp += CHRONOLITH_REWARD.exp;
  const endC3 = exp;
  const fortress = CHAPTER4_REWARDS.filter(r => r !== VARLGRIM_REWARD);
  // jalur minimum: gerbang + aula + uji + satu koridor (pos jaga); jalur penuh: semua lima
  exp += (p.fortressFull ? fortress : fortress.filter(r => !r.id.includes('rift'))).reduce((s, r) => s + r.exp, 0);
  const preVarlgrim = exp;
  exp += VARLGRIM_REWARD.exp;
  const L = (e: number): number => levelForExp(Math.min(EXP_CAP, Math.floor(e)));
  return { preMournfang: L(preMournfang), preVeyrath: L(preVeyrath), endC2: L(endC2), preChronolith: L(preChronolith), endC3: L(endC3), preVarlgrim: L(preVarlgrim), postVarlgrim: L(exp), endC2Exp: Math.floor(endC2) };
}

const NONE: Plan = { f1: 0, westOut: 0, f2Pre: 0, f2Post: 0, westBack: 0, patrol: false, temple: false, fortressFull: false };
const REALISTIC: Plan = { f1: 2, westOut: 4, f2Pre: 2, f2Post: 1, westBack: 4, patrol: true, temple: true, fortressFull: false };
const GRIND: Plan = { f1: 20, westOut: 20, f2Pre: 20, f2Post: 20, westBack: 20, patrol: true, temple: true, fortressFull: true };

describe('R3 sisa F4: simulasi EXP/level dengan encounter liar', () => {
  it('tanpa encounter liar: kurva lama tidak berubah (Mournfang L2, Veyrath L3, Bab II L4, Bab III L6)', () => {
    const r = simulate(NONE);
    expect(r).toMatchObject({ preMournfang: 2, preVeyrath: 3, endC2: 4, endC3: 6 });
  });
  it('cetak tabel simulasi (untuk PROGRESS.md)', () => {
    for (const [name, plan] of [['tanpa liar', NONE], ['realistis', REALISTIC], ['grinding', GRIND]] as const) console.log(name, JSON.stringify(simulate(plan)));
  });
  it('jalur realistis (±13 encounter liar di Bab I–II): tidak kelewat kuat sebelum boss', () => {
    const r = simulate(REALISTIC);
    expect(r.preMournfang).toBe(2);
    expect(r.preVeyrath).toBe(3);
    expect(r.endC2).toBeGreaterThanOrEqual(4); expect(r.endC2).toBeLessThanOrEqual(5);
    expect(r.preChronolith).toBeLessThanOrEqual(5);
    expect(r.endC3).toBeLessThanOrEqual(7);
    expect(r.preVarlgrim).toBeLessThanOrEqual(8);
    expect(r.postVarlgrim).toBeGreaterThanOrEqual(9);
  });
  it('grinding berat (20 encounter tiap segmen): pembatas menahan level — Mournfang L2, Veyrath L3, akhir Bab II ≤ L5, Chronolith ≤ L5, pra-Varlgrim ≤ L9', () => {
    const r = simulate(GRIND);
    expect(r.preMournfang).toBe(2);
    expect(r.preVeyrath).toBe(3); // plafon liar 93 + hadiah naskah duo/patroli = 139
    expect(r.endC2).toBeLessThanOrEqual(5);
    expect(r.preChronolith).toBeLessThanOrEqual(5);
    expect(r.endC3).toBeLessThanOrEqual(7);
    expect(r.preVarlgrim).toBeLessThanOrEqual(9); // PROGRESSION_LEVEL10: Varlgrim dibalans L8, diverifikasi L9 (jalur penuh)
  });
  it('pembatas level: EXP penuh di bawah batas, dipotong tepat sebelum ambang level batas+1, lalu 0; emas tetap', () => {
    expect(wildExpCeiling({}, 'I')).toBe(WILD_EXP_CEILING.chapter1);
    expect(wildExpCeiling({}, 'II')).toBe(WILD_EXP_CEILING.chapter2);
    expect(wildExpCeiling({ [C2.veyrath]: true }, 'II')).toBe(WILD_EXP_CEILING.chapter2AfterVeyrath);
    // plafon tidak pernah menaikkan level di atas jalur wajib tahap itu
    expect(levelForExp(WILD_EXP_CEILING.chapter1)).toBe(2);
    expect(levelForExp(WILD_EXP_CEILING.chapter2)).toBe(3);
    expect(levelForExp(WILD_EXP_CEILING.chapter2AfterVeyrath)).toBe(4);
    const ctx = { flags: {}, chapter: 'II' };
    const full = wildReward('wild_m01_m02', { ...ctx, exp: 70 });
    expect(full.exp).toBe(20);
    expect(wildReward('wild_m01_m02', { ...ctx, exp: 84 }).exp).toBe(9);
    const capped = wildReward('wild_m01_m02', { ...ctx, exp: 93 });
    expect(capped.exp).toBe(0);
    expect(capped.gold).toBe(full.gold);
  });
});

function ch2(): GameStateData {
  return DEV_PRESETS.find(p => p.id === 'c2_west_road')!.build();
}

describe('R3 sisa F4: Dupa Penolak (warding_item)', () => {
  it('item terdaftar, dijual Derria (save lama ikut mendapat stok awal), harga & durasi DRAF', () => {
    expect(ITEMS[WARD_ITEM]).toMatchObject({ kind: 'consumable', sellable: true, wardSteps: WARD_STEPS });
    expect(DERRRIA_DEFAULT_STOCK[WARD_ITEM]).toBe(3);
    const d = ch2(); d.world.shops = { derrria: { potion: 2, travel_coat: 0 } };
    // R5c (H2/F6): stok awal juga memuat Jaket Pasar; Rompi Penjaga baru terbuka sesudah event bandit
    expect(derrriaShop(d).stock).toEqual({ potion: 2, travel_coat: 0, warding_item: 3, market_jacket: 1 });
  });
  it('dipakai dari Tas: kurangi 1, aktif WARD_STEPS langkah, ditolak bila masih aktif; tidak bergantung HP penuh', () => {
    const d = ch2(); d.items[WARD_ITEM] = 2;
    expect(itemUseReason(d.items, WARD_ITEM, d.vitals, 9999)).toBeNull();
    const used = useItem(d, WARD_ITEM); expect(used.ok).toBe(true); if (!used.ok) return;
    expect(used.data.items[WARD_ITEM]).toBe(1);
    expect(wardLeft(used.data)).toBe(WARD_STEPS);
    expect(validateGameStateData(used.data)).not.toBeNull();
    expect(useWard(used.data).ok).toBe(false);
    expect(itemUseReason(used.data.items, WARD_ITEM, used.data.vitals, 9999, wardLeft(used.data))).toMatch(/masih mengepul/);
  });
  it('save: wardSteps opsional; nilai di luar 1..999 ditolak; setWardSteps(0) menghapus field', () => {
    const d = ch2();
    expect(validateGameStateData({ ...d, world: { ...d.world, wardSteps: 40 } })?.world.wardSteps).toBe(40);
    expect(validateGameStateData({ ...d, world: { ...d.world, wardSteps: 0 } })).toBeNull();
    expect(validateGameStateData({ ...d, world: { ...d.world, wardSteps: 1.5 } })).toBeNull();
    const gs = new GameState(); gs.load({ ...d, world: { ...d.world, wardSteps: 3 } });
    gs.setWardSteps(0); expect('wardSteps' in gs.snapshot()!.world).toBe(false);
  });
  it('penghitung langkah: 16 px = 1 langkah, sisa jarak dibawa', () => {
    const w = new WardTracker();
    expect(w.tick(10)).toBe(0); expect(w.tick(10)).toBe(1); expect(w.tick(40)).toBe(2); expect(w.tick(0)).toBe(0);
  });
});

describe('R3 sisa A2: debu lari', () => {
  it('hanya saat lari, tiap DUST_EVERY_PX px; berhenti/berjalan tidak memancarkan; lompatan teleport diabaikan', () => {
    const e = new DustEmitter();
    let n = 0;
    e.update(0, 0, true);
    for (let x = 1; x <= 90; x++) if (e.update(x, 0, true)) n++;
    expect(n).toBeGreaterThanOrEqual(Math.floor(90 / DUST_EVERY_PX));
    expect(n).toBeLessThanOrEqual(Math.ceil(90 / DUST_EVERY_PX) + 1);
    let walk = 0; for (let x = 91; x <= 200; x++) if (e.update(x, 0, false)) walk++;
    expect(walk).toBe(0);
    expect(e.update(600, 0, true)).toBe(false); // teleport/snap
  });
});

import { ACTIVITY_RESIDENTS, CHAT_TURN_MS, activityPose } from '../../src/game/world/residentActivities';
import { CITIZENS, CITY_NPCS, loadAveloria } from '../../src/game/world/aveloria';
import { loadLiora } from '../../src/game/world/chapter2Maps';
import { footBox } from '../../src/game/world/Collision';
import { INTERIORS, doorStand } from '../../src/game/world/interiors';
import { RESIDENT_ROUTES } from '../../src/game/world/residentRoutine';
import { AveloriaStory } from '../../src/game/story/AveloriaStory';
import { Chapter2Story } from '../../src/game/story/Chapter2Story';
import { loadAveloriaC4 } from '../../src/game/world/aveloriaC4';

describe('R3 sisa F7: variasi aktivitas warga', () => {
  const maps = { aveloria: loadAveloria(), liora: loadLiora() };
  const others = {
    aveloria: [...CITY_NPCS.map(n => [n.x, n.y] as const), ...CITIZENS.map(n => [n.x, n.y] as const), [672, 552] as const, [752, 552] as const, [848, 824] as const],
    liora: [[480, 320], [428, 584], [348, 464], [420, 548]] as const,
  };
  it('empat jenis aktivitas ada di kedua kota (nyangkul, menimba, mengobrol berpasangan, anak berlari)', () => {
    for (const area of ['aveloria', 'liora'] as const) {
      const kinds = new Set(ACTIVITY_RESIDENTS[area].map(a => a.kind));
      expect([...kinds].sort()).toEqual(['chat', 'child', 'draw', 'hoe']);
      const chat = ACTIVITY_RESIDENTS[area].filter(a => a.kind === 'chat');
      // R5d (F9): Liora punya pasangan kedua di perluasan timur → jumlah genap, tiap warga berpasangan timbal balik
      expect(chat.length % 2).toBe(0); expect(chat.length).toBeGreaterThanOrEqual(2);
      for (const c of chat) expect(chat.find(o => o.id === c.partner)?.partner).toBe(c.id);
    }
  });
  it('posisi & rute bisa dipijak, tidak di titik berdiri pintu, tidak menumpuk dengan NPC lain', () => {
    for (const area of ['aveloria', 'liora'] as const) {
      const c = maps[area].collision;
      for (const a of ACTIVITY_RESIDENTS[area]) {
        const pts: (readonly [number, number])[] = [];
        if (a.route) for (let i = 0; i + 1 < a.route.pts.length; i++) {
          const [p, q] = [a.route.pts[i]!, a.route.pts[i + 1]!];
          for (let t = 0; t <= 1; t += 0.05) pts.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
        } else pts.push([a.x, a.y]);
        for (const [x, y] of pts) {
          expect(c.canStand(footBox(x, y)), `${area}:${a.id} ${Math.round(x)},${Math.round(y)}`).toBe(true);
          for (const d of INTERIORS.filter(d => d.area === area)) { const s = doorStand(d); expect(Math.hypot(s.x - x, s.y - y) > 22, `${a.id} vs pintu ${d.id}`).toBe(true); }
          for (const [ox, oy] of others[area]) expect(Math.hypot(ox - x, oy - y) > 20, `${a.id} vs NPC ${ox},${oy}`).toBe(true);
        }
        for (const r of RESIDENT_ROUTES[area] ?? []) for (const [rx, ry] of r.pts) expect(Math.hypot(rx - a.x, ry - a.y) > 20 || !!a.route, `${a.id} vs rute ${r.id}`).toBe(true);
      }
    }
  });
  it('siklus pose: cangkul naik/turun lalu istirahat; timba tarik lalu angkat ember; pasangan bergantian bicara; diam saat dijeda', () => {
    const hoe = ACTIVITY_RESIDENTS.liora.find(a => a.kind === 'hoe')!;
    const poses = new Set(Array.from({ length: 80 }, (_, i) => activityPose({ ...hoe, phaseMs: 0 }, i * 60, false).pose));
    expect([...poses].sort()).toEqual(['hoe_down', 'hoe_rest', 'hoe_up']);
    expect(activityPose(hoe, 1234, true).pose).toBe('hoe_rest');
    const draw = ACTIVITY_RESIDENTS.aveloria.find(a => a.kind === 'draw')!;
    expect(new Set(Array.from({ length: 80 }, (_, i) => activityPose(draw, i * 50, false).pose))).toEqual(new Set(['draw_a', 'draw_b', 'draw_carry']));
    const [a, b] = ACTIVITY_RESIDENTS.aveloria.filter(x => x.kind === 'chat') as [typeof draw, typeof draw];
    for (const t of [100, CHAT_TURN_MS + 100, CHAT_TURN_MS * 2 + 100]) expect(activityPose(a, t, false).talking).not.toBe(activityPose(b, t, false).talking);
    expect(activityPose(a, 100, true).talking).toBe(false);
  });
  it('bisa diajak bicara (DRAFT_IMPL) di Bab I & II; nonaktif di Aveloria Bab IV', () => {
    const c1 = DEV_PRESETS.find(p => p.id === 'c1_aveloria')!.build();
    const gs1 = new GameState(); gs1.load(c1);
    for (const a of ACTIVITY_RESIDENTS.aveloria) expect(new AveloriaStory(gs1).interact(a.id)[0]?.type, a.id).toBe('dialogue');
    const gs2 = new GameState(); gs2.load(DEV_PRESETS.find(p => p.id === 'c2_start')!.build());
    for (const a of ACTIVITY_RESIDENTS.aveloria) expect(new Chapter2Story(gs2).interact(a.id)[0]?.type, a.id).toBe('dialogue');
    const lio = DEV_PRESETS.find(p => p.id === 'c2_west_road')!.build(); lio.area = 'liora'; lio.position = { x: 480, y: 600, facing: 'up' };
    const gs3 = new GameState(); gs3.load(lio);
    for (const a of ACTIVITY_RESIDENTS.liora) expect(new Chapter2Story(gs3).interact(a.id)[0]?.type, a.id).toBe('dialogue');
    const c4 = loadAveloriaC4();
    for (const a of ACTIVITY_RESIDENTS.aveloria) expect(c4.interactables.find(i => i.id === a.id)?.enabled, a.id).toBe(false);
  });
});

import { OATH_PROPS, loadForest2 } from '../../src/game/world/chapter2Maps';
import { R3_OATH_GRAVE, R3_OATH_GRAVE_TORVAN, R3_OATH_NOTE_1, R3_OATH_NOTE_2 } from '../../src/game/dialogue/r3Lines';
import { WEST_REST, WEST_REST_PACK, loadWestRoad } from '../../src/game/world/westRoad';
import { WEST_REST_PACK_FLAG, WestRoadStory } from '../../src/game/story/westRoadStory';
import { restOnWestRoad } from '../../src/game/rpg/party';
import { zoneAt } from '../../src/game/world/wildEncounters';
import { effectiveStats } from '../../src/game/rpg/progression';
import { findInteractable } from '../../src/game/world/Interaction';
import type { CollisionMap } from '../../src/game/world/Collision';

/** BFS di grid collision (sel 8 px). */
function reach(c: CollisionMap, a: { x: number; y: number }, b: { x: number; y: number }): boolean {
  const cell = 8, seen = new Set<string>(), q: [number, number][] = [[Math.round(a.x / cell), Math.round(a.y / cell)]];
  while (q.length) {
    const [i, j] = q.shift()!; const k = `${i},${j}`; if (seen.has(k)) continue; seen.add(k);
    if (Math.hypot(i * cell - b.x, j * cell - b.y) < 12) return true;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const x = (i + di) * cell, y = (j + dj) * cell; if (c.canStand(footBox(x, y)) && !seen.has(`${i + di},${j + dj}`)) q.push([i + di, j + dj]); }
  }
  return false;
}
/** Titik berdiri di sekitar objek yang benar-benar memunculkan prompt interaksi (menghadap objek). */
function standFor(c: CollisionMap, list: Parameters<typeof findInteractable>[2], id: string): { x: number; y: number } | null {
  const it = list.find(i => i.id === id)!;
  for (let dy = 0; dy <= 60; dy += 4) for (let dx = -40; dx <= 40; dx += 4) for (const facing of ['up', 'down', 'left', 'right'] as const) {
    const x = it.x + it.w / 2 + dx, y = it.y + it.h + dy - 20;
    if (c.canStand(footBox(x, y)) && findInteractable({ x, y }, facing, list)?.id === id) return { x, y };
  }
  return null;
}

describe('R3 sisa D6: foreshadowing Veyrath di Hutan Lama', () => {
  const f2 = loadForest2();
  it('makam & dua catatan bisa didekati dari jalur yang dilalui sebelum boss (tidak di balik palisade Veyrath)', () => {
    const spawn = { x: 140, y: 560 };
    for (const id of ['oath_grave', 'oath_note_1', 'oath_note_2']) {
      const s = standFor(f2.collision, f2.interactables, id);
      expect(s, id).not.toBeNull();
      expect(reach(f2.collision, spawn, s!), `${id} terjangkau dari pintu masuk`).toBe(true);
      expect(s!.x < 944, `${id} sebelum pemicu Veyrath`).toBe(true);
    }
    expect(OATH_PROPS.note2.x).toBeLessThan(944);
  });
  it('teks DRAFT_IMPL, tidak menyinggung Varlgrim; varian Torvan hanya sesudah bergabung dan sebelum Veyrath', () => {
    for (const s of [R3_OATH_GRAVE, R3_OATH_GRAVE_TORVAN, R3_OATH_NOTE_1, R3_OATH_NOTE_2]) for (const n of s.nodes) {
      if (n.type !== 'line') continue;
      expect(n.source).toBe('DRAFT_IMPL');
      expect(n.text.toLowerCase()).not.toContain('varlgrim');
    }
    const pre = DEV_PRESETS.find(p => p.id === 'c2_veyrath_intro')!.build();
    const gs = new GameState(); gs.load(pre);
    expect(new Chapter2Story(gs).interact('oath_grave')).toHaveLength(2);
    expect(new Chapter2Story(gs).interact('oath_note_1')[0]?.type).toBe('dialogue');
    expect(new Chapter2Story(gs).interact('oath_note_2')[0]?.type).toBe('dialogue');
  });
});

describe('R3 sisa F3: pos istirahat Jalan Barat', () => {
  const wr = loadWestRoad();
  it('di luar zona rumput, dekat jalan, terjangkau dari kedua ujung peta', () => {
    expect(zoneAt('west_road', WEST_REST.x, WEST_REST.y)).toBeNull();
    for (const id of ['west_rest', 'west_rest_pack']) {
      const s = standFor(wr.collision, wr.interactables, id);
      expect(s, id).not.toBeNull();
      expect(zoneAt('west_road', s!.x, s!.y), `${id}: berdiri di luar rumput tinggi`).toBeNull();
      expect(reach(wr.collision, { x: 1868, y: 560 }, s!)).toBe(true);
      expect(reach(wr.collision, { x: 52, y: 472 }, s!)).toBe(true);
    }
    expect(Math.hypot(WEST_REST_PACK.x - WEST_REST.x, WEST_REST_PACK.y - WEST_REST.y)).toBeLessThan(50);
  });
  it('istirahat beranimasi memulihkan semua anggota (bisa diulang); bungkusan memberi 1 Dupa Penolak sekali', () => {
    const d = DEV_PRESETS.find(p => p.id === 'c2_west_road')!.build(); d.vitals = { hp: 5, mp: 0 };
    const rested = restOnWestRoad(d);
    expect(rested.vitals).toEqual({ hp: effectiveStats(rested).HP, mp: effectiveStats(rested).MP });
    expect(validateGameStateData(rested)).not.toBeNull();
    expect(() => restOnWestRoad({ ...d, area: 'liora' })).toThrow();
    const gs = new GameState(); gs.load(d);
    const story = new WestRoadStory(gs);
    expect(story.interact('west_rest').map(a => a.type)).toContain('restParty');
    expect(story.interact('west_rest_pack').find(a => a.type === 'giveItem')).toMatchObject({ item: WARD_ITEM, count: 1, flag: WEST_REST_PACK_FLAG });
    gs.setFlag(WEST_REST_PACK_FLAG);
    expect(story.interact('west_rest_pack').some(a => a.type === 'giveItem')).toBe(false);
  });
});

import { nextStoryChapter } from '../../src/game/story/chapterFlow';
import { chapter3End } from './helpers/progression';

describe('R3 sisa playthrough: handoff Bab III → IV setelah patroli opsional Hutan Lama', () => {
  it('penanda lastChapter2EncounterSec dibuang saat masuk Bab IV (sebelumnya: "GameState: data tidak valid")', () => {
    const three = chapter3End();
    three.world.lastChapter2EncounterSec = Math.min(120, three.playtimeSec); // diset BattleSession setelah forest2_patrol / duo_tutorial
    expect(validateGameStateData(three)).not.toBeNull();
    const next = nextStoryChapter(three)!;
    expect(next.data.chapter).toBe('IV');
    expect(next.data.world.lastChapter2EncounterSec).toBeUndefined();
    expect(validateGameStateData(next.data)).not.toBeNull();
    expect(() => new GameState().load(next.data)).not.toThrow();
  });
});
