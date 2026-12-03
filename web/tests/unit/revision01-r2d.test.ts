import { describe, expect, it } from 'vitest';
import { DEV_PRESETS } from '../../src/game/systems/DevMode';
import { GameState, validateGameStateData, type GameStateData } from '../../src/game/systems/GameState';
import { Chapter2Story } from '../../src/game/story/Chapter2Story';
import { TempleStory } from '../../src/game/story/c3/temple';
import { C2 } from '../../src/game/story/chapter2Flags';
import { R2D_OATHGUARD_INTRO, R2D_VEYRATH_INTRO, R2D_VEYRATH_REPEAT, VEYRATH_TITLE } from '../../src/game/dialogue/r2dLines';
import { MOVE_REMINDER_FORTRESS, MOVE_REMINDER_GREETING, MOVE_REMINDER_NOTHING } from '../../src/game/dialogue/moveReminderLines';
import { relearnableMoves, reminderCandidates, hasRelearnable } from '../../src/game/rpg/moveReminder';
import { moveReminderActions } from '../../src/game/story/moveReminderStory';
import { relearnMove } from '../../src/game/rpg/actions';
import { CITIZENS } from '../../src/game/world/aveloria';
import { FORTRESS_INTERACTABLES, FORTRESS_STAGE } from '../../src/game/data/maps/fortress.map.mjs';
import type { StoryAction } from '../../src/game/story/Chapter1Story';

const preset = (id: string): GameStateData => DEV_PRESETS.find(p => p.id === id)!.build();
const stateOf = (d: GameStateData): GameState => { const gs = new GameState(); gs.load(d); return gs; };
const types = (a: StoryAction[]): string[] => a.map(x => x.type === 'dialogue' ? `dialogue:${x.script.id}` : x.type === 'bossIntro' ? `bossIntro:${x.stage}` : x.type === 'battle' ? `battle:${x.encounter}` : x.type === 'setFlag' ? `flag:${x.flag}` : x.type);

describe('R2d §10.1: intro sinematik Veyrath', () => {
  it('pertama kali: pementasan → dialog → flag → kamera kembali → battle', () => {
    const d = preset('c2_veyrath_intro');
    expect(validateGameStateData(d)).not.toBeNull();
    const actions = new Chapter2Story(stateOf(d)).trigger('forest2_veyrath');
    expect(types(actions)).toEqual(['bossIntro:start', 'dialogue:C2-07-INTRO', `flag:${C2.veyrathIntro}`, 'bossIntro:end', 'battle:veyrath']);
  });
  it('sesudah kalah: tanpa sinematik ulang, satu baris lalu battle', () => {
    const d = preset('c2_veyrath_intro'); d.flags[C2.veyrathIntro] = true;
    expect(validateGameStateData(d)).not.toBeNull();
    expect(types(new Chapter2Story(stateOf(d)).trigger('forest2_veyrath'))).toEqual(['dialogue:C2-07-REPEAT', 'battle:veyrath']);
  });
  it('R4 (D6): intro = kanon C2-07 L001–L006 diselingi tiga ucapan zirah; naskah R4 disetujui GD', () => {
    expect(VEYRATH_TITLE).toEqual({ name: 'Veyrath', subtitle: 'Penjaga yang Tak Pulang' });
    expect(R2D_VEYRATH_INTRO.nodes).toHaveLength(9);
    const canon = R2D_VEYRATH_INTRO.nodes.filter(n => n.type === 'line' && n.source === 'DIALOGUE_EVENTS').map(n => n.id);
    expect(canon).toEqual(['C2-07-L001', 'C2-07-L002', 'C2-07-L003', 'C2-07-L004', 'C2-07-L005', 'C2-07-L006']);
    for (const s of [R2D_VEYRATH_INTRO, R2D_VEYRATH_REPEAT]) for (const n of s.nodes) expect(n.type === 'line' && ['DIALOGUE_EVENTS', 'R4'].includes(n.source)).toBe(true);
    expect(R2D_VEYRATH_INTRO.nodes.filter(n => n.type === 'line' && n.label === 'Veyrath')).toHaveLength(3);
    expect(JSON.stringify(R2D_VEYRATH_INTRO)).not.toMatch(/Varlgrim|segel/i);
    // Oathguard: "???" sampai Velthia menyebut namanya (G5)
    const o = R2D_OATHGUARD_INTRO.nodes;
    expect(o[0]!.type === 'line' && o[0]!.label).toBe('???');
    expect(o[1]!.type === 'line' && o[1]!.text).toContain('Oathguard');
  });
});

describe('R2d §10.2: dialog Oathguard menggantikan toast', () => {
  it('pemicu Oathguard memutar dialog lalu battle, tanpa toast "Sosok berzirah"', () => {
    const d = preset('c3_oathguard');
    expect(validateGameStateData(d)).not.toBeNull();
    const actions = new TempleStory(stateOf(d)).trigger('temple_fight1');
    expect(types(actions)).toEqual(['dialogue:R2D-OATHGUARD', 'battle:temple_oathguard']);
    expect(R2D_OATHGUARD_INTRO.nodes).toHaveLength(6);
  });
});

describe('R2 (P2): NPC Pengingat Jurus', () => {
  const full = (): GameStateData => {
    const d = preset('c4_start');
    const v = d.rpg.characters.C02!;
    d.rpg.characters.C02 = { ...v, moves: ['velthia_mend', 'velthia_ward', 'velthia_bloom'], knownMoves: ['velthia_pulse', 'velthia_mend', 'velthia_ward', 'velthia_bloom'], pendingMoves: [] };
    return d;
  };
  it('hanya menawarkan jurus yang dikenal tetapi tidak aktif dan tidak sedang menunggu', () => {
    const d = full();
    expect(relearnableMoves(d, 'C02')).toEqual(['velthia_pulse']);
    d.rpg.characters.C02!.pendingMoves = ['velthia_concord'];
    expect(relearnableMoves(d, 'C02')).toEqual(['velthia_pulse']);
    const c = reminderCandidates(d).find(x => x.id === 'C02')!;
    expect(c.full).toBe(true);
  });
  it('slot penuh wajib memilih yang dilupakan; yang dilupakan tetap bisa diingat lagi', () => {
    const d = full();
    expect(relearnMove(d, 'C02', 'velthia_pulse', null).ok).toBe(false);
    const r = relearnMove(d, 'C02', 'velthia_pulse', 'velthia_bloom');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.rpg.characters.C02!.moves).toEqual(['velthia_mend', 'velthia_ward', 'velthia_pulse']);
    expect(relearnableMoves(r.data, 'C02')).toEqual(['velthia_bloom']);
    expect(validateGameStateData(r.data)).not.toBeNull();
  });
  it('NPC: sapa + buka overlay bila ada yang bisa diingat; bila tidak, hanya menyapa', () => {
    const d = full();
    expect(hasRelearnable(d)).toBe(true);
    expect(types(moveReminderActions(d, 'aveloria'))).toEqual([`dialogue:${MOVE_REMINDER_GREETING.id}`, 'moveReminder']);
    expect(types(moveReminderActions(d, 'fortress'))).toEqual([`dialogue:${MOVE_REMINDER_FORTRESS.id}`, `dialogue:${MOVE_REMINDER_GREETING.id}`, 'moveReminder']);
    const none = preset('c1_aveloria');
    expect(types(moveReminderActions(none, 'aveloria'))).toEqual([`dialogue:${MOVE_REMINDER_NOTHING.id}`]);
  });
  it('ditempatkan di Aveloria (Bab I–II) dan di perkemahan kurir Benteng (Bab IV)', () => {
    expect(CITIZENS.some(c => c.id === 'move_reminder' && c.task === 'sage')).toBe(true);
    const it = FORTRESS_INTERACTABLES.find(i => i.id === 'move_reminder')!;
    const r = FORTRESS_STAGE.reminder;
    expect(it).toBeTruthy();
    expect(r.x >= it.x && r.x <= it.x + it.w && r.y >= it.y && r.y <= it.y + it.h + 14).toBe(true);
  });
  it('preset F9 baru untuk main langsung R2d tersedia', () => {
    for (const id of ['c2_veyrath_intro', 'c3_oathguard']) expect(DEV_PRESETS.some(p => p.id === id)).toBe(true);
  });
});
