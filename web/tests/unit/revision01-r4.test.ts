import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PORTRAIT_EXPRESSIONS } from '../../src/game/data/assetPaths';
import { CITY_AUDIENCE, CITY_ARCHIVE, CITY_GATE, DERRIA_GREETING, DERRIA_GREETING_REPEAT } from '../../src/game/dialogue/aveloria';
import { C1_02_MEET } from '../../src/game/dialogue/chapter1';
import { C2_NAME_ECHO, C2_RETURN, C2_TORVAN, C2_VEYRATH_OUTRO, C2_ZIRA, c2ZiraTea } from '../../src/game/dialogue/chapter2';
import { REVEAL_LINES } from '../../src/game/dialogue/reveals';
import { CAMPFIRE_SEEN, R4_TORVAN_FLIGHT, campfireScript } from '../../src/game/dialogue/r4Lines';
import { speakerLabel } from '../../src/game/dialogue/speaker';
import { DISPLAY_NAMES, portraitKey, type DialogueLine, type DialogueScript } from '../../src/game/dialogue/types';
import { derrriaShop } from '../../src/game/rpg/derrria';
import { CITY_FLAG } from '../../src/game/story/aveloriaFlags';
import { FLAG, type StoryAction } from '../../src/game/story/Chapter1Story';
import { C2 } from '../../src/game/story/chapter2Flags';
import { Chapter2Story, GRAVE_FLOWERS_SEEN, ZIRA_HOUSE } from '../../src/game/story/Chapter2Story';
import { C3 } from '../../src/game/story/chapter3Flags';
import { IDENTITY_FLAG } from '../../src/game/story/identity';
import { C1_NAMBO_DONE, KNOWABLE, isKnown, knownFlag } from '../../src/game/story/known';
import { WestRoadStory } from '../../src/game/story/westRoadStory';
import { createNewGameData, GameState, type GameStateData } from '../../src/game/systems/GameState';
import { DRAGON_TAMED } from '../../src/game/world/flight';
import { interiorById } from '../../src/game/world/interiors';
import { buildWestRoad } from '../../src/game/world/westRoad';

const ROOT = resolve(__dirname, '../../..');
type Row = { scene_id: string; line_id: string; speaker_id: string; spoken_text: string; emotion_id: string; portrait_asset_path: string; note: string };
const events = JSON.parse(readFileSync(resolve(ROOT, 'DIALOGUE_EVENTS.json'), 'utf8')) as Row[];
const r4Rows = events.filter(e => e.note.startsWith('R4 approved'));
const lines = (...s: DialogueScript[]): DialogueLine[] => s.flatMap(x => x.nodes.filter((n): n is DialogueLine => n.type === 'line'));
/** Story classes hanya membaca flag/area: state ringan (keputusan murni, tanpa validasi save penuh). */
const ch2 = (area: GameStateData['area'], flags: string[]): GameState => {
  const d = createNewGameData(); d.chapter = 'II'; d.area = area;
  for (const f of [...Object.values(CITY_FLAG), C2.start, ...flags]) d.flags[f] = true;
  return { hasFlag: (f: string) => !!d.flags[f], snapshot: () => d } as unknown as GameState;
};
const kinds = (a: StoryAction[]): string[] => a.map(x => x.type === 'dialogue' ? `dialogue:${x.script.id}` : x.type === 'setFlag' ? `flag:${x.flag}` : x.type);

describe('R4 data: DIALOGUE_EVENTS.json & salinan runtime', () => {
  it('baris R4 hanya di Bab I–III; Bab IV, Ending dan toko tidak tersentuh', () => {
    expect(r4Rows.length).toBeGreaterThan(200);
    for (const r of r4Rows) expect(r.scene_id, r.line_id).toMatch(/^C[123]-/);
  });
  it('ID unik dan berurutan per adegan', () => {
    const ids = events.map(e => e.line_id); expect(new Set(ids).size).toBe(ids.length);
    for (const sc of new Set(events.filter(e => /^C[123]-/.test(e.scene_id)).map(e => e.scene_id))) {
      const nums = events.filter(e => e.scene_id === sc).map(e => Number(e.line_id.slice(-3)));
      expect(nums, sc).toEqual(nums.map((_, i) => i + 1));
    }
  });
  it('setiap ekspresi R4 punya potret runtime (tanpa aset baru)', () => {
    for (const r of r4Rows) {
      expect(PORTRAIT_EXPRESSIONS[r.speaker_id], r.line_id).toContain(r.emotion_id);
      expect(existsSync(resolve(ROOT, 'web/public/assets/portraits_hd', `${portraitKey(r.speaker_id, r.emotion_id)}.png`)), r.line_id).toBe(true);
      expect(r.portrait_asset_path).toBe(`assets/characters/${r.portrait_asset_path.split('/')[2]}/${r.speaker_id}_EXPRESSION_${r.emotion_id}.png`);
    }
  });
  it.each([['aveloria.lines.json', /^C1-0[6-9]$/], ['chapter2.lines.json', /^C2-/], ['chapter3.lines.json', /^C3-/]] as const)('%s identik dengan potongan root', (file, re) => {
    const raw = readFileSync(resolve(ROOT, 'web/src/game/dialogue', file), 'utf8').replace(/^﻿/, '');
    expect(JSON.parse(raw)).toEqual(events.filter(e => re.test(e.scene_id)));
  });
  it('baris Game Director (K12) verbatim dan tanpa bocoran modern/pencipta', () => {
    const t = lines(C2_NAME_ECHO).map(l => l.text);
    expect(t).toContain('Yaric..? Nama yang bagus, kuambil saja sebagai identitasku.');
    expect(t).toContain('Mulai sekarang, namaku Yaric, haha.');
    expect(JSON.stringify(r4Rows)).not.toMatch(/Yudis|reinkarnasi|pencipta dunia|kehidupan modern/i);
  });
  it('panjang adegan sesuai naskah: C1-08 Velthia ±45+, Zira 44, C2-09 51 baris kanon', () => {
    expect(lines(CITY_AUDIENCE).filter(l => l.source === 'DIALOGUE_EVENTS')).toHaveLength(51);
    expect([...lines(C2_ZIRA), ...lines(c2ZiraTea(false))].filter(l => l.source === 'DIALOGUE_EVENTS')).toHaveLength(44);
    expect(lines(C2_RETURN).filter(l => l.source === 'DIALOGUE_EVENTS')).toHaveLength(51);
  });
});

describe('R4 label "???" (G5/K13)', () => {
  it('peta perkenalan: baris ada, pembicara/tokoh benar, nama diucapkan di baris itu', () => {
    const byId = new Map(events.map(e => [e.line_id, e]));
    for (const [id, who] of Object.entries(REVEAL_LINES)) {
      const r = byId.get(id)!; expect(r, id).toBeDefined();
      expect(r.spoken_text, id).toContain(DISPLAY_NAMES[who]!);
    }
    expect(DISPLAY_NAMES.C09).toBe('Derria');
    expect(derrriaShop(createNewGameData()).name).toBe('Kios Derria');
  });
  it('label ??? sebelum perkenalan, nama pada baris perkenalan, lalu tetap terbuka', () => {
    const flags: Record<string, boolean> = {};
    const gate = lines(CITY_GATE);
    expect(speakerLabel(gate[0]!, false, flags)).toBe('???'); // Talric sebelum menyebut nama
    const intro = gate.find(l => l.reveals === 'C06')!;
    expect(speakerLabel(intro, false, flags)).toBe('Talric');
    flags[knownFlag('C06')] = true;
    expect(speakerLabel(gate[gate.length - 1]!, false, flags)).toBe('Talric');
    // Yaric tetap ??? (namanya belum ada) dan Azie ??? di baris pertama arsip
    expect(speakerLabel(gate[1]!, false, flags)).toBe('???');
    expect(speakerLabel(lines(CITY_ARCHIVE)[0]!, false, flags)).toBe('???');
  });
  it('Nambo, Velthia, Zira, Torvan dan Derria punya baris perkenalan di skrip yang dimainkan', () => {
    const has = (s: DialogueScript, who: string): boolean => lines(s).some(l => l.reveals === who);
    expect(has(C1_02_MEET, 'C08')).toBe(true);
    expect(has(CITY_AUDIENCE, 'C02')).toBe(true);
    expect(has(C2_ZIRA, 'C07')).toBe(true);
    expect(has(C2_TORVAN, 'C03')).toBe(true);
    expect(has(DERRIA_GREETING, 'C09')).toBe(true);
    expect(has(DERRIA_GREETING_REPEAT, 'C09')).toBe(false);
    // Velthia: label ??? sebelum "Velthia. Ya, ratunya."
    const v = lines(CITY_AUDIENCE).filter(l => l.speaker === 'C02');
    expect(speakerLabel(v[0]!, false, { [knownFlag('C06')]: true, [knownFlag('C05')]: true })).toBe('???');
  });
  it('save lama: label diturunkan dari flag progres (rantai cerita); Derria tidak diturunkan', () => {
    expect(C1_NAMBO_DONE).toBe(FLAG.nambo);
    expect(KNOWABLE.every(id => !isKnown(id, {}))).toBe(true);
    expect(isKnown('C08', { [FLAG.nambo]: true })).toBe(true);
    expect(isKnown('C06', { [FLAG.nambo]: true })).toBe(false);
    const c1done = { [CITY_FLAG.complete]: true };
    for (const id of ['C08', 'C06', 'C05', 'C02']) expect(isKnown(id, c1done), id).toBe(true);
    expect(isKnown('C07', c1done)).toBe(false);
    expect(isKnown('C03', c1done)).toBe(false);
    const c3 = { [C3.start]: true };
    for (const id of ['C08', 'C06', 'C05', 'C02', 'C07', 'C03']) expect(isKnown(id, c3), id).toBe(true);
    expect(isKnown('C09', c3)).toBe(false);
    expect(isKnown('C04', {})).toBe(true); // Varlgrim (Bab IV) tidak diatur
    expect(isKnown('C01', { [IDENTITY_FLAG]: true })).toBe(true);
  });
});

describe('R4 adegan baru', () => {
  it('G3: teh Zira masuk Rumah Zira; baris naga hanya bila Sayap Senja jinak', () => {
    const story = new Chapter2Story(ch2('liora', [C2.depart, C2.farewell]));
    expect(story.interact('zira')).toMatchObject([{ type: 'dialogue', script: { id: 'C2-03' } }, { type: 'enterInterior', id: ZIRA_HOUSE, scene: 'zira_tea' }]);
    expect(interiorById(ZIRA_HOUSE)?.name).toBe('Rumah Zira');
    expect(lines(c2ZiraTea(false)).some(l => /naga/.test(l.text))).toBe(false);
    expect(lines(c2ZiraTea(true)).filter(l => /naga|sisik|sayap/i.test(l.text)).length).toBeGreaterThanOrEqual(2);
    const after = new Chapter2Story(ch2('liora', [C2.depart, C2.farewell, C2.zira]));
    expect(kinds(after.interact('zira'))).toEqual(['dialogue:C2-03-REPEAT']);
  });
  it('G7: api unggun di pos Jalan Barat sekali; varian naga; pita pemicu melintang jalan', () => {
    const base = [C2.depart, C2.farewell, C2.zira, C2.forest, C2.torvan, C2.veyrath, C2.fragments];
    expect(buildWestRoad().triggers.some(t => t.id === 'west_campfire')).toBe(true);
    expect(kinds(new WestRoadStory(ch2('west_road', base)).trigger('west_campfire'))).toEqual(['dialogue:R4-CAMPFIRE', `flag:${CAMPFIRE_SEEN}`]);
    expect(new WestRoadStory(ch2('west_road', [...base, CAMPFIRE_SEEN])).trigger('west_campfire')).toEqual([]);
    expect(new WestRoadStory(ch2('west_road', base.slice(0, -1))).trigger('west_campfire')).toEqual([]); // belum membawa fragmen
    expect(lines(campfireScript({ atGate: false, dragonTamed: true })).some(l => l.id === 'R4-CF-22D')).toBe(true);
    expect(lines(campfireScript({ atGate: false, dragonTamed: false })).some(l => /naga/.test(l.text))).toBe(false);
  });
  it('G7 (keputusan GD §8.2): bila terlewat karena Terbang, diputar di gerbang selatan Aveloria', () => {
    const base = [C2.depart, C2.farewell, C2.zira, C2.forest, C2.torvan, C2.veyrath, C2.fragments, DRAGON_TAMED];
    expect(kinds(new Chapter2Story(ch2('aveloria', base)).onStart())).toEqual(['dialogue:R4-CAMPFIRE-GATE', `flag:${CAMPFIRE_SEEN}`]);
    expect(new Chapter2Story(ch2('aveloria', [...base, CAMPFIRE_SEEN])).onStart()).toEqual([]);
    expect(new Chapter2Story(ch2('aveloria', [C2.depart])).onStart()).toEqual([]);
  });
  it('D6: penutup Veyrath "boleh pulang" + bunga di makam sekali sesudah Veyrath kalah', () => {
    expect(lines(C2_VEYRATH_OUTRO).map(l => l.text)).toContain('Iya. Kami yang terakhir. Jalannya aman. Kamu boleh pulang.');
    const before = new Chapter2Story(ch2('forest_2', [C2.forest, C2.torvan]));
    expect(kinds(before.interact('oath_grave'))).toEqual(['dialogue:R3-OATH-GRAVE', 'dialogue:R3-OATH-GRAVE-T']);
    const after = new Chapter2Story(ch2('forest_2', [C2.forest, C2.torvan, C2.tutorial, C2.veyrath]));
    expect(kinds(after.interact('oath_grave'))).toEqual(['dialogue:R4-GRAVE-FLOWERS', `flag:${GRAVE_FLOWERS_SEEN}`]);
    const seen = new Chapter2Story(ch2('forest_2', [C2.forest, C2.torvan, C2.tutorial, C2.veyrath, GRAVE_FLOWERS_SEEN]));
    expect(kinds(seen.interact('oath_grave'))).toEqual(['dialogue:R3-OATH-GRAVE']);
  });
  it('G6: baris ulang Velthia tidak lagi menyebut tujuan terang-terangan', () => {
    const t = JSON.stringify([new Chapter2Story(ch2('aveloria', [])).interact('velthia'), new Chapter2Story(ch2('aveloria', [C2.depart, C2.farewell])).interact('velthia')]);
    expect(t).not.toMatch(/Temui dia dulu|Surat pengantarmu sudah siap/);
  });
  it('lore naga: komentar Torvan saat Terbang tidak membocorkan pencipta dunia', () => {
    expect(JSON.stringify(R4_TORVAN_FLIGHT)).not.toMatch(/pencipta|menciptakan/i);
    expect(lines(R4_TORVAN_FLIGHT)).toHaveLength(3);
  });
});
