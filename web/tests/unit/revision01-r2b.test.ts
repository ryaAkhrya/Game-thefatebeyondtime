import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GEMA_UI } from '../../src/game/combat/gemaInfo';
import { YARIC_NEW_MOVE_CONFUSED_LINE, YARIC_NEW_MOVE_LINES, nextYaricNewMoveLine } from '../../src/game/dialogue/r2bLines';
import { resolvePendingMove } from '../../src/game/rpg/actions';
import { HOLLOWLING_REWARD } from '../../src/game/rpg/definitions';
import { PLAYER_MOVES } from '../../src/game/rpg/moves';
import { collectPendingMoves, moveBlurb, moveMeta, targetLabel } from '../../src/game/rpg/newMoveQueue';
import { applyReward, baseStatsAt, createCharacter } from '../../src/game/rpg/progression';
import { TORVAN_PROFILE } from '../../src/game/rpg/definitions';
import { createNewGameData, type GameStateData } from '../../src/game/systems/GameState';
import { REQUIRED_STATUS_IDS, STATUS_ICON_DEFS, collectActorStatuses, describeActorStatuses, statusLabel } from '../../src/ui/components/statusIconData';
import { partyName } from '../../src/ui/labels';

/** Persempit RpgResult ke cabang sukses (gagal = tes gagal). */
function ok(r: ReturnType<typeof resolvePendingMove>): GameStateData {
  if (!r.ok) throw new Error(r.message);
  return r.data;
}
const src = (p: string): string => readFileSync(resolve(__dirname, '../../src', p), 'utf8');

/** Yaric Lv6 dengan 3 jurus aktif (+ Torvan Lv1 dengan 3 jurus bawaan) — satu kemenangan Hollowling dari jurus tertunda. */
function fullSlots(withTorvan = false): GameStateData {
  const d = createNewGameData();
  const moves = ['ground_slam', 'tebas_kembar', 'tangkis_balik'];
  d.rpg.characters.C01 = { ...d.rpg.characters.C01!, level: 6, exp: 388, baseStats: baseStatsAt(6), moves: [...moves], knownMoves: [...moves], pendingMoves: [] };
  if (withTorvan) { d.party = ['C01', 'C03']; d.rpg.characters.C03 = createCharacter(TORVAN_PROFILE); }
  return d;
}

describe('R2b Poin 3: ikon status 7x7', () => {
  it('ke-13 status wajib punya ikon 7x7 + label; bertahan/tangkis ikut ada', () => {
    expect(REQUIRED_STATUS_IDS).toHaveLength(13);
    for (const id of [...REQUIRED_STATUS_IDS, 'defending', 'counter']) {
      const def = STATUS_ICON_DEFS[id];
      expect(def, id).toBeDefined();
      expect(def!.mask, id).toHaveLength(7);
      for (const row of def!.mask) expect(row, id).toHaveLength(7);
      expect(def!.label.length, id).toBeGreaterThan(0);
    }
  });
  it('label memakai nama Indonesia yang konsisten dengan popup', () => {
    expect(statusLabel('spd_down')).toBe('Lambat');
    expect(statusLabel('atk_up')).toBe('Serang+');
    expect(statusLabel('poison')).toBe('Racun');
    expect(statusLabel('aegis')).toBe('Perlindungan');
  });
  it('deskripsi kata tetap ada (aksesibilitas): sisa giliran per status, aegis tanpa angka, tangkis menggantikan bertahan', () => {
    const a = { statuses: [{ id: 'spd_down', turns: 2 }, { id: 'aegis', turns: 99 }], defending: true, counter: true };
    expect(describeActorStatuses(a)).toBe('Lambat 2, Perlindungan, Tangkis');
    expect(collectActorStatuses(a).map(s => s.id)).toEqual(['spd_down', 'aegis', 'counter']);
  });
});

describe('R2b Poin 5: antrean & keputusan Jurus Baru', () => {
  it('antrean mengikuti urutan party (C01 lalu partner), per jurus', () => {
    expect(collectPendingMoves(['C01', 'C03'], { C03: ['getah_lengket'], C01: ['pecah_zirah'] }))
      .toEqual([{ charId: 'C01', moveId: 'pecah_zirah' }, { charId: 'C03', moveId: 'getah_lengket' }]);
    expect(collectPendingMoves(['C01'], undefined)).toEqual([]);
    expect(collectPendingMoves(['C01'], {})).toEqual([]);
  });
  it('kemenangan dengan slot penuh menghasilkan jurus tertunda yang dibaca layar Jurus Baru', () => {
    const { data, receipt } = applyReward(fullSlots(true), { ...HOLLOWLING_REWARD, id: 'reward.test.r2b' });
    const queue = collectPendingMoves(data.party, receipt?.pending);
    expect(queue).toEqual([{ charId: 'C01', moveId: 'pecah_zirah' }, { charId: 'C03', moveId: 'getah_lengket' }]);
    expect(data.rpg.characters.C01!.pendingMoves).toEqual(['pecah_zirah']);
  });
  it('"Jangan pelajari" (forget=null) menjaga jurus aktif; lupakan menukar di slot yang sama', () => {
    const { data } = applyReward(fullSlots(), { ...HOLLOWLING_REWARD, id: 'reward.test.r2b' });
    const decline = ok(resolvePendingMove(data, 'C01', null)).rpg.characters.C01!;
    expect(decline.moves).toEqual(['ground_slam', 'tebas_kembar', 'tangkis_balik']);
    expect(decline.pendingMoves).toEqual([]);
    expect(decline.knownMoves).toContain('pecah_zirah');
    const forget = resolvePendingMove(data, 'C01', 'tebas_kembar');
    expect(ok(forget).rpg.characters.C01!.moves).toEqual(['ground_slam', 'pecah_zirah', 'tangkis_balik']);
    expect(forget.message).toBe('Tebas Kembar dilupakan. Pecah Zirah dipelajari.');
  });
  it('label C01 = ??? sebelum nama diketahui; target "yaric" tidak membocorkan nama', () => {
    expect(partyName('C01', false)).toBe('???');
    expect(partyName('C01', true)).toBe('Yaric');
    expect(targetLabel('yaric', false)).toBe('Kau');
    expect(targetLabel('yaric', true)).toBe('Yaric');
  });
  it('nama/MP/deskripsi hanya dari PLAYER_MOVES (awalan "N MP." dibuang karena MP tampil terpisah)', () => {
    expect(moveBlurb(PLAYER_MOVES.pecah_zirah)).toBe('Tebasan berat yang menurunkan DEF musuh selama 3 giliran.');
    expect(moveMeta(PLAYER_MOVES.getah_lengket, false)).toBe('Sihir · Satu musuh');
    const modal = src('ui/components/NewMoveModal.ts');
    for (const m of Object.values(PLAYER_MOVES)) expect(modal.includes(`'${m.name}'`), m.name).toBe(false);
  });
  it('baris "kok bisa?" di file data (R4: tiga varian bergilir), tanpa nama Yaric', () => {
    expect(YARIC_NEW_MOVE_CONFUSED_LINE.source).toBe('R4');
    expect(YARIC_NEW_MOVE_LINES).toHaveLength(3);
    for (const l of YARIC_NEW_MOVE_LINES) expect(l.text).not.toMatch(/yaric/i);
    const seen = [nextYaricNewMoveLine(), nextYaricNewMoveLine(), nextYaricNewMoveLine()].map(l => l.id);
    expect(new Set(seen).size).toBe(3);
    expect(src('ui/components/NewMoveModal.ts')).not.toContain('Tanganku');
  });
});

describe('R2b Poin 6: cut-in Gema Takdir', () => {
  it('nama Gema hanya didefinisikan di gemaInfo.ts (panel, scene, cut-in mengimpor dari sana)', () => {
    expect(Object.values(GEMA_UI).map(g => g.name)).toEqual(['Tebasan Tanpa Nama', 'Keajaiban Kecil', 'Titah Fajar']);
    for (const file of ['ui/components/GemaCutIn.ts', 'ui/components/BattlePanel.ts', 'game/scenes/BattleScene.ts']) {
      const text = src(file);
      for (const g of Object.values(GEMA_UI)) expect(text.includes(g.name), `${file}: ${g.name}`).toBe(false);
    }
  });
  it('cut-in C01 tidak menyebut "Yaric" tanpa flag nama (label karakter hanya untuk partner atau nama dikenal)', () => {
    const text = src('ui/components/GemaCutIn.ts');
    expect(text).toMatch(/opts\.actorId === 'C01' && !opts\.known\s*\?\s*'GEMA TAKDIR'/);
  });
});
