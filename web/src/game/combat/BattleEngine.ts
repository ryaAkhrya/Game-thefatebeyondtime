import { ITEMS } from '../rpg/definitions';
import { changeItem, itemUseReason, useConsumable } from '../rpg/inventory';
import { VELTHIA_SKILL_INFO, VELTHIA_TUNING, bloomAmount, isVelthiaCommand, mendAmount, pulseDamage, velthiaSkillsAtLevel, wardAmount, type VelthiaCommand } from '../rpg/velthia';
import { PLAYER_MOVES } from '../rpg/moves';
import { AEGIS_COMMAND, GRAVORN_COMMANDS, RIFTBORN_COMMANDS, VARLGRIM_COMMANDS, type VarlgrimCommand } from '../story/chapter4Flags';
import { AEGIS, aegisStress, stressLevel } from './aegis';
import { C4_POWER, gravornNext, riftbornNext, type GravornCommand, type RiftbornCommand } from './c4Enemies';
import { R5C_NAMES } from './r5cEnemies';
import { LEAD_IN, VARLGRIM, isPlainCommand, varlgrimNext, varlgrimPhaseFor, varlgrimPlainFallback, type VarlgrimPhase } from './varlgrim';
/** Pure combat model. All balance values are DRAFT, independent of Phaser and wall-clock time. */
export interface Stats { HP: number; MP: number; ATK: number; DEF: number; MAG: number; MDEF: number; SPD: number }
/**
 * shield: menyerap `amount` kerusakan sebelum HP (Ward). regen: pulihkan `amount` HP di akhir giliran pemilik.
 * concord: serangan berikutnya Yaric x1.5. chrono_guard: kerusakan masuk x0.5.
 * aegis (Chapter IV): perisai Perlindungan; tidak berkurang per giliran, tidak dapat di-dispel/diganti, hanya dihabiskan oleh ancaman besar.
 */
export type StatusId = 'poison' | 'stun' | 'atk_up' | 'def_up' | 'shield' | 'regen' | 'concord' | 'chrono_guard' | 'aegis'
  /** R2 (K6): debuff baru. */
  | 'spd_down' | 'atk_down' | 'def_down' | 'acc_down';
/** R2: jurus kroco (dipilih AI berbobot) dan jurus status tambahan boss/musuh Bab IV. Nama perintah = nama niat. */
export const KROCO_COMMANDS = ['jerit_hampa', 'tarikan_bayang', 'spora', 'akar_jerat', 'kulit_kayu', 'kilat_wisp', 'silau', 'desis_dingin', 'hantam_sumpah',
  // R5c (K5): bandit, kroco baru, elit
  'gertak', 'tebas_golok', 'pisau_beracun', 'ayunan_lebar', 'tegak_kuda', 'seruduk', 'cangkang_lumut', 'gigitan', 'langkah_bayang',
  'cakar_senja', 'duri_berbisa', 'kabut_pucat', 'nyala_ulang'] as const;
export const BOSS_EXTRA_COMMANDS = ['lolongan', 'sumpah_penjaga', 'getar_lantai', 'silau_retak'] as const;
export type KrocoCommand = (typeof KROCO_COMMANDS)[number];
export type BossExtraCommand = (typeof BOSS_EXTRA_COMMANDS)[number];
/** R2: jurus pemain baru (Yaric/Torvan) dan Gema Takdir. */
export type R2PlayerCommand = 'tebas_kembar' | 'tangkis_balik' | 'pecah_zirah' | 'getah_lengket' | 'gema_takdir';
export interface StatusEffect { id: StatusId; turns: number; /** hanya shield (sisa serap) dan regen (HP per giliran) */ amount?: number }
export type ChronolithIntent = 'chrono_sweep' | 'chrono_charge' | 'chrono_slam' | 'chrono_guard' | 'chrono_rewind';
export type Intent = 'strike' | 'windup' | 'sweep' | 'recover' | 'knight_strike' | 'knight_guard' | 'knight_thrust' | 'knight_recover' | 'oath_strike' | 'oath_brace' | ChronolithIntent | VarlgrimCommand | RiftbornCommand | GravornCommand | KrocoCommand | BossExtraCommand;
export interface BattleActor {
  id: string; name: string; side: 'player' | 'enemy'; stats: Stats;
  hp: number; mp: number; defending: boolean; statuses: StatusEffect[];
  skills?: string[];
  /** Boss intention survives the full player response turn; presentation only reads it. */
  intent?: Intent;
  /** Chronolith/Oathguard/Varlgrim/Riftborn/Gravorn: penghitung pola deterministik (tanpa RNG). */
  aiStep?: number;
  /** Chronolith: fase 1/2 (fase 2 di HP <= 50%). Varlgrim: fase 1 Keeper, 2 Distortion, 3 Meteor. */
  phase?: VarlgrimPhase;
  /** Chronolith: jumlah hantaman yang sudah ditelegraf (rotasi target). */
  slams?: number;
  /** Chronolith/Varlgrim/Gravorn/Riftborn: target serangan yang sudah ditelegraf (ada sampai serangannya jatuh). */
  intentTargetId?: string; intentTargetName?: string;
  /** Varlgrim: aksi biasa sejak meteor terakhir. Riftborn Penguji: lash sejak surge. */
  calm?: number;
  /** Rotasi target/aksi deterministik (Varlgrim, Riftborn, Gravorn). */
  rot?: number;
  /** Velthia: muatan Perlindungan, 0 atau 1. undefined = tidak ada ancaman besar dalam pertarungan ini. */
  aegis?: number;
  /** Riftborn Penguji (fortress_aegis_trial): rift_surge mematikan tanpa Perlindungan. */
  lethalSurge?: boolean;
  /** R2 (K7): gauge Gema Takdir 0..100 (pemain). Reset tiap battle (P4). */
  gema?: number;
  /** R2: Tangkis Balik aktif sampai aksi pemilik berikutnya (seperti `defending`). */
  counter?: boolean;
  /** R2: baru saja terkena Stun; kebal Stun sampai aksi normal berikutnya selesai. */
  stunGuard?: boolean;
  /** R2: aksi terakhir (AI kroco: tidak memakai jurus khusus dua kali berturut-turut). */
  lastCmd?: string;
  /** R2: jurus sekali-per-battle yang sudah dipakai (Lolongan, Sumpah Penjaga, Getar Lantai, Silau Retak). */
  once?: string[];
}
export type EnemyCommand = 'boss_windup' | 'boss_sweep' | 'boss_recover' | 'knight_guard' | 'knight_thrust' | 'knight_recover' | 'oath_brace' | ChronolithIntent | VarlgrimCommand | RiftbornCommand | GravornCommand | KrocoCommand | BossExtraCommand;
export type Command = 'attack' | 'ground_slam' | 'ranting_nakal' | 'bukan_aku' | 'tunas_bandel' | 'potion' | 'defend' | 'run' | 'stunned' | VelthiaCommand | typeof AEGIS_COMMAND | EnemyCommand | R2PlayerCommand;
export type Outcome = 'victory' | 'defeat' | 'escaped' | null;
export interface PendingAction { token: number; actorId: string; command: Command; targetId?: string; impacted: boolean }
export interface BattleTick { actorId: string; kind: 'poison' | 'regen'; amount: number }
/** Jendela ancaman mematikan (meteor Varlgrim atau surge Riftborn Penguji). Hanya ada bila roster memuatnya. */
export interface MeteorWindow {
  /** true dari meteor_call/rift_gather sampai dampak jatuh */
  open: boolean;
  /** Velthia sudah menyelesaikan aksi (bukan terhenti) sejak telegraf */
  velthiaActed: boolean;
  calls: number; holds: number; falls: number;
}
export interface BattleState {
  actors: BattleActor[]; order: string[]; cursor: number; turn: number;
  items: Record<string, number>; allowRun: boolean; outcome: Outcome;
  pending: PendingAction | null; log: string[];
  /** Efek akhir giliran dari finish() terakhir (racun/regen) untuk presenter. */
  ticks: BattleTick[];
  meteor?: MeteorWindow;
  /** Chapter IV: Potion boleh membangkitkan sekutu tumbang (jalur pemulihan Velthia; lihat ULTIMATE_SHIELD_MECHANIC.md). */
  revivePotion?: true;
  /** R2: tanda SPD turun saat urutan terakhir dihitung; berubah = urutan dihitung ulang di awal ronde berikutnya. */
  orderSig?: string;
  /** R2: urutan baru saja digeser boss (rewind, time_bind); ronde berikutnya memakai urutan itu apa adanya. */
  orderLocked?: boolean;
  /** R2: battle Hollowling pertama (tutorial): Hollowling hanya Cakar + satu Jerit Hampa. */
  tutorial?: true;
}
/** Satu efek pada satu target; presenter memutar sesuai `kind`. */
export interface EffectResult {
  targetId: string;
  kind: 'damage' | 'heal' | 'shield' | 'regen' | 'buff' | 'mp' | 'guard' | 'shift' | 'telegraph' | 'none' | 'meteor' | 'aegis' | 'revive'
    /** R2 (D1): serangan meleset; `debuff` = status buruk terpasang. */
    | 'miss' | 'debuff';
  amount: number; absorbed?: number; status?: StatusId;
  /** R2 (D1): kerusakan kritis. */
  crit?: boolean;
  /** R2: balasan Tangkis Balik. */
  counter?: boolean;
  /** kind 'meteor': tingkat tekanan pada perisai (0 = tidak ada perisai/tewas, 1..3 makin berat) */
  stress?: 0 | 1 | 2 | 3;
  /** kind 'meteor': anggota tewas karena tidak berperlindungan */
  lethal?: boolean;
  /** kind 'heal' dari Potion yang membangkitkan */
  revived?: boolean;
}
/** Petunjuk frame BattleAtlas: kunci standar atau khusus (cast/heal/shield/summon/guard/special; plant/raise khusus Varlgrim). */
export type FrameKeyHint = 'attack' | 'anticipation' | 'cast' | 'heal' | 'shield' | 'summon' | 'guard' | 'special' | 'idle_a' | 'plant' | 'raise';
/** Laporan jendela ancaman besar untuk presenter (kamera, VFX, SFX, banner). */
export interface MeteorReport {
  event: 'call' | 'hold' | 'fall' | 'aegis_cast';
  /** 'meteor' (Varlgrim) atau 'surge' (Riftborn Penguji) */
  source: 'meteor' | 'surge';
  /** id anggota yang bernaung di bawah perisai pada saat peristiwa */
  protectedIds: string[];
  /** event 'fall': true bila ada anggota yang tewas karena tidak berperlindungan */
  lethal: boolean;
  /** event 'fall': total HP yang diselamatkan perisai */
  savedHp: number;
  /** event 'fall': tekanan terbesar 0..3 */
  stressMax: 0 | 1 | 2 | 3;
  /** muatan Perlindungan Velthia sesudah peristiwa (0/1) */
  charge: 0 | 1;
}
export interface ImpactResult {
  /** HP nyata yang berubah pada `targetId` (kerusakan setelah serapan, atau pemulihan). */
  amount: number; targetId: string; text: string;
  actorId: string; command: Command; skillId?: string; frameKey: FrameKeyHint;
  targetIds: string[]; effects: EffectResult[]; absorbed: number;
  /** chrono_charge / keeper_stance / fracture_mark / gravorn_brace: target & serangan berikutnya. chrono_rewind: urutan giliran baru. */
  telegraph?: { targetId: string; next: Intent };
  order?: string[];
  /** phase_shift Varlgrim: fase baru. */
  phase?: VarlgrimPhase;
  /** meteor_call / meteor_hold / meteor_fall / velthia_aegis (dan rift_gather/rift_surge pada uji). */
  meteor?: MeteorReport;
  /** anggota yang bangkit pada aksi ini (phase_shift ke fase 3, atau Potion). */
  revived?: string[];
}
export const GROUND_SLAM = { cost: 4, power: 1.65 } as const;
export const POTION_HEAL = ITEMS.potion!.healHP!;
export const YARIC_STATS: Stats = { HP: 96, MP: 12, ATK: 20, DEF: 8, MAG: 5, MDEF: 7, SPD: 10 };
export const HOLLOWLING_STATS: Stats = { HP: 112, MP: 0, ATK: 19, DEF: 6, MAG: 3, MDEF: 5, SPD: 7 };
export const TORVAN_SKILL_COST = { ranting_nakal: 3, bukan_aku: 2, tunas_bandel: 4 } as const;
/** R2 (D1, P5): kena/kritis untuk serangan fisik DAN sihir. Lihat R2_BATTLE_DESIGN.md par. 2. DRAFT, disetel lewat simulasi. */
export const HIT = { base: 95, perSpd: 2, min: 75, max: 99, accDown: 20, floor: 55, crit: 0.06, critMult: 1.5 } as const;
/** R2 (K6): pengali status. */
export const STATUS_MULT = { spdDown: 0.7, atkDown: 0.75, defDown: 0.75, atkUp: 1.25, defUp: 1.25 } as const;
/** R2: durasi standar debuff baru; pada boss debuff dipangkas ke `boss`. */
export const STATUS_TURNS = { debuff: 3, boss: 2 } as const;
/** R2 (K7, P4): pengisian Gema Takdir. Gauge reset tiap battle. */
export const GEMA = { max: 100, takenScale: 80, hit: 6, crit: 12, support: 5, allyKo: 20 } as const;
/** R2: angka jurus pemain baru. */
export const R2_POWER = { tebasKembar: 0.8, tangkisCounter: 0.8, pecahZirah: 1.2, getahLengket: 0.6, tanpaNama: 2.0, keajaibanHeal: 0.4, keajaibanRegen: 0.06, titahFajar: 2.4 } as const;
/** R2: angka jurus kroco baru. */
export const KROCO_POWER = { tarikanBayang: 0.7, tarikanDrain: 0.5, kilatWisp: 1.0, hantamSumpah: 0.9, hantamStun: 0.35 } as const;
/** R5c (K5): angka jurus musuh baru (DRAF, lihat combat/r5cEnemies.ts). */
export const R5C_POWER = { tebasGolok: 1.3, pisauBeracun: 0.75, ayunanLebar: 1.15, seruduk: 1.2, gigitan: 0.9, gigitanSlow: 0.4,
  cakarSenja: 1.0, duriBerbisa: 0.8, langkahBayang: 0.18, nyalaUlang: 0.08 } as const;
/** Boss: kebal Stun (P6) dan debuff paling lama STATUS_TURNS.boss. */
export const BOSS_IDS: ReadonlySet<string> = new Set(['B01', 'B02', 'B03', 'C04']);
/** Musuh berpola tetap (boss + Bab IV): serangannya tidak bisa meleset/kritis agar telegraf tetap adil. */
const PATTERNED_ENEMIES: ReadonlySet<string> = new Set(['B01', 'B02', 'B03', 'C04', 'M04', 'M06']);
const DEBUFFS: ReadonlySet<StatusId> = new Set<StatusId>(['spd_down', 'atk_down', 'def_down', 'acc_down', 'poison', 'stun']);
const OPPOSITE: Partial<Record<StatusId, StatusId>> = { atk_up: 'atk_down', atk_down: 'atk_up', def_up: 'def_down', def_down: 'def_up' };
const has = (a: BattleActor, id: StatusId): boolean => a.statuses.some(s => s.id === id);
/** SPD efektif (SPD turun). */
export const effectiveSpd = (a: BattleActor): number => a.stats.SPD * (has(a, 'spd_down') ? STATUS_MULT.spdDown : 1);
/** Peluang kena (persen) sebelum roll. */
export function hitChance(attacker: BattleActor, target: BattleActor): number {
  const raw = Math.max(HIT.min, Math.min(HIT.max, HIT.base + (effectiveSpd(attacker) - effectiveSpd(target)) * HIT.perSpd));
  return has(attacker, 'acc_down') ? Math.max(HIT.floor, raw - HIT.accDown) : raw;
}
/** R2: kroco memilih jurus berbobot. Basic diletakkan di tengah agar RNG 0.5 (tes lama) selalu memilih serangan biasa. */
export interface KrocoMove { cmd: Command; w: number; kind: 'basic' | 'debuff' | 'buff' | 'special'; status?: StatusId }
export const KROCO_MOVES: Readonly<Record<'M01' | 'M02' | 'M03' | 'M05' | 'M07' | 'M08' | 'M09' | 'M10' | 'M11' | 'M01E' | 'M02E' | 'M03E', readonly KrocoMove[]>> = {
  M01: [{ cmd: 'jerit_hampa', w: 25, kind: 'debuff', status: 'spd_down' }, { cmd: 'attack', w: 50, kind: 'basic' }, { cmd: 'tarikan_bayang', w: 25, kind: 'special' }],
  M02: [{ cmd: 'spora', w: 25, kind: 'debuff', status: 'poison' }, { cmd: 'akar_jerat', w: 20, kind: 'debuff', status: 'spd_down' }, { cmd: 'attack', w: 40, kind: 'basic' }, { cmd: 'kulit_kayu', w: 15, kind: 'buff', status: 'def_up' }],
  M03: [{ cmd: 'silau', w: 30, kind: 'debuff', status: 'acc_down' }, { cmd: 'kilat_wisp', w: 50, kind: 'basic' }, { cmd: 'desis_dingin', w: 20, kind: 'debuff', status: 'atk_down' }],
  M05: [{ cmd: 'hantam_sumpah', w: 30, kind: 'special' }, { cmd: 'attack', w: 45, kind: 'basic' }, { cmd: 'oath_brace', w: 25, kind: 'buff', status: 'def_up' }],
  // R5c (K5). M09 Kepala Bandit memakai pola tetap (lihat planKroco), tabel hanya cadangan.
  M07: [{ cmd: 'gertak', w: 25, kind: 'debuff', status: 'atk_down' }, { cmd: 'attack', w: 50, kind: 'basic' }, { cmd: 'tebas_golok', w: 25, kind: 'special' }],
  M08: [{ cmd: 'pisau_beracun', w: 30, kind: 'special' }, { cmd: 'attack', w: 50, kind: 'basic' }, { cmd: 'silau', w: 20, kind: 'debuff', status: 'acc_down' }],
  M09: [{ cmd: 'gertak', w: 25, kind: 'debuff', status: 'atk_down' }, { cmd: 'attack', w: 50, kind: 'basic' }, { cmd: 'ayunan_lebar', w: 25, kind: 'special' }],
  M10: [{ cmd: 'cangkang_lumut', w: 20, kind: 'buff', status: 'def_up' }, { cmd: 'attack', w: 50, kind: 'basic' }, { cmd: 'seruduk', w: 30, kind: 'special' }],
  M11: [{ cmd: 'gigitan', w: 35, kind: 'special' }, { cmd: 'attack', w: 45, kind: 'basic' }, { cmd: 'langkah_bayang', w: 20, kind: 'buff', status: 'shield' }],
  M01E: [{ cmd: 'cakar_senja', w: 35, kind: 'special' }, { cmd: 'attack', w: 40, kind: 'basic' }, { cmd: 'tarikan_bayang', w: 25, kind: 'special' }],
  M02E: [{ cmd: 'duri_berbisa', w: 30, kind: 'special' }, { cmd: 'attack', w: 45, kind: 'basic' }, { cmd: 'kulit_kayu', w: 25, kind: 'buff', status: 'def_up' }],
  M03E: [{ cmd: 'kabut_pucat', w: 25, kind: 'special' }, { cmd: 'kilat_wisp', w: 50, kind: 'basic' }, { cmd: 'nyala_ulang', w: 25, kind: 'buff', status: 'regen' }],
};
/** R5c: pola tetap Kepala Bandit (tertelegraf lewat niat). Di HP <= 50% sekali memasang Tegak Kuda-kuda (DEF naik). */
export const BANDIT_CHIEF_PATTERN = ['gertak', 'attack', 'ayunan_lebar', 'attack'] as const;
export const isKroco = (id: string): id is keyof typeof KROCO_MOVES => Object.hasOwn(KROCO_MOVES, id);
/** Serangan fisik musuh yang memicu Tangkis Balik. */
const PHYSICAL_ENEMY: ReadonlySet<string> = new Set(['attack', 'boss_sweep', 'knight_thrust', 'chrono_slam', 'chrono_sweep', 'keeper_strike', 'gravorn_heave', 'gravorn_crush', 'tarikan_bayang', 'hantam_sumpah',
  'tebas_golok', 'pisau_beracun', 'ayunan_lebar', 'seruduk', 'gigitan', 'cakar_senja', 'duri_berbisa']);
/** Perintah pemain dengan tabel jurus R2 generik (MP + jurus aktif). Ground Slam/Torvan/Velthia memakai jalurnya sendiri. */
const R2_MOVES: ReadonlySet<string> = new Set(['tebas_kembar', 'tangkis_balik', 'pecah_zirah', 'getah_lengket']);
/** Pola Chronolith DRAFT: tiap `chrono_charge` selalu diikuti satu ronde pemain penuh sebelum `chrono_slam`. */
export const CHRONOLITH = {
  phase1: ['chrono_sweep', 'chrono_charge', 'chrono_slam', 'chrono_guard', 'chrono_sweep', 'chrono_charge', 'chrono_slam', 'chrono_rewind'] as readonly ChronolithIntent[],
  phase2: ['chrono_charge', 'chrono_slam', 'chrono_sweep', 'chrono_rewind'] as readonly ChronolithIntent[],
  phaseThreshold: 0.5,
  slamPower: { 1: 2.3, 2: 2.7 }, sweepPower: { 1: 0.9, 2: 1.1 },
  guardReduction: 0.5, guardTurns: 2,
} as const;
const NAMES: Record<string, string> = { ...R5C_NAMES, C01: 'Yaric', C02: 'Velthia', C03: 'Torvan', C04: 'Varlgrim', M01: 'Hollowling', M02: 'Briaroot', M03: 'Wisplet', M04: 'Gravorn', M05: 'Oathguard', M06: 'Riftborn', B01: 'Mournfang', B02: 'Veyrath', B03: 'Chronolith' };
/** Semua perintah musuh Bab IV (nama sama dengan niat). */
const C4_ENEMY_COMMANDS: ReadonlySet<string> = new Set<string>([...VARLGRIM_COMMANDS, ...RIFTBORN_COMMANDS, ...GRAVORN_COMMANDS]);
export const isC4EnemyCommand = (c: string): boolean => C4_ENEMY_COMMANDS.has(c);
/** Perintah yang HANYA boleh dijalankan musuh. */
const isEnemyOnlyCommand = (c: string): boolean => c.startsWith('boss_') || c.startsWith('knight_') || c.startsWith('chrono_') || c.startsWith('oath_') || C4_ENEMY_COMMANDS.has(c)
  || (KROCO_COMMANDS as readonly string[]).includes(c) || (BOSS_EXTRA_COMMANDS as readonly string[]).includes(c);

export function actor(id: string, side: BattleActor['side'], stats: Stats): BattleActor {
  return { id, name: NAMES[id] ?? id, side, stats: { ...stats }, hp: stats.HP, mp: stats.MP, defending: false, statuses: [],
    skills: id === 'C01' ? ['ground_slam'] : id === 'C03' ? ['ranting_nakal', 'bukan_aku'] : id === 'C02' ? velthiaSkillsAtLevel(10) : [],
    ...(side === 'player' ? { gema: 0 } : {}),
    ...(id === 'B01' ? { intent: 'strike' as const } : id === 'B02' ? { intent: 'knight_strike' as const } 
      : id === 'B03' ? { intent: 'chrono_sweep' as const, aiStep: 0, phase: 1 as const, slams: 0 }
      : id === 'C04' ? { intent: 'keeper_stance' as const, aiStep: 1, phase: 1 as const, calm: 0, rot: 0 }
      : id === 'M06' ? { intent: 'rift_lash' as const, aiStep: 1, calm: 0, rot: 0 }
      : id === 'M04' ? { intent: 'gravorn_heave' as const, aiStep: 1, rot: 0 } : {}) };
}

/** SPD descending; equal speeds use stable lexical actor ID (no locale-dependent sorting). */
export function turnOrder(actors: readonly BattleActor[], includeDown = false): string[] {
  return [...actors].filter(a => includeDown || a.hp > 0).sort((a, b) => effectiveSpd(b) - effectiveSpd(a) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)).map(a => a.id);
}

/** R2b (P7): slot strip urutan giliran untuk UI (mengekspos sisa ronde ini + pratinjau ronde berikutnya tanpa mengubah mesin). */
export interface TurnQueueSlot { actorId: string; roundOffset: number; active: boolean }
export function turnQueuePreview(state: Pick<BattleState, 'actors' | 'order' | 'cursor' | 'outcome' | 'orderLocked'>, limit = 6): TurnQueueSlot[] {
  if (state.outcome || limit <= 0) return [];
  const alive = new Set(state.actors.filter(a => a.hp > 0).map(a => a.id));
  if (alive.size === 0) return [];
  const out: TurnQueueSlot[] = [];
  for (let i = state.cursor; i < state.order.length && out.length < limit; i++) {
    const id = state.order[i]!;
    if (alive.has(id)) out.push({ actorId: id, roundOffset: 0, active: out.length === 0 });
  }
  const natural = turnOrder(state.actors);
  const locked = state.orderLocked ? state.order.filter(id => alive.has(id)) : natural;
  for (let round = 1; out.length < limit; round++) {
    const seq = round === 1 ? locked : natural;
    if (!seq.length) break;
    for (const id of seq) {
      if (out.length >= limit) break;
      out.push({ actorId: id, roundOffset: round, active: false });
    }
  }
  return out;
}

const guardMult = (target: BattleActor): number => target.statuses.some(s => s.id === 'chrono_guard') ? CHRONOLITH.guardReduction : 1;
export function damage(attacker: BattleActor, target: BattleActor, power = 1): number {
  const atk = attacker.stats.ATK * (attacker.statuses.some(s => s.id === 'concord') ? VELTHIA_TUNING.concordMult : attacker.statuses.some(s => s.id === 'atk_up') ? STATUS_MULT.atkUp : 1)
    * (has(attacker, 'atk_down') ? STATUS_MULT.atkDown : 1);
  const def = target.stats.DEF * (target.statuses.some(s => s.id === 'def_up') ? STATUS_MULT.defUp : 1) * (has(target, 'def_down') ? STATUS_MULT.defDown : 1);
  return Math.max(1, Math.floor(Math.max(1, atk * power - def * 0.5) * (target.defending ? 0.5 : 1) * guardMult(target)));
}
/** Serangan sihir musuh Bab IV (MAG vs MDEF). Defend tetap memotong separuh; Ward menyerap lewat applyDamage. */
export function magicDamage(attacker: BattleActor, target: BattleActor, power = 1): number {
  return Math.max(1, Math.floor(Math.max(1, attacker.stats.MAG * power - target.stats.MDEF * 0.55) * (target.defending ? 0.5 : 1) * guardMult(target)));
}

/** Terapkan kerusakan: selubung (shield) menyerap dulu, sisanya mengurangi HP. Satu pintu untuk semua serangan. */
export function applyDamage(target: BattleActor, raw: number): { hp: number; absorbed: number } {
  let absorbed = 0;
  const shield = target.statuses.find(s => s.id === 'shield');
  if (shield && raw > 0) {
    absorbed = Math.min(Math.max(0, shield.amount ?? 0), raw);
    shield.amount = (shield.amount ?? 0) - absorbed;
    if (shield.amount <= 0) target.statuses = target.statuses.filter(s => s !== shield);
  }
  const hp = Math.min(target.hp, raw - absorbed);
  target.hp -= hp;
  return { hp, absorbed };
}
/** Selubung yang dapat dipakai ulang (Ward): muat ulang, tidak menumpuk. Bukan Perlindungan (status `aegis`). */
export function addShield(target: BattleActor, amount: number, turns: number): void {
  if (!Number.isInteger(turns) || turns < 1 || !Number.isFinite(amount) || amount < 1) throw new Error('Invalid shield');
  const existing = target.statuses.find(s => s.id === 'shield');
  if (existing) { existing.amount = Math.max(existing.amount ?? 0, Math.floor(amount)); existing.turns = Math.max(existing.turns, turns); }
  else target.statuses.push({ id: 'shield', turns, amount: Math.floor(amount) });
}

/** Deterministic tutorial strike or Mournfang's visible intent; no criticals or surprise specials. */
export function enemyAI(enemy?: Pick<BattleActor, 'intent'>): Command {
  const i = enemy?.intent;
  return i === 'windup' ? 'boss_windup' : i === 'sweep' ? 'boss_sweep' : i === 'recover' ? 'boss_recover'
    : i === 'knight_guard' ? 'knight_guard' : i === 'knight_thrust' ? 'knight_thrust' : i === 'knight_recover' ? 'knight_recover'
    : i === 'oath_brace' ? 'oath_brace' : i && C4_ENEMY_COMMANDS.has(i) ? i as EnemyCommand : i?.startsWith('chrono_') ? i as ChronolithIntent
    : i && ((KROCO_COMMANDS as readonly string[]).includes(i) || (BOSS_EXTRA_COMMANDS as readonly string[]).includes(i)) ? i as EnemyCommand : 'attack';
}

export function intentHint(enemy: Pick<BattleActor, 'intent'> & { intentTargetName?: string }, ctx?: { aegisCovered?: boolean }): string {
  const who = enemy.intentTargetName ?? 'salah satu dari kalian';
  const covered = ctx?.aegisCovered ? ' Perisai Perlindungan sudah menaungi kalian; bertahanlah sampai dampak.' : '';
  if (enemy.intent === 'sweep') return 'Sapuan berat berikutnya. Bertahan atau Ground Slam!';
  if (enemy.intent === 'recover') return 'Mournfang goyah. Ada waktu untuk menyerang atau memulihkan HP.';
  if (enemy.intent === 'knight_thrust') return 'Veyrath mengarah ke Torvan. Lindungi dia atau pecahkan kuda-kudanya dengan sihir!';
  if (enemy.intent === 'knight_recover') return 'Veyrath menarik bilahnya. Jalan terbuka untuk serangan.';
  if (enemy.intent === 'oath_brace') return 'Oathguard menegakkan perisai. Sihir menembus pertahanannya.';
  // R5c (K5) — teks DRAF dari R5C_DRAFT.md §1f
  if (enemy.intent === 'ayunan_lebar') return 'Kepala Bandit menarik beberapa anak panah sekaligus. Hujan panah berikutnya mengenai seluruh barisan. Bertahan!';
  if (enemy.intent === 'gertak') return `Bandit membentak ke arah ${who}. Serangan sasarannya akan melemah (ATK turun).`;
  if (enemy.intent === 'tegak_kuda') return 'Kepala Bandit menancapkan kakinya. Pertahanannya akan naik sebentar; sihir lebih ampuh.';
  if (enemy.intent === 'tebas_golok') return `Golok terangkat tinggi ke arah ${who}. Tebasan berat menyusul.`;
  if (enemy.intent === 'pisau_beracun') return `Ujung pisaunya basah dan kehijauan, mengincar ${who}. Hati-hati racun.`;
  if (enemy.intent === 'seruduk') return `Kumbang Lumut merendahkan tanduknya ke arah ${who}.`;
  if (enemy.intent === 'cangkang_lumut' || enemy.intent === 'kulit_kayu') return 'Musuh akan mengeraskan diri. Sihir menembus pertahanannya.';
  if (enemy.intent === 'gigitan') return `Rubah Bayang mengendap, mengincar ${who}.`;
  if (enemy.intent === 'langkah_bayang') return 'Rubah Bayang mulai berkedip seperti bayangan. Serangan berikutnya akan sebagian terserap.';
  if (enemy.intent === 'cakar_senja') return `Cakar Hollowling Senja membara, mengincar ${who}. Kena = melambat.`;
  if (enemy.intent === 'duri_berbisa') return `Duri merah Briaroot Duri bergetar ke arah ${who}. Hati-hati racun.`;
  if (enemy.intent === 'kabut_pucat') return 'Wisplet Pucat mengembuskan kabut putih. Akurasi seluruh barisan akan turun.';
  if (enemy.intent === 'nyala_ulang') return 'Wisplet Pucat akan menyala ulang dan memulihkan diri perlahan. Habisi selagi bisa.';
  if (enemy.intent === 'chrono_sweep') return 'Chronolith menyiapkan sapuan lengan ke seluruh barisan. Lebih ringan, tetapi mengenai semua.';
  if (enemy.intent === 'chrono_charge') return 'Chronolith mengumpulkan waktu di intinya. Hantaman berat menyusul setelah ini.';
  if (enemy.intent === 'chrono_slam') return `Hantaman berat mengarah ke ${enemy.intentTargetName ?? 'salah satu dari kalian'}! Pasang selubung, bertahan, atau pulihkan.`;
  if (enemy.intent === 'chrono_guard') return 'Chronolith akan menutup diri. Serangan pada saat itu melemah; gunakan waktunya untuk bersiap.';
  if (enemy.intent === 'chrono_rewind') return 'Chronolith akan memutar waktu: giliran satu sekutu bergeser dan penguat Yaric terhapus.';
  // ---- Varlgrim ----
  if (enemy.intent === 'keeper_stance') return 'Varlgrim menegakkan tongkatnya dan membidik salah satu dari kalian. Hantaman berat menyusul. Bertahan atau pasang Selubung pada sasarannya.';
  if (enemy.intent === 'keeper_strike') return `Hantaman tongkat mengarah ke ${who}! Bertahan, pasang Selubung Kecil, atau pulihkan.`;
  if (enemy.intent === 'seal_pulse') return 'Denyut segel akan menyapu seluruh barisan. Ringan, tetapi mengenai semua.';
  if (enemy.intent === 'time_bind') return 'Varlgrim akan mengikat waktu satu sekutu: gilirannya bergeser dan penguatnya terhapus. Kalian tetap bisa bertindak.';
  if (enemy.intent === 'fracture_mark') return 'Varlgrim akan menandai satu sekutu dengan retakan waktu. Hantaman retak menyusul pada ronde berikutnya.';
  if (enemy.intent === 'fracture_strike') return `Retakan waktu menghantam ${who}! Lindungi sasarannya: Bertahan atau Selubung Kecil.`;
  if (enemy.intent === 'distortion_wave') return 'Gelombang distorsi akan menghantam seluruh barisan. Bertahan atau pasang Selubung untuk meredamnya.';
  if (enemy.intent === 'phase_shift') return 'Varlgrim berhenti dan menanam tongkatnya. Waktu bergeser; tidak ada serangan. Manfaatkan jeda ini.';
  if (enemy.intent === 'meteor_call') return 'Varlgrim akan mengangkat tongkat dan memanggil Meteor. Bersiaplah: Perlindungan Velthia tanpa MP adalah satu-satunya jawaban.';
  if (enemy.intent === 'meteor_fall') return `Meteor jatuh di akhir ronde ini! Bertahan, Selubung, atau Potion tidak menghalanginya. Velthia: pilih Perlindungan (tanpa MP).${covered}`;
  if (enemy.intent === 'meteor_hold') return 'Meteor masih tergantung di langit. Varlgrim menunggu Velthia bertindak. Pilih Perlindungan (tanpa MP).';
  // ---- Riftborn / Gravorn ----
  if (enemy.intent === 'rift_lash') return 'Riftborn menyentak dengan cincin retak. Serangan ringan pada satu sasaran.';
  if (enemy.intent === 'rift_gather') return 'Cincin Riftborn berhenti dan berkumpul. Sentakan berat menyusul. Bersiaplah.';
  if (enemy.intent === 'rift_surge') return `Sentakan berat Riftborn akan menimpa ${who}! Bertahan atau pasang Selubung. Pada uji Perlindungan: Velthia, pilih Perlindungan.${covered}`;
  if (enemy.intent === 'gravorn_heave') return 'Gravorn mengayunkan lengan batunya. Pertahanannya tinggi; sihir menembusnya.';
  if (enemy.intent === 'gravorn_brace') return 'Gravorn mengangkat lengan batunya dan mengeras. Crush berat menyusul. Gunakan sihir atau bersiaplah bertahan.';
  if (enemy.intent === 'gravorn_crush') return `Crush Gravorn mengarah ke ${who}! Bertahan atau pasang Selubung.`;
  // ---- R2 ----
  if (enemy.intent === 'lolongan') return 'Mournfang menarik napas panjang. Lolongannya akan melemahkan seranganmu.';
  if (enemy.intent === 'sumpah_penjaga') return 'Veyrath mengucap sumpahnya lagi. Pertahanannya akan naik; sihir tetap menembus.';
  if (enemy.intent === 'getar_lantai') return 'Gravorn menghentak lantai. Getarannya akan memperlambat seluruh barisan.';
  if (enemy.intent === 'silau_retak') return 'Cincin Riftborn berkilat. Silaunya akan membuat seranganmu mudah meleset.';
  return '';
}

/** Ringkasan Perlindungan untuk menu/banner: tersedia, sudah menaungi, atau ancaman besar sedang tergantung. */
export function aegisStatus(state: Pick<BattleState, 'actors' | 'meteor'>): { threat: boolean; windowOpen: boolean; charge: 0 | 1 | null; covered: boolean; velthiaAlive: boolean } {
  const v = state.actors.find(a => a.id === 'C02' && a.side === 'player');
  const alive = state.actors.filter(a => a.side === 'player' && a.hp > 0);
  return { threat: !!state.meteor, windowOpen: !!state.meteor?.open, charge: v?.aegis === undefined ? null : v.aegis >= 1 ? 1 : 0,
    covered: alive.length > 0 && alive.every(a => a.statuses.some(s => s.id === 'aegis')), velthiaAlive: !!v && v.hp > 0 };
}

/** Durations count completed OWNER turns. Poison ticks before decrement; Stun replaces one action. `aegis` tidak berkurang per giliran. */
export function finishStatuses(a: BattleActor): number {
  const loss = a.statuses.some(s => s.id === 'poison') ? Math.min(a.hp, Math.max(1, Math.floor(a.stats.HP * 0.08))) : 0;
  a.hp -= loss;
  a.statuses = a.statuses.map(s => s.id === 'aegis' ? s : ({ ...s, turns: s.turns - 1 })).filter(s => s.turns > 0);
  return loss;
}
/** Regen sebelum penurunan durasi; hanya aktor hidup. */
export function regenTick(a: BattleActor): number {
  const r = a.statuses.find(s => s.id === 'regen');
  if (!r || a.hp <= 0) return 0;
  const heal = Math.max(0, Math.min(a.stats.HP - a.hp, r.amount ?? 0));
  a.hp += heal;
  return heal;
}

function chronolithIntent(a: BattleActor): ChronolithIntent {
  const step = a.aiStep ?? 0;
  if ((a.phase ?? 1) === 2) return step < 0 ? 'chrono_guard' : CHRONOLITH.phase2[step % CHRONOLITH.phase2.length]!;
  return CHRONOLITH.phase1[step % CHRONOLITH.phase1.length]!;
}

export interface EngineOptions { revivePotion?: boolean; godMode?: boolean; seed?: number; /** R2: battle Hollowling pertama. */ tutorial?: boolean }

/** PRNG deterministik Mulberry32 untuk battle ber-seed (D1-seed). */
export function createSeededRng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6D2B79F5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export class BattleEngine {
  private data: BattleState;
  /** Snapshot dalam memori di awal fase meteor (tidak pernah ke disk). */
  private phaseSnap: BattleState | null = null;
  private phaseEntered = false;
  private godMode = false;
  private readonly random: () => number;
  /** QA saja (hook `?qa=1` battleForceCrit): serangan pemain yang memakai roll selalu kena & kritis. */
  qaForceCrit = false;
  constructor(actors: BattleActor[], items: Record<string, number> = {}, allowRun = false, random?: () => number, options: EngineOptions = {}) {
    this.random = random ?? (options.seed !== undefined ? createSeededRng(options.seed) : () => 0.5);
    this.godMode = !!options.godMode;
    if (new Set(actors.map(a => a.id)).size !== actors.length || !actors.some(a => a.side === 'player') || !actors.some(a => a.side === 'enemy')) throw new Error('Invalid battle roster');
    for (const a of actors) {
      if (Object.values(a.stats).some(n => !Number.isFinite(n) || n < 0) || a.stats.HP < 1 || !Number.isFinite(a.hp) || !Number.isFinite(a.mp)) throw new Error('Invalid stats');
    }
    if (Object.values(items).some(n => !Number.isInteger(n) || n < 0)) throw new Error('Invalid inventory');
    const copy = structuredClone(actors);
    for (const a of copy) { a.hp = Math.max(0, Math.min(a.stats.HP, a.hp)); a.mp = Math.max(0, Math.min(a.stats.MP, a.mp)); }
    this.data = { actors: copy, order: turnOrder(copy), cursor: 0, turn: 1, items: { ...items }, allowRun, outcome: null, pending: null, log: [], ticks: [] };
    if (copy.some(a => a.side === 'enemy' && (a.id === 'C04' || a.lethalSurge))) this.data.meteor = { open: false, velthiaActed: false, calls: 0, holds: 0, falls: 0 };
    if (options.revivePotion) this.data.revivePotion = true;
    if (options.tutorial) this.data.tutorial = true;
    this.checkOutcome();
    this.syncIntents();
  }
  setGodMode(on: boolean): void { this.godMode = on; }
  isGodMode(): boolean { return this.godMode; }
  /** Mode Developer: akhiri battle dengan kemenangan instan. */
  devWin(): boolean {
    if (this.data.outcome) return false;
    this.data.pending = null;
    for (const a of this.data.actors) if (a.side === 'enemy') a.hp = 0;
    this.checkOutcome();
    return this.data.outcome === 'victory';
  }
  snapshot(): BattleState { return structuredClone(this.data); }
  /** Pulihkan keadaan dari snapshot (retry dalam memori, diagnostik, tes). Snapshot fase tidak ikut berubah. */
  restore(state: BattleState): void { this.data = structuredClone(state); this.phaseEntered = false; }
  /** Ada snapshot awal fase meteor? (dibuat otomatis saat Varlgrim masuk fase 3). */
  get hasPhaseSnapshot(): boolean { return this.phaseSnap !== null; }
  /** Ulang dari awal fase meteor. false bila belum pernah mencapai fase 3. Tidak menyentuh hadiah/penyimpanan. */
  restorePhase(): boolean {
    if (!this.phaseSnap) return false;
    this.data = structuredClone(this.phaseSnap); this.phaseEntered = false;
    return true;
  }
  get current(): BattleActor { return structuredClone(this.currentActor()); }
  private currentActor(): BattleActor { return this.data.actors.find(a => a.id === this.data.order[this.data.cursor])!; }
  private players(): BattleActor[] { return this.data.actors.filter(t => t.side === 'player' && t.hp > 0); }
  private target(a: BattleActor, targetId?: string, ally = false): BattleActor {
    const side = ally ? a.side : a.side === 'player' ? 'enemy' : 'player';
    const chosen = targetId ? this.data.actors.find(t => t.id === targetId) : undefined;
    if (targetId && (!chosen || chosen.side !== side || chosen.hp <= 0)) throw new Error('Target tidak valid');
    const telegraphed = a.intentTargetId ? this.data.actors.find(t => t.id === a.intentTargetId && t.hp > 0) : undefined;
    return chosen ?? (a.id === 'B02' && a.intent === 'knight_thrust' ? this.data.actors.find(t => t.id === 'C03' && t.hp > 0) : undefined) ?? telegraphed
      ?? this.data.actors.find(t => t.side === side && t.hp > 0)!;
  }
  /** Sekutu yang paling terluka (rasio HP terendah) bila tidak ada target eksplisit. */
  private healTarget(a: BattleActor, targetId?: string): BattleActor {
    if (targetId) return this.target(a, targetId, true);
    const allies = this.data.actors.filter(t => t.side === a.side && t.hp > 0);
    return allies.reduce((best, t) => t.hp / t.stats.HP < best.hp / best.stats.HP ? t : best, allies[0]!);
  }
  unavailable(command: Command, targetId?: string): string | null {
    const s = this.data;
    if (s.outcome || s.pending) return 'Tunggu sampai aksi selesai.';
    const a = this.currentActor();
    if (command === 'stunned') return 'Pilih perintah yang tersedia.';
    if (a.side === 'enemy' && command !== enemyAI(a)) return 'Aksi tidak sesuai pola musuh.';
    if (a.side === 'player' && isEnemyOnlyCommand(command)) return 'Aksi ini hanya untuk musuh.';
    if (a.side === 'player' && targetId) {
      const ally = command === 'potion' || command === 'bukan_aku' || command === 'tunas_bandel' || command === 'velthia_mend' || command === 'velthia_ward' || command === 'velthia_bloom' || command === 'velthia_concord';
      const target = s.actors.find(t => t.id === targetId);
      const reviveOk = command === 'potion' && s.revivePotion && target?.side === 'player';
      if (!target || target.side !== (ally ? 'player' : 'enemy') || (target.hp <= 0 && !reviveOk)) return 'Target tidak tersedia.';
    }
    if (command === 'ground_slam' && !a.skills?.includes('ground_slam')) return 'Ground Slam belum terbuka.';
    if (command === 'ground_slam' && a.mp < GROUND_SLAM.cost) return 'MP tidak cukup. Perlu 4 MP.';
    if (command in TORVAN_SKILL_COST) {
      if (!a.skills?.includes(command)) return 'Jurus belum terbuka.';
      const cost = TORVAN_SKILL_COST[command as keyof typeof TORVAN_SKILL_COST];
      if (a.mp < cost) return `MP tidak cukup. Perlu ${cost} MP.`;
      if (command === 'tunas_bandel') { const t = this.target(a, targetId, true); if (t.hp >= t.stats.HP) return 'HP target masih penuh.'; }
    }
    if (R2_MOVES.has(command)) {
      if (!a.skills?.includes(command)) return 'Jurus belum terbuka.';
      const mp = PLAYER_MOVES[command]!.mp;
      if (a.mp < mp) return `MP tidak cukup. Perlu ${mp} MP.`;
    }
    if (command === 'gema_takdir') {
      if (a.side !== 'player' || !['C01', 'C02', 'C03'].includes(a.id)) return 'Gema Takdir tidak tersedia.';
      if ((a.gema ?? 0) < GEMA.max) return 'Gema Takdir belum penuh.';
    }
    if (isVelthiaCommand(command)) {
      const info = VELTHIA_SKILL_INFO[command];
      if (!a.skills?.includes(command)) return 'Jurus belum terbuka.';
      if (a.mp < info.mp) return `MP tidak cukup. Perlu ${info.mp} MP.`;
      if (command === 'velthia_mend') { const t = this.healTarget(a, targetId); if (t.hp >= t.stats.HP) return 'HP target masih penuh.'; }
      if (command === 'velthia_concord') {
        if (a.id === 'C01' || !s.actors.some(t => t.id === 'C01' && t.side === 'player' && t.hp > 0)) return 'Yaric tidak ada di barisan.';
        if (targetId && targetId !== 'C01') return 'Selaras Langkah hanya untuk Yaric.';
      }
    }
    if (command === AEGIS_COMMAND) {
      if (a.id !== 'C02' || !a.skills?.includes(AEGIS_COMMAND)) return 'Perlindungan belum terbuka.';
      if (a.aegis === undefined) return 'Tidak ada ancaman besar dalam pertarungan ini.';
      if (a.aegis < AEGIS.fullCharge) return 'Perlindungan sudah dipakai. Muatannya pulih saat ancaman besar berikutnya dipanggil.';
      const alive = this.players();
      if (alive.every(t => t.statuses.some(e => e.id === 'aegis'))) return 'Perlindungan sudah menaungi kalian.';
    }
    if (command === 'potion') {
      const t = targetId ? s.actors.find(x => x.id === targetId)! : a;
      if (s.revivePotion && t.hp <= 0) return (s.items.potion ?? 0) >= 1 ? null : 'Potion sudah habis.';
      const tt = targetId ? this.target(a, targetId, true) : a;
      return itemUseReason(s.items, 'potion', tt, tt.stats.HP);
    }
    if (command === 'run' && !s.allowRun) return `Jalan dihalangi. Hadapi ${this.target(a).name} dulu.`;
    return null;
  }
  /** The caller supplies the visible turn token. Old events cannot submit on a later turn. */
  prepare(command: Command, turn: number, targetId?: string): PendingAction | null {
    const s = this.data;
    if (turn !== s.turn || s.outcome || s.pending) return null;
    const a = this.currentActor();
    // Selama jendela ancaman besar Velthia kebal terhadap Stun: tidak ada status yang dapat menutup Perlindungan.
    const stunned = a.statuses.some(e => e.id === 'stun') && !(a.id === 'C02' && s.meteor?.open);
    if (!stunned && this.unavailable(command, targetId)) return null;
    a.defending = false; a.counter = false; // guard/Tangkis Balik lasts until the owner's next accepted action
    s.pending = { token: turn, actorId: a.id, command: stunned ? 'stunned' : command, ...(targetId ? { targetId } : {}), impacted: false };
    return structuredClone(s.pending);
  }
  /** Telegraf pilih target secara berputar (deterministik). */
  private rotPick(a: BattleActor): BattleActor {
    const list = this.players();
    const pick = list[(a.rot ?? 0) % list.length]!;
    a.rot = (a.rot ?? 0) + 1;
    return pick;
  }
  private openWindow(a: BattleActor): void {
    const s = this.data, w = s.meteor!;
    w.open = true; w.velthiaActed = false; w.calls++;
    for (const t of this.players()) t.statuses = t.statuses.filter(e => e.id !== 'poison' && e.id !== 'stun'); // tidak ada racun/stun selama jendela
    const v = s.actors.find(t => t.id === 'C02' && t.side === 'player' && t.hp > 0);
    if (v) v.aegis = AEGIS.fullCharge; // Heart bergema: muatan pulih deterministik
    void a;
  }
  private meteorReport(event: MeteorReport['event'], source: MeteorReport['source'], extra: Partial<MeteorReport> = {}): MeteorReport {
    const v = this.data.actors.find(t => t.id === 'C02');
    return { event, source, protectedIds: this.players().filter(t => t.statuses.some(e => e.id === 'aegis')).map(t => t.id), lethal: false, savedHp: 0, stressMax: 0,
      charge: v?.aegis !== undefined && v.aegis >= 1 ? 1 : 0, ...extra };
  }
  /** Dampak mematikan: tanpa `aegis` tewas; dengan `aegis` tertahan (HP >= 1) dengan tekanan deterministik. Tidak dapat di-Defend/Ward/guard. */
  private lethalFall(label: string, source: MeteorReport['source']): { effects: EffectResult[]; text: string; report: MeteorReport } {
    const s = this.data, w = s.meteor!;
    const effects: EffectResult[] = [];
    let saved = 0, stressMax: 0 | 1 | 2 | 3 = 0, anyLethal = false;
    const protectedIds: string[] = [];
    for (const t of this.players()) {
      if (t.statuses.some(e => e.id === 'aegis')) {
        const before = t.hp, stress = aegisStress(t.hp, t.stats.HP);
        t.hp -= stress;
        const level = stressLevel(t.hp, t.stats.HP, stress);
        stressMax = Math.max(stressMax, level) as 0 | 1 | 2 | 3; saved += before - stress; protectedIds.push(t.id);
        effects.push({ targetId: t.id, kind: 'meteor', amount: stress, absorbed: before - stress, stress: level, status: 'aegis' });
      } else {
        const lost = t.hp; t.hp = 0; anyLethal = true;
        effects.push({ targetId: t.id, kind: 'meteor', amount: lost, stress: 0, lethal: true });
      }
    }
    for (const t of s.actors) if (t.side === 'player') t.statuses = t.statuses.filter(e => e.id !== 'aegis'); // perisai habis sesudah dampak
    w.open = false; w.velthiaActed = false; w.falls++;
    const names = effects.filter(e => !e.lethal).map(e => this.nameOf(e.targetId));
    const text = anyLethal
      ? `${label} menghantam tanpa perisai. Tidak ada yang bisa menahannya.`
      : `${label} menghantam. Perisai Perlindungan menahan: ${names.join(' dan ')} bertahan, tetapi perisainya retak dan tekanannya berat.`;
    return { effects, text, report: this.meteorReport('fall', source, { protectedIds, lethal: anyLethal, savedHp: saved, stressMax, charge: s.actors.find(t => t.id === 'C02')?.aegis === 1 ? 1 : 0 }) };
  }
  /** Only the animation contact frame calls impact. Duplicate callbacks are harmless. */
  impact(token: number): ImpactResult | null {
    const s = this.data, p = s.pending;
    if (!p || p.token !== token || p.impacted) return null;
    p.impacted = true;
    const a = this.currentActor();
    const prePlayer = this.godMode ? new Map(s.actors.filter(x => x.side === 'player').map(x => [x.id, { hp: x.hp, mp: x.mp }])) : null;
    const preEnemyHp = this.godMode && a.side === 'player' ? new Map(s.actors.filter(x => x.side === 'enemy').map(x => [x.id, x.hp])) : null;
    let amount = 0, targetId = a.id, text = '';
    let frameKey: FrameKeyHint = 'idle_a';
    let effects: EffectResult[] = [];
    let telegraph: ImpactResult['telegraph'];
    let order: string[] | undefined;
    let phase: VarlgrimPhase | undefined;
    let meteor: MeteorReport | undefined;
    let revived: string[] | undefined;
    const players = () => this.players();
    const preHp = new Map(s.actors.filter(x => x.side === 'player').map(x => [x.id, x.hp]));
    /** R2 (D1): satu serangan dengan roll kena/kritis. `raw` dihitung hanya bila kena. Mengembalikan null bila meleset. */
    const strike = (t: BattleActor, raw: () => number, force = false): { hp: number; absorbed: number; crit: boolean } | null => {
      const r = this.roll(a, t, force);
      if (!r.hit) { effects.push({ targetId: t.id, kind: 'miss', amount: 0 }); return null; }
      const hit = applyDamage(t, Math.max(1, Math.floor(raw() * (r.crit ? HIT.critMult : 1))));
      effects.push({ targetId: t.id, kind: 'damage', amount: hit.hp, ...(hit.absorbed ? { absorbed: hit.absorbed } : {}), ...(r.crit ? { crit: true } : {}) });
      return { ...hit, crit: r.crit };
    };
    const critTag = (h: { crit: boolean } | null): string => h?.crit ? ' Kritis!' : '';
    const debuff = (t: BattleActor, st: StatusId, turns: number = STATUS_TURNS.debuff): void => {
      if (t.hp <= 0) return;
      this.addStatus(t.id, st, turns);
      effects.push({ targetId: t.id, kind: 'debuff', amount: 0, status: st });
    };
    /** Satu serangan ke satu target; mengisi amount/targetId/effects. */
    const single = (t: BattleActor, raw: number) => {
      const hit = applyDamage(t, raw);
      amount = hit.hp; targetId = t.id; effects = [{ targetId: t.id, kind: 'damage', amount, ...(hit.absorbed ? { absorbed: hit.absorbed } : {}) }];
      return hit;
    };
    /** Serangan ke seluruh barisan. */
    const sweep = (power: number) => {
      const list = players();
      for (const t of list) {
        const hit = applyDamage(t, magicDamage(a, t, power));
        effects.push({ targetId: t.id, kind: 'damage', amount: hit.hp, ...(hit.absorbed ? { absorbed: hit.absorbed } : {}) });
      }
      amount = effects.reduce((n, e) => n + e.amount, 0); targetId = list[0]?.id ?? a.id;
    };
    const dmgText = (hit: { absorbed: number }, t: BattleActor) => `${t.name} menerima ${amount} kerusakan${hit.absorbed ? ` (${hit.absorbed} terserap selubung)` : ''}.`;
    const clearTelegraph = () => { delete a.intentTargetId; delete a.intentTargetName; };
    switch (p.command) {
      case 'attack': case 'ground_slam': case 'boss_sweep': case 'knight_thrust': case 'ranting_nakal': {
        const t = this.target(a, p.targetId);
        if (p.command === 'ground_slam') a.mp -= GROUND_SLAM.cost;
        if (p.command === 'ranting_nakal') a.mp -= TORVAN_SKILL_COST.ranting_nakal;
        frameKey = p.command === 'ranting_nakal' ? 'cast' : 'attack'; targetId = t.id;
        const label = p.command === 'ground_slam' ? 'Ground Slam' : p.command === 'ranting_nakal' ? 'Ranting Nakal' : p.command === 'boss_sweep' ? 'sapuan berat' : p.command === 'knight_thrust' ? 'tusukan sumpah' : a.id === 'M09' ? 'tembakan panah' : a.id === 'C02' ? 'bolt sihir' : 'tebasan';
        const hit = strike(t, () => p.command === 'ranting_nakal'
          ? Math.max(1, Math.floor(Math.floor(a.stats.MAG * 1.35 - t.stats.MDEF * 0.55) * guardMult(t)))
          : damage(a, t, p.command === 'ground_slam' ? GROUND_SLAM.power : p.command === 'boss_sweep' ? 1.8 : p.command === 'knight_thrust' ? 1.65 : 1));
        if (!hit) { text = `${a.name}: ${label}. Meleset!`; break; }
        amount = hit.hp;
        text = `${a.name}: ${label}.${critTag(hit)} ${t.name} menerima ${amount} kerusakan${hit.absorbed ? ` (${hit.absorbed} terserap selubung)` : ''}.`;
        if (p.command === 'ground_slam' && t.intent === 'sweep' && t.hp > 0) {
          t.intent = 'recover'; text = `Ground Slam: ${amount}. Sapuan Mournfang gagal!`;
        }
        if (p.command === 'ranting_nakal' && t.intent === 'knight_thrust' && t.hp > 0) {
          t.intent = 'knight_recover'; t.statuses = t.statuses.filter(s => s.id !== 'def_up');
          text = `Ranting Nakal: ${amount}. Kuda-kuda Veyrath terputus!`;
        }
        if (p.command === 'knight_thrust' && t.hp > 0 && !t.defending && !t.statuses.some(s => s.id === 'def_up')) this.addStatus(t.id, 'stun', 1);
        break;
      }
      // ---- R2: jurus baru Yaric/Torvan ----
      case 'tebas_kembar': {
        const t = this.target(a, p.targetId); a.mp -= PLAYER_MOVES.tebas_kembar!.mp; frameKey = 'attack'; targetId = t.id;
        const parts: string[] = [];
        for (let i = 0; i < 2 && t.hp > 0; i++) {
          const hit = strike(t, () => damage(a, t, R2_POWER.tebasKembar));
          parts.push(hit ? `${hit.hp}${hit.crit ? ' kritis' : ''}` : 'meleset');
        }
        amount = effects.reduce((n, e) => n + e.amount, 0);
        text = `${a.name}: Tebas Kembar ke ${t.name} (${parts.join(', ')}).`; break;
      }
      case 'tangkis_balik': {
        a.mp -= PLAYER_MOVES.tangkis_balik!.mp; a.defending = true; a.counter = true; frameKey = 'guard'; targetId = a.id;
        effects = [{ targetId: a.id, kind: 'buff', amount: 0 }];
        text = `${a.name} memasang kuda-kuda Tangkis Balik. Serangan fisik berikutnya akan dibalas.`; break;
      }
      case 'pecah_zirah': {
        const t = this.target(a, p.targetId); a.mp -= PLAYER_MOVES.pecah_zirah!.mp; frameKey = 'attack'; targetId = t.id;
        const hit = strike(t, () => damage(a, t, R2_POWER.pecahZirah));
        if (!hit) { text = `${a.name}: Pecah Zirah. Meleset!`; break; }
        amount = hit.hp; debuff(t, 'def_down');
        text = `${a.name}: Pecah Zirah.${critTag(hit)} ${t.name} menerima ${amount} kerusakan${t.hp > 0 ? ' dan zirahnya retak (DEF turun)' : ''}.`; break;
      }
      case 'getah_lengket': {
        const t = this.target(a, p.targetId); a.mp -= PLAYER_MOVES.getah_lengket!.mp; frameKey = 'cast'; targetId = t.id;
        const hit = strike(t, () => Math.max(1, Math.floor(Math.floor(a.stats.MAG * 1.35 - t.stats.MDEF * 0.55) * R2_POWER.getahLengket * guardMult(t))));
        if (!hit) { text = `${a.name}: Getah Lengket. Meleset!`; break; }
        amount = hit.hp; debuff(t, 'spd_down');
        text = `${a.name}: Getah Lengket.${critTag(hit)} ${t.name} menerima ${amount} kerusakan${t.hp > 0 ? ' dan melambat' : ''}.`; break;
      }
      case 'gema_takdir': {
        a.gema = 0; frameKey = 'special';
        if (a.id === 'C01') {
          const t = this.target(a, p.targetId); targetId = t.id;
          // Tebasan Tanpa Nama: selalu kena dan selalu kritis.
          const hit = applyDamage(t, Math.max(1, Math.floor(damage(a, t, R2_POWER.tanpaNama) * HIT.critMult)));
          effects.push({ targetId: t.id, kind: 'damage', amount: hit.hp, ...(hit.absorbed ? { absorbed: hit.absorbed } : {}), crit: true });
          amount = hit.hp;
          text = `${a.name}: Gema Takdir, Tebasan Tanpa Nama! ${t.name} menerima ${amount} kerusakan.`;
        } else if (a.id === 'C03') {
          const allies = s.actors.filter(t => t.side === a.side && t.hp > 0);
          for (const t of allies) {
            const heal = Math.min(Math.ceil(t.stats.HP * R2_POWER.keajaibanHeal), t.stats.HP - t.hp); t.hp += heal;
            t.statuses = t.statuses.filter(e => !DEBUFFS.has(e.id));
            const per = Math.max(1, Math.ceil(t.stats.HP * R2_POWER.keajaibanRegen));
            const existing = t.statuses.find(e => e.id === 'regen');
            if (existing) { existing.amount = Math.max(existing.amount ?? 0, per); existing.turns = Math.max(existing.turns, 3); } else t.statuses.push({ id: 'regen', turns: 3, amount: per });
            effects.push({ targetId: t.id, kind: 'heal', amount: heal });
          }
          amount = effects[0]?.amount ?? 0; targetId = allies[0]?.id ?? a.id;
          text = `${a.name}: Gema Takdir, Keajaiban Kecil! Seluruh barisan pulih dan bersih dari pengaruh buruk.`;
        } else {
          const foes = s.actors.filter(t => t.side !== a.side && t.hp > 0);
          for (const t of foes) {
            const hit = applyDamage(t, Math.max(1, Math.floor((a.stats.MAG * R2_POWER.titahFajar - t.stats.MDEF * 0.5) * guardMult(t))));
            effects.push({ targetId: t.id, kind: 'damage', amount: hit.hp, ...(hit.absorbed ? { absorbed: hit.absorbed } : {}) });
          }
          for (const t of s.actors.filter(x => x.side === a.side && x.hp > 0)) { this.addStatus(t.id, 'atk_up', 3); effects.push({ targetId: t.id, kind: 'buff', amount: 0, status: 'atk_up' }); }
          amount = effects.filter(e => e.kind === 'damage').reduce((n, e) => n + e.amount, 0); targetId = foes[0]?.id ?? a.id;
          text = `${a.name}: Gema Takdir, Titah Fajar! Cahaya pagi menghantam seluruh musuh dan menguatkan barisan.`;
        }
        break;
      }
      // ---- R2: jurus kroco ----
      case 'jerit_hampa': case 'akar_jerat': case 'spora': case 'silau': case 'desis_dingin': case 'gertak': {
        const t = this.target(a, p.targetId); frameKey = 'cast'; targetId = t.id;
        const st: StatusId = p.command === 'spora' ? 'poison' : p.command === 'silau' ? 'acc_down' : p.command === 'desis_dingin' || p.command === 'gertak' ? 'atk_down' : 'spd_down';
        const label = ({ jerit_hampa: 'Jerit Hampa', akar_jerat: 'Akar Jerat', spora: 'Spora', silau: 'Silau', desis_dingin: 'Desis Dingin', gertak: 'Gertak' } as const)[p.command];
        const r = this.roll(a, t);
        if (!r.hit) { effects = [{ targetId: t.id, kind: 'miss', amount: 0 }]; text = `${a.name}: ${label}. Meleset!`; break; }
        debuff(t, st);
        text = `${a.name}: ${label}. ${t.name} ${st === 'poison' ? 'teracuni' : st === 'acc_down' ? 'silau (akurasi turun)' : st === 'atk_down' ? 'melemah (ATK turun)' : 'melambat (SPD turun)'}.`; break;
      }
      case 'kulit_kayu': frameKey = 'guard'; this.addStatus(a.id, 'def_up', 2); targetId = a.id; effects = [{ targetId: a.id, kind: 'buff', amount: 0, status: 'def_up' }];
        text = 'Briaroot mengeraskan kulit kayunya. Pertahanannya naik sebentar.'; break;
      case 'tarikan_bayang': {
        const t = this.target(a, p.targetId); frameKey = 'attack'; targetId = t.id;
        const hit = strike(t, () => damage(a, t, KROCO_POWER.tarikanBayang));
        if (!hit) { text = `${a.name}: Tarikan Bayang. Meleset!`; break; }
        amount = hit.hp;
        const drain = Math.min(a.stats.HP - a.hp, Math.floor(hit.hp * KROCO_POWER.tarikanDrain)); a.hp += drain;
        if (drain) effects.push({ targetId: a.id, kind: 'heal', amount: drain });
        text = `${a.name}: Tarikan Bayang.${critTag(hit)} ${t.name} menerima ${amount} kerusakan${drain ? ` dan ${a.name} menyerap ${drain} HP` : ''}.`; break;
      }
      case 'kilat_wisp': {
        const t = this.target(a, p.targetId); frameKey = 'attack'; targetId = t.id;
        const hit = strike(t, () => magicDamage(a, t, KROCO_POWER.kilatWisp));
        if (!hit) { text = `${a.name}: Kilat Wisp. Meleset!`; break; }
        amount = hit.hp; text = `${a.name}: Kilat Wisp.${critTag(hit)} ${t.name} menerima ${amount} kerusakan sihir.`; break;
      }
      case 'hantam_sumpah': {
        const t = this.target(a, p.targetId); frameKey = 'attack'; targetId = t.id;
        const hit = strike(t, () => damage(a, t, KROCO_POWER.hantamSumpah));
        if (!hit) { text = `${a.name}: Hantam Sumpah. Meleset!`; break; }
        amount = hit.hp;
        const stun = t.hp > 0 && !t.defending && this.random() < KROCO_POWER.hantamStun;
        if (stun) { this.addStatus(t.id, 'stun', 1); if (has(t, 'stun')) effects.push({ targetId: t.id, kind: 'debuff', amount: 0, status: 'stun' }); }
        text = `${a.name}: Hantam Sumpah.${critTag(hit)} ${t.name} menerima ${amount} kerusakan${stun && has(t, 'stun') ? ' dan terhuyung' : ''}.`; break;
      }
      // ---- R5c (K5): bandit, kroco baru, elit ----
      case 'tebas_golok': case 'seruduk': case 'pisau_beracun': case 'gigitan': case 'cakar_senja': case 'duri_berbisa': {
        const t = this.target(a, p.targetId); frameKey = 'attack'; targetId = t.id;
        const pw = ({ tebas_golok: R5C_POWER.tebasGolok, seruduk: R5C_POWER.seruduk, pisau_beracun: R5C_POWER.pisauBeracun, gigitan: R5C_POWER.gigitan,
          cakar_senja: R5C_POWER.cakarSenja, duri_berbisa: R5C_POWER.duriBerbisa } as const)[p.command];
        const label = ({ tebas_golok: 'Tebas Golok', seruduk: 'Seruduk', pisau_beracun: 'Pisau Beracun', gigitan: 'Gigitan', cakar_senja: 'Cakar Senja', duri_berbisa: 'Duri Berbisa' } as const)[p.command];
        const hit = strike(t, () => damage(a, t, pw));
        if (!hit) { text = `${a.name}: ${label}. Meleset!`; break; }
        amount = hit.hp;
        let extra = '';
        if (t.hp > 0 && (p.command === 'pisau_beracun' || p.command === 'duri_berbisa')) { debuff(t, 'poison'); extra = ` ${t.name} teracuni.`; }
        if (t.hp > 0 && (p.command === 'cakar_senja' || (p.command === 'gigitan' && this.random() < R5C_POWER.gigitanSlow))) { debuff(t, 'spd_down'); extra = ` ${t.name} melambat.`; }
        text = `${a.name}: ${label}.${critTag(hit)} ${t.name} menerima ${amount} kerusakan.${extra}`; break;
      }
      case 'ayunan_lebar': {
        frameKey = 'attack';
        for (const t of players()) strike(t, () => damage(a, t, R5C_POWER.ayunanLebar));
        amount = effects.filter(e => e.kind === 'damage').reduce((n, e) => n + e.amount, 0); targetId = players()[0]?.id ?? a.id; clearTelegraph();
        text = `${a.name}: Ayunan Lebar! Golok besar menyapu seluruh barisan (${amount} kerusakan).`; break;
      }
      case 'kabut_pucat': {
        frameKey = 'cast';
        for (const t of players()) debuff(t, 'acc_down');
        amount = 0; targetId = players()[0]?.id ?? a.id;
        text = `${a.name}: Kabut Pucat. Pandangan kalian memutih (akurasi turun).`; break;
      }
      case 'tegak_kuda': case 'cangkang_lumut': frameKey = 'guard'; this.addStatus(a.id, 'def_up', 2); targetId = a.id; effects = [{ targetId: a.id, kind: 'buff', amount: 0, status: 'def_up' }];
        text = p.command === 'tegak_kuda' ? 'Kepala Bandit menancapkan kakinya. Kuda-kudanya kokoh (DEF naik).' : 'Kumbang Lumut menarik kepala ke dalam cangkang berlumutnya (DEF naik).'; break;
      case 'langkah_bayang': {
        frameKey = 'guard'; addShield(a, Math.max(1, Math.floor(a.stats.HP * R5C_POWER.langkahBayang)), 2); targetId = a.id;
        effects = [{ targetId: a.id, kind: 'shield', amount: Math.floor(a.stats.HP * R5C_POWER.langkahBayang), status: 'shield' }];
        text = 'Rubah Bayang berkedip seperti bayangan yang tertinggal. Serangan berikutnya sebagian menembus asap.'; break;
      }
      case 'nyala_ulang': {
        frameKey = 'cast'; const per = Math.max(1, Math.floor(a.stats.HP * R5C_POWER.nyalaUlang));
        const ex = a.statuses.find(x => x.id === 'regen');
        if (ex) { ex.amount = Math.max(ex.amount ?? 0, per); ex.turns = Math.max(ex.turns, 3); } else a.statuses.push({ id: 'regen', turns: 3, amount: per });
        targetId = a.id; effects = [{ targetId: a.id, kind: 'buff', amount: 0, status: 'regen' }];
        text = 'Wisplet Pucat menyala ulang. Cahayanya pulih sedikit demi sedikit.'; break;
      }
      // ---- R2: jurus status boss / musuh Bab IV ----
      case 'lolongan': {
        frameKey = 'special'; for (const t of players()) debuff(t, 'atk_down', STATUS_TURNS.boss);
        amount = 0; targetId = players()[0]?.id ?? a.id;
        text = 'Mournfang melolong panjang. Lutut kalian gemetar: serangan melemah.'; break;
      }
      case 'sumpah_penjaga': frameKey = 'guard'; this.addStatus(a.id, 'def_up', 2); targetId = a.id; effects = [{ targetId: a.id, kind: 'buff', amount: 0, status: 'def_up' }];
        text = 'Veyrath menggumamkan sumpah penjaga. Zirahnya mengeras.'; break;
      case 'getar_lantai': {
        frameKey = 'attack'; for (const t of players()) debuff(t, 'spd_down');
        amount = 0; targetId = players()[0]?.id ?? a.id;
        text = 'Gravorn menghentak lantai. Getarannya memperlambat seluruh barisan.'; break;
      }
      case 'silau_retak': {
        const t = this.rotPick(a); frameKey = 'cast'; targetId = t.id; debuff(t, 'acc_down');
        text = `Cincin Riftborn berkilat menyilaukan ${t.name}. Serangannya akan mudah meleset.`; break;
      }
      case 'boss_windup': frameKey = 'anticipation'; text = 'Mournfang merendahkan tanduk. Sapuan berat pada giliran berikutnya!'; break;
      case 'boss_recover': text = 'Mournfang menarik napas, berusaha menegakkan tubuhnya.'; break;
      case 'knight_guard': frameKey = 'guard'; a.statuses.push({ id: 'def_up', turns: 2 }); text = 'Veyrath mengunci langkah dan mengangkat bilah. Tusukan ke Torvan akan menyusul!'; break;
      case 'knight_recover': text = 'Veyrath menarik bilahnya dari tanah. Pertahanannya terbuka.'; break;
      case 'oath_brace': frameKey = 'guard'; this.addStatus(a.id, 'def_up', 2); text = 'Oathguard menegakkan perisai dan menahan napas. Pertahanannya naik sebentar.'; break;
      case 'bukan_aku': {
        const t = this.target(a, p.targetId, true); a.mp -= TORVAN_SKILL_COST.bukan_aku;
        this.addStatus(t.id, 'def_up', 2); targetId = t.id; frameKey = 'shield'; effects = [{ targetId: t.id, kind: 'buff', amount: 0, status: 'def_up' }];
        text = `${a.name}: Bukan Aku! ${t.name} lebih terlindungi.`; break;
      }
      case 'tunas_bandel': {
        const t = this.target(a, p.targetId, true); a.mp -= TORVAN_SKILL_COST.tunas_bandel;
        amount = Math.min(24, t.stats.HP - t.hp); t.hp += amount; targetId = t.id; frameKey = 'heal'; effects = [{ targetId: t.id, kind: 'heal', amount }];
        text = `${a.name}: Tunas Bandel memulihkan ${amount} HP ${t.name}.`; break;
      }
      case 'potion': {
        const ko = !!s.revivePotion && !!p.targetId && (s.actors.find(x => x.id === p.targetId)?.hp ?? 1) <= 0;
        if (ko) {
          const t = s.actors.find(x => x.id === p.targetId)!;
          s.items = changeItem(s.items, 'potion', -1)!;
          amount = Math.min(POTION_HEAL, t.stats.HP); t.hp = amount; targetId = t.id; frameKey = 'heal';
          effects = [{ targetId: t.id, kind: 'heal', amount, revived: true }]; revived = [t.id];
          text = `Potion membangkitkan ${t.name} dengan ${amount} HP.`; break;
        }
        const t = p.targetId ? this.target(a, p.targetId, true) : a;
        const effect = useConsumable(s.items, 'potion', t, t.stats.HP)!;
        s.items = effect.items; t.hp = effect.vitals.hp; amount = effect.healed; targetId = t.id; frameKey = 'heal'; effects = [{ targetId: t.id, kind: 'heal', amount }];
        text = `Potion memulihkan ${amount} HP ${t.name}.`; break;
      }
      case 'defend': a.defending = true; frameKey = 'guard'; text = `${a.name} bertahan. Kerusakan berikutnya berkurang separuh.`; break;
      case 'run':
        if (this.random() < 0.75) { s.outcome = 'escaped'; text = 'Berhasil melarikan diri.'; }
        else text = 'Belum bisa lolos. Giliran berakhir.';
        break;
      case 'stunned': a.stunGuard = true; text = `${a.name} terhenti dan kehilangan giliran.`; break;
      // ---- Velthia (C02) ----
      case 'velthia_pulse': {
        const t = this.target(a, p.targetId); a.mp -= VELTHIA_SKILL_INFO.velthia_pulse.mp; targetId = t.id; frameKey = 'cast';
        const hit = strike(t, () => Math.max(1, Math.floor(pulseDamage(a.stats.MAG, t.stats.MDEF) * guardMult(t))));
        if (!hit) { text = `${a.name}: Denyut Telapak. Meleset!`; break; }
        amount = hit.hp;
        text = `${a.name}: Denyut Telapak.${critTag(hit)} ${t.name} menerima ${amount} kerusakan sihir.`; break;
      }
      case 'velthia_mend': {
        const t = this.healTarget(a, p.targetId); a.mp -= VELTHIA_SKILL_INFO.velthia_mend.mp;
        amount = Math.min(mendAmount(a.stats.MAG), t.stats.HP - t.hp); t.hp += amount; targetId = t.id; frameKey = 'heal'; effects = [{ targetId: t.id, kind: 'heal', amount }];
        text = `${a.name}: Sentuhan Pulih memulihkan ${amount} HP ${t.name}.`; break;
      }
      case 'velthia_ward': {
        const t = this.target(a, p.targetId, true); a.mp -= VELTHIA_SKILL_INFO.velthia_ward.mp;
        amount = wardAmount(a.stats.MAG); addShield(t, amount, VELTHIA_TUNING.wardTurns + (t.id === a.id ? 1 : 0)); // diri sendiri: satu giliran terpakai saat finish
        targetId = t.id; frameKey = 'shield'; effects = [{ targetId: t.id, kind: 'shield', amount, status: 'shield' }];
        text = `${a.name}: Selubung Kecil melindungi ${t.name} (menyerap hingga ${amount} kerusakan).`; break;
      }
      case 'velthia_bloom': {
        a.mp -= VELTHIA_SKILL_INFO.velthia_bloom.mp; frameKey = 'summon';
        const allies = s.actors.filter(t => t.side === a.side && t.hp > 0);
        for (const t of allies) {
          const per = bloomAmount(t.stats.HP);
          t.statuses = t.statuses.filter(e => e.id !== 'poison');
          const existing = t.statuses.find(e => e.id === 'regen');
          if (existing) { existing.amount = Math.max(existing.amount ?? 0, per); existing.turns = Math.max(existing.turns, VELTHIA_TUNING.bloomTurns); }
          else t.statuses.push({ id: 'regen', turns: VELTHIA_TUNING.bloomTurns, amount: per });
          effects.push({ targetId: t.id, kind: 'regen', amount: per, status: 'regen' });
        }
        amount = effects[0]?.amount ?? 0; targetId = allies[0]?.id ?? a.id;
        text = `${a.name}: Mekar Rimba. Tunas kecil memulihkan seluruh barisan perlahan.`; break;
      }
      case 'velthia_concord': {
        const y = s.actors.find(t => t.id === 'C01' && t.hp > 0)!; a.mp -= VELTHIA_SKILL_INFO.velthia_concord.mp;
        const existing = y.statuses.find(e => e.id === 'concord');
        if (existing) existing.turns = Math.max(existing.turns, 1); else y.statuses.push({ id: 'concord', turns: 1 });
        const mp = Math.min(VELTHIA_TUNING.concordMp, y.stats.MP - y.mp); y.mp += mp;
        amount = mp; targetId = y.id; frameKey = 'special';
        effects = [{ targetId: y.id, kind: 'buff', amount: 0, status: 'concord' }, { targetId: y.id, kind: 'mp', amount: mp }];
        text = `${a.name}: Selaras Langkah. Serangan ${y.name} berikutnya lebih kuat${mp ? ` dan ia pulih ${mp} MP` : ''}.`; break;
      }
      // ---- Perlindungan (Ultimate Velthia, Chapter IV) ----
      case 'velthia_aegis': {
        a.aegis = 0; // satu-satunya konsumsi muatan
        const allies = this.players();
        for (const t of allies) { t.statuses = t.statuses.filter(e => e.id !== 'aegis'); t.statuses.push({ id: 'aegis', turns: AEGIS.statusTurns }); effects.push({ targetId: t.id, kind: 'aegis', amount: 0, status: 'aegis' }); }
        amount = 0; targetId = allies[0]?.id ?? a.id; frameKey = 'special';
        meteor = this.meteorReport('aegis_cast', s.actors.some(t => t.id === 'M06' && t.lethalSurge) ? 'surge' : 'meteor');
        text = `${a.name}: Perlindungan. Perisai Heart menaungi ${allies.map(t => t.name).join(' dan ')} dan tidak dapat dihapus sampai ancaman jatuh.`; break;
      }
      // ---- Chronolith (B03) ----
      case 'chrono_charge': {
        const list = players();
        const pick = list[(a.slams ?? 0) % list.length]!; a.slams = (a.slams ?? 0) + 1;
        a.intentTargetId = pick.id; a.intentTargetName = pick.name;
        targetId = pick.id; frameKey = 'anticipation'; effects = [{ targetId: pick.id, kind: 'telegraph', amount: 0 }];
        telegraph = { targetId: pick.id, next: 'chrono_slam' };
        text = `Chronolith mengumpulkan waktu di intinya. Hantaman berat akan menimpa ${pick.name} pada giliran berikutnya!`; break;
      }
      case 'chrono_slam': {
        const t = this.target(a);
        const hit = applyDamage(t, damage(a, t, CHRONOLITH.slamPower[(a.phase === 2 ? 2 : 1)]));
        amount = hit.hp; targetId = t.id; frameKey = 'attack'; effects = [{ targetId: t.id, kind: 'damage', amount, ...(hit.absorbed ? { absorbed: hit.absorbed } : {}) }];
        text = `Chronolith: hantaman waktu. ${t.name} menerima ${amount} kerusakan${hit.absorbed ? ` (${hit.absorbed} terserap selubung)` : ''}.`; break;
      }
      case 'chrono_sweep': {
        const list = players(); frameKey = 'attack';
        for (const t of list) {
          const hit = applyDamage(t, damage(a, t, CHRONOLITH.sweepPower[(a.phase === 2 ? 2 : 1)]));
          effects.push({ targetId: t.id, kind: 'damage', amount: hit.hp, ...(hit.absorbed ? { absorbed: hit.absorbed } : {}) });
        }
        amount = effects.reduce((n, e) => n + e.amount, 0); targetId = list[0]?.id ?? a.id;
        text = `Chronolith menyapu seluruh barisan: ${effects.map(e => `${this.nameOf(e.targetId)} ${e.amount}`).join(', ')}.`; break;
      }
      case 'chrono_guard': {
        const entry = (a.phase ?? 1) === 2 && (a.aiStep ?? 0) < 0;
        a.statuses = a.statuses.filter(e => e.id !== 'chrono_guard'); a.statuses.push({ id: 'chrono_guard', turns: CHRONOLITH.guardTurns });
        frameKey = entry ? 'special' : 'guard'; targetId = a.id; effects = [{ targetId: a.id, kind: 'guard', amount: Math.round((1 - CHRONOLITH.guardReduction) * 100), status: 'chrono_guard' }];
        text = entry ? 'Retakan waktu melebar di tubuh Chronolith. Ia menutup diri sejenak sebelum menyerang lebih cepat!'
          : 'Chronolith menutup diri dalam waktu yang beku. Serangan pada ronde ini hanya separuh kekuatannya.'; break;
      }
      case 'chrono_rewind': {
        // Majukan urutan mulai dari giliran SETELAH boss; boss tetap terakhir. Dua sekutu hidup bertukar posisi: tertunda satu slot, tidak ada yang kehilangan giliran.
        const seq: string[] = [];
        for (let i = 1; i <= s.order.length; i++) seq.push(s.order[(s.cursor + i) % s.order.length]!);
        const idx = seq.map((id, i) => ({ id, i })).filter(e => s.actors.find(t => t.id === e.id && t.side === 'player' && t.hp > 0));
        frameKey = 'special';
        if (idx.length >= 2) {
          const first = idx[0]!, second = idx[1]!;
          seq[first.i] = second.id; seq[second.i] = first.id;
          s.order = seq; s.cursor = seq.length - 1; order = [...seq]; s.orderLocked = true;
          const delayed = s.actors.find(t => t.id === first.id)!;
          delayed.statuses = delayed.statuses.filter(e => e.id !== 'atk_up' && e.id !== 'concord');
          targetId = delayed.id; effects = [{ targetId: delayed.id, kind: 'shift', amount: 1 }];
          debuff(delayed, 'spd_down', STATUS_TURNS.boss); // R2: Putar Waktu juga memperlambat
          text = `Chronolith memutar waktu. Giliran ${delayed.name} tertunda satu langkah, penguatnya terhapus, dan geraknya melambat.`;
        } else { text = 'Chronolith memutar waktu, tetapi tidak ada yang bisa ditunda.'; }
        break;
      }
      // ---- Varlgrim (C04) ----
      case 'keeper_stance': case 'fracture_mark': case 'gravorn_brace': {
        const pick = this.rotPick(a);
        a.intentTargetId = pick.id; a.intentTargetName = pick.name;
        if (p.command === 'gravorn_brace') this.addStatus(a.id, 'def_up', 2);
        targetId = pick.id; frameKey = p.command === 'keeper_stance' ? 'plant' : p.command === 'fracture_mark' ? 'cast' : 'anticipation';
        effects = [{ targetId: pick.id, kind: 'telegraph', amount: 0 }];
        telegraph = { targetId: pick.id, next: p.command === 'keeper_stance' ? 'keeper_strike' : p.command === 'fracture_mark' ? 'fracture_strike' : 'gravorn_crush' };
        text = p.command === 'keeper_stance' ? `Varlgrim menegakkan tongkatnya dan membidik ${pick.name}. Hantaman berat menyusul pada giliran berikutnya!`
          : p.command === 'fracture_mark' ? `Retakan waktu menandai ${pick.name}. Hantamannya jatuh pada giliran berikutnya!`
          : `Gravorn mengangkat lengan batunya ke arah ${pick.name} dan mengeras. Crush menyusul!`;
        break;
      }
      case 'keeper_strike': case 'fracture_strike': case 'gravorn_crush': {
        const t = this.target(a);
        const hit = p.command === 'keeper_strike' ? single(t, damage(a, t, VARLGRIM.power.keeperStrike))
          : p.command === 'fracture_strike' ? single(t, magicDamage(a, t, VARLGRIM.power.fractureStrike))
          : single(t, damage(a, t, C4_POWER.gravornCrush));
        frameKey = 'attack'; clearTelegraph();
        text = `${a.name}: ${p.command === 'keeper_strike' ? 'hantaman tongkat' : p.command === 'fracture_strike' ? 'hantaman retak waktu' : 'crush batu'}. ${dmgText(hit, t)}`;
        break;
      }
      case 'seal_pulse': case 'distortion_wave': {
        sweep(p.command === 'seal_pulse' ? VARLGRIM.power.sealPulse : VARLGRIM.power.distortionWave); frameKey = 'cast';
        text = `Varlgrim: ${p.command === 'seal_pulse' ? 'denyut segel' : 'gelombang distorsi'} menyapu barisan: ${effects.map(e => `${this.nameOf(e.targetId)} ${e.amount}`).join(', ')}.`; break;
      }
      case 'time_bind': {
        const t = this.rotPick(a);
        const hit = single(t, magicDamage(a, t, VARLGRIM.power.timeBind)); frameKey = 'plant';
        // Giliran target tertunda satu slot (seperti chrono_rewind): urutan bergeser, tidak ada yang kehilangan giliran dan Velthia tetap bertindak.
        const seq: string[] = [];
        for (let i = 1; i <= s.order.length; i++) seq.push(s.order[(s.cursor + i) % s.order.length]!);
        const idx = seq.map((id, i) => ({ id, i })).filter(e => s.actors.find(x => x.id === e.id && x.side === 'player' && x.hp > 0));
        let shifted = false;
        if (idx.length >= 2 && idx[0]!.id === t.id) {
          const first = idx[0]!, second = idx[1]!;
          seq[first.i] = second.id; seq[second.i] = first.id; s.order = seq; s.cursor = seq.length - 1; order = [...seq]; shifted = true; s.orderLocked = true;
        }
        if (t.hp > 0) { t.statuses = t.statuses.filter(e => e.id !== 'atk_up' && e.id !== 'concord'); effects.push({ targetId: t.id, kind: 'shift', amount: shifted ? 1 : 0 }); }
        text = `Varlgrim menanam tongkatnya. Waktu ${t.name} terikat: ${dmgText(hit, t)} ${shifted ? 'Gilirannya tertunda satu langkah' : 'Gilirannya sudah di belakang'} dan penguatnya terhapus.`;
        break;
      }
      case 'phase_shift': {
        const next = a.phase ?? 1; phase = next; frameKey = 'plant'; targetId = a.id;
        a.calm = 0;
        if (next === 3) {
          const down = s.actors.filter(t => t.side === 'player' && t.hp <= 0);
          for (const t of down) { t.hp = Math.max(1, Math.ceil(t.stats.HP * VARLGRIM.reviveFraction)); effects.push({ targetId: t.id, kind: 'revive', amount: t.hp }); }
          if (down.length) revived = down.map(t => t.id);
        }
        text = next === 2 ? 'Varlgrim menanam tongkatnya. Waktu di sekeliling bergeser; ia melangkah ke pola yang lebih rapat. Tidak ada serangan.'
          : `Varlgrim menanam tongkatnya dan menatap langit. Heart bergema.${revived ? ' Sekutu yang tumbang bangkit kembali.' : ''} Sesuatu yang besar akan dipanggil.`;
        break;
      }
      case 'meteor_call': {
        this.openWindow(a); frameKey = 'raise';
        const list = this.players(); targetId = list[0]?.id ?? a.id;
        effects = list.map(t => ({ targetId: t.id, kind: 'telegraph' as const, amount: 0 }));
        meteor = this.meteorReport('call', 'meteor');
        text = 'Varlgrim mengangkat tongkatnya dan menahan langit. Sebuah Meteor tergantung. Heart bergema: Perlindungan Velthia pulih. Racun dan Stun terhapus. Meteor jatuh setelah ronde ini; Bertahan atau Selubung tidak akan cukup.';
        break;
      }
      case 'meteor_hold': {
        s.meteor!.holds++; frameKey = 'raise'; meteor = this.meteorReport('hold', 'meteor');
        text = 'Meteor tetap tergantung di langit. Varlgrim menunggu Velthia bertindak.';
        break;
      }
      case 'meteor_fall': {
        const r = this.lethalFall('Meteor', 'meteor');
        effects = r.effects; meteor = r.report; text = r.text; frameKey = 'plant';
        amount = effects.reduce((n, e) => n + e.amount, 0); targetId = effects[0]?.targetId ?? a.id; a.calm = 0;
        break;
      }
      // ---- Riftborn (M06) ----
      case 'rift_lash': {
        const t = this.rotPick(a);
        const hit = single(t, magicDamage(a, t, C4_POWER.riftLash)); frameKey = 'attack';
        text = `Riftborn menyentak dengan cincin retak. ${dmgText(hit, t)}`; break;
      }
      case 'rift_gather': {
        if (a.lethalSurge) {
          this.openWindow(a); frameKey = 'anticipation';
          const list = this.players(); targetId = list[0]?.id ?? a.id;
          effects = list.map(t => ({ targetId: t.id, kind: 'telegraph' as const, amount: 0 }));
          meteor = this.meteorReport('call', 'surge');
          text = 'Cincin Riftborn berhenti, lalu menegang. Sentakan yang mematikan akan datang setelah ronde ini. Perlindungan Velthia pulih dan bisa menahannya.';
        } else {
          const pick = this.rotPick(a); a.intentTargetId = pick.id; a.intentTargetName = pick.name; frameKey = 'anticipation';
          targetId = pick.id; effects = [{ targetId: pick.id, kind: 'telegraph', amount: 0 }]; telegraph = { targetId: pick.id, next: 'rift_surge' };
          text = `Cincin Riftborn berhenti dan berkumpul ke arah ${pick.name}. Sentakan berat menyusul!`;
        }
        break;
      }
      case 'rift_surge': {
        if (a.lethalSurge) {
          const r = this.lethalFall('Sentakan Riftborn', 'surge');
          effects = r.effects; meteor = r.report; text = r.text; frameKey = 'attack';
          amount = effects.reduce((n, e) => n + e.amount, 0); targetId = effects[0]?.targetId ?? a.id; a.calm = 0;
        } else {
          const t = this.target(a);
          const hit = single(t, magicDamage(a, t, C4_POWER.riftSurge)); frameKey = 'attack'; clearTelegraph();
          if (t.hp > 0 && !t.defending && !t.statuses.some(e => e.id === 'def_up')) this.addStatus(t.id, 'stun', 1);
          text = `Riftborn: sentakan berat. ${dmgText(hit, t)}${t.statuses.some(e => e.id === 'stun') ? ` ${t.name} terhenti sejenak.` : ''}`;
        }
        break;
      }
      // ---- Gravorn (M04) ----
      case 'gravorn_heave': {
        const t = this.rotPick(a);
        const hit = single(t, damage(a, t, C4_POWER.gravornHeave)); frameKey = 'attack';
        text = `Gravorn mengayunkan lengan batunya. ${dmgText(hit, t)}`; break;
      }
    }
    // R2: Tangkis Balik membalas serangan fisik musuh.
    if (a.side === 'enemy' && PHYSICAL_ENEMY.has(p.command)) {
      for (const e of [...effects]) {
        if (e.kind !== 'damage' || e.counter || a.hp <= 0) continue;
        const t = s.actors.find(x => x.id === e.targetId);
        if (!t || t.side !== 'player' || !t.counter || t.hp <= 0) continue;
        const back = applyDamage(a, damage(t, a, R2_POWER.tangkisCounter));
        effects.push({ targetId: a.id, kind: 'damage', amount: back.hp, counter: true });
        text += ` ${t.name} membalas! ${a.name} menerima ${back.hp} kerusakan.`;
      }
    }
    if (p.command !== 'gema_takdir') this.chargeGema(a, effects, preHp);
    if (this.godMode && prePlayer) {
      for (const act of s.actors) {
        if (act.side === 'player') {
          const prev = prePlayer.get(act.id);
          if (prev) { act.hp = Math.max(act.hp, prev.hp); act.mp = Math.max(act.mp, prev.mp); }
        } else if (preEnemyHp && effects.some(e => e.targetId === act.id && e.kind === 'damage')) {
          const before = preEnemyHp.get(act.id) ?? act.hp;
          if (before > 0) {
            act.hp = 0;
            const e = effects.find(x => x.targetId === act.id && x.kind === 'damage');
            if (e) e.amount = 9999;
            amount = 9999;
          }
        }
      }
      if (a.side === 'enemy') {
        for (const e of effects) if (e.targetId && prePlayer.has(e.targetId) && (e.kind === 'damage' || e.kind === 'meteor')) { e.amount = 0; delete e.lethal; }
        amount = 0;
      }
    }
    s.log.push(text);
    this.checkOutcome();
    const skillId = ['ground_slam', 'ranting_nakal', 'bukan_aku', 'tunas_bandel', 'tebas_kembar', 'tangkis_balik', 'pecah_zirah', 'getah_lengket', 'gema_takdir'].includes(p.command) || isVelthiaCommand(p.command) || p.command === AEGIS_COMMAND || p.command.startsWith('chrono_') ? p.command : undefined;
    return { amount, targetId, text, actorId: a.id, command: p.command, ...(skillId ? { skillId } : {}), frameKey,
      targetIds: effects.length ? [...new Set(effects.map(e => e.targetId))] : [targetId], effects,
      absorbed: effects.reduce((n, e) => n + (e.absorbed ?? 0), 0), ...(telegraph ? { telegraph } : {}), ...(order ? { order } : {}),
      ...(phase ? { phase } : {}), ...(meteor ? { meteor } : {}), ...(revived ? { revived } : {}) };
  }
  private nameOf(id: string): string { return this.data.actors.find(t => t.id === id)?.name ?? id; }
  /** Recovery must finish before the next turn becomes actionable. */
  finish(token: number): boolean {
    const s = this.data, p = s.pending;
    if (!p || p.token !== token || !p.impacted) return false;
    s.ticks = [];
    if (!s.outcome) {
      const a = this.currentActor();
      if (s.meteor?.open && a.id === 'C02' && a.side === 'player' && p.command !== 'stunned') s.meteor.velthiaActed = true;
      if (a.intent && p.command !== 'stunned') this.advanceIntent(a, p.command);
      if (p.command !== 'stunned') a.stunGuard = false;
      const regen = regenTick(a);
      if (regen) { s.ticks.push({ actorId: a.id, kind: 'regen', amount: regen }); s.log.push(`${a.name} pulih ${regen} HP dari tunas.`); }
      const loss = this.godMode && a.side === 'player' ? 0 : finishStatuses(this.currentActor());
      if (this.godMode && a.side === 'player') a.statuses = a.statuses.map(st => st.id === 'aegis' ? st : ({ ...st, turns: st.turns - 1 })).filter(st => st.turns > 0);
      if (loss) { s.ticks.push({ actorId: a.id, kind: 'poison', amount: loss }); s.log.push(`${this.currentActor().name} menerima ${loss} kerusakan racun.`); }
      this.checkOutcome();
    }
    s.pending = null;
    if (!s.outcome) {
      this.advanceCursor();
      s.turn++;
      this.syncIntents();
      if (this.phaseEntered) { this.phaseSnap = structuredClone(this.data); }
    }
    this.phaseEntered = false;
    return true;
  }
  /**
   * Menjaga niat boss tetap konsisten dengan keadaan (dipanggil di akhir setiap finish): (1) meteor_call/rift_gather tidak pernah
   * berlaku bila Velthia tumbang; (2) pada giliran boss, meteor_fall menjadi meteor_hold bila Velthia belum bertindak sejak telegraf
   * (rift_surge menjadi rift_gather); (3) meteor_hold kembali ke meteor_fall begitu syaratnya terpenuhi.
   */
  /** R2: maju ke aktor hidup berikutnya; di awal ronde urutan dihitung ulang bila SPD turun berubah (D2). */
  private advanceCursor(): void {
    const s = this.data;
    for (let guard = 0; guard <= s.order.length * 2 + 1; guard++) {
      s.cursor++;
      if (s.cursor >= s.order.length) { s.cursor = 0; this.newRound(); }
      if (this.currentActor().hp > 0) return;
    }
  }
  private spdSig(): string { return this.data.actors.filter(a => has(a, 'spd_down')).map(a => a.id).join(','); }
  private newRound(): void {
    const s = this.data;
    if (s.orderLocked) { s.orderLocked = false; return; } // urutan hasil rewind/time_bind dipakai satu ronde; tanda SPD dibandingkan ronde depan
    const sig = this.spdSig();
    if (sig !== (s.orderSig ?? '')) s.order = turnOrder(s.actors, true);
    s.orderSig = sig;
  }
  /** R2 (D1): roll kena/kritis. Musuh berpola (boss, Bab IV) tidak pernah meleset/kritis; God Mode pemain selalu kena. */
  private roll(a: BattleActor, t: BattleActor, force = false): { hit: boolean; crit: boolean } {
    if (this.qaForceCrit && a.side === 'player') return { hit: true, crit: true };
    if (force || (a.side === 'enemy' && PATTERNED_ENEMIES.has(a.id)) || (this.godMode && a.side === 'player')) return { hit: true, crit: false };
    const hit = this.random() * 100 < hitChance(a, t);
    return { hit, crit: hit && this.random() < HIT.crit };
  }
  /** R2 (K7): isi Gema Takdir dari memberi/menerima kerusakan, support, dan sekutu tumbang. Meteor tidak mengisi. */
  private chargeGema(a: BattleActor, effects: EffectResult[], preHp: Map<string, number>): void {
    const s = this.data;
    const add = (t: BattleActor | undefined, n: number): void => { if (t && t.side === 'player' && t.gema !== undefined && t.hp > 0 && n > 0) t.gema = Math.min(GEMA.max, t.gema + n); };
    const actorOf = (id: string): BattleActor | undefined => s.actors.find(x => x.id === id);
    if (a.side === 'player') {
      let gain = 0;
      for (const e of effects) if (e.kind === 'damage' && !e.counter && actorOf(e.targetId)?.side === 'enemy') gain = Math.max(gain, e.crit ? GEMA.crit : GEMA.hit);
      if (!gain && effects.some(e => ['heal', 'shield', 'regen', 'buff', 'mp', 'revive'].includes(e.kind))) gain = GEMA.support;
      add(a, gain);
    }
    for (const e of effects) {
      const t = actorOf(e.targetId);
      if (e.kind === 'damage' && t?.side === 'player' && e.amount > 0) add(t, Math.round(e.amount / t.stats.HP * GEMA.takenScale));
    }
    for (const [id, hp] of preHp) {
      if (hp > 0 && (actorOf(id)?.hp ?? 0) <= 0) for (const o of s.actors) if (o.side === 'player' && o.id !== id) add(o, GEMA.allyKo);
    }
  }
  /** R2 (D3): kroco memilih jurus dan target secara berbobot (deterministik dengan RNG tes 0.5: serangan biasa ke anggota pertama). */
  private planKroco(a: BattleActor): void {
    if (!isKroco(a.id)) return;
    const list = this.players();
    if (!list.length) return;
    const table = KROCO_MOVES[a.id];
    let pick: KrocoMove;
    if (this.data.tutorial && a.id === 'M01') {
      const step = a.aiStep ?? 0; a.aiStep = step + 1;
      pick = table.find(m => m.cmd === (step === 1 ? 'jerit_hampa' : 'attack'))!;
    } else if (a.id === 'M09') {
      // R5c: Kepala Bandit berpola tetap (Gertak -> serang -> Ayunan Lebar -> serang); sekali Tegak Kuda-kuda di HP <= 50%
      if (a.hp <= a.stats.HP / 2 && !a.calm) { a.calm = 1; pick = { cmd: 'tegak_kuda', w: 1, kind: 'buff', status: 'def_up' }; }
      else { const step = a.aiStep ?? 0; a.aiStep = step + 1; const cmd = BANDIT_CHIEF_PATTERN[step % BANDIT_CHIEF_PATTERN.length]!; pick = table.find(m => m.cmd === cmd)!; }
    } else {
      const lastSpecial = a.lastCmd !== undefined && table.find(m => m.cmd === a.lastCmd)?.kind !== 'basic';
      const options = table.filter(m => m.kind === 'basic' || (!lastSpecial && (m.kind === 'debuff' ? list.some(t => !has(t, m.status!)) : m.kind === 'buff' ? !has(a, m.status!) : true)));
      const total = options.reduce((n, m) => n + m.w, 0);
      let r = this.random() * total; pick = options[options.length - 1]!;
      for (const m of options) { if (r < m.w) { pick = m; break; } r -= m.w; }
    }
    a.intent = (pick.cmd === 'attack' ? 'strike' : pick.cmd) as Intent;
    delete a.intentTargetId; delete a.intentTargetName;
    if (pick.kind === 'buff') return;
    // R5c: pola tetap (Kepala Bandit) bisa memilih debuff saat semua sudah terkena -> jangan sampai daftar sasaran kosong
    const fresh = pick.kind === 'debuff' ? list.filter(t => !has(t, pick.status!)) : list;
    const pool = fresh.length ? fresh : list;
    const lowest = pool.reduce((b, t) => t.hp / t.stats.HP < b.hp / b.stats.HP ? t : b, pool[0]!);
    const t = pool.length > 1 && this.random() < 0.25 ? lowest : pool[pool.length - 1 - Math.min(pool.length - 1, Math.floor(this.random() * pool.length))]!;
    a.intentTargetId = t.id; a.intentTargetName = t.name;
  }
  private syncIntents(): void {
    const cur0 = this.data.outcome ? null : this.currentActor();
    if (cur0 && cur0.side === 'enemy' && cur0.hp > 0 && isKroco(cur0.id) && !cur0.intent) this.planKroco(cur0);
    const s = this.data, w = s.meteor;
    if (!w || s.outcome) return;
    const v = s.actors.find(t => t.id === 'C02' && t.side === 'player');
    const vAlive = !!v && v.hp > 0;
    const cur = this.currentActor();
    for (const b of s.actors) {
      if (b.side !== 'enemy' || b.hp <= 0) continue;
      const meteorBoss = b.id === 'C04', riftBoss = b.id === 'M06' && !!b.lethalSurge;
      if (!meteorBoss && !riftBoss) continue;
      const needsHold = w.open && cur === b && vAlive && !w.velthiaActed;
      if (meteorBoss) {
        if (b.intent === 'meteor_call' && !vAlive) b.intent = varlgrimPlainFallback({ phase: b.phase ?? 3, step: b.aiStep ?? 0, calm: b.calm ?? 0, rot: b.rot ?? 0, falls: w.falls });
        else if (b.intent === 'meteor_fall' && needsHold) b.intent = 'meteor_hold';
        else if (b.intent === 'meteor_hold' && !needsHold) b.intent = 'meteor_fall';
      } else {
        if (b.intent === 'rift_gather' && !w.open && !vAlive) b.intent = 'rift_lash';
        else if (b.intent === 'rift_surge' && needsHold) b.intent = 'rift_gather';
      }
    }
  }
  private advanceIntent(a: BattleActor, command: Command): void {
    if (isKroco(a.id)) { a.lastCmd = command; delete a.intent; delete a.intentTargetId; delete a.intentTargetName; return; }
    this.advanceIntentCore(a, command);
    // R2: jurus status sekali-per-battle disisipkan ke pola boss/musuh Bab IV.
    const once = (id: string, when: boolean): void => { if (when && !(a.once ?? []).includes(id)) { a.intent = id as Intent; a.once = [...(a.once ?? []), id]; } };
    if (a.id === 'B01') once('lolongan', a.intent === 'recover' && a.hp > 0 && a.hp <= a.stats.HP * 0.5); // menggantikan jeda goyah, bukan serangan
    else if (a.id === 'B02') once('sumpah_penjaga', a.intent === 'knight_strike' && command === 'knight_recover' && a.hp > 0 && a.hp <= a.stats.HP * 0.6);
    else if (a.id === 'M04') once('getar_lantai', a.intent === 'gravorn_heave' && (a.aiStep ?? 0) >= 2);
    else if (a.id === 'M06' && !a.lethalSurge) once('silau_retak', a.intent === 'rift_lash' && (a.aiStep ?? 0) >= 2);
  }
  private advanceIntentCore(a: BattleActor, command: Command): void {
    if (a.id === 'B03') {
      a.aiStep = (a.aiStep ?? 0) + 1;
      if (command === 'chrono_slam') { delete a.intentTargetId; delete a.intentTargetName; }
      // Transisi fase hanya di luar jeda telegraf (tidak pernah di antara charge dan slam); fase 2 dibuka dengan jeda guard.
      if ((a.phase ?? 1) === 1 && a.hp > 0 && a.hp <= a.stats.HP * CHRONOLITH.phaseThreshold && command !== 'chrono_charge') { a.phase = 2; a.aiStep = -1; }
      a.intent = chronolithIntent(a);
    } else if (a.id === 'C04') {
      this.advanceVarlgrim(a, command as VarlgrimCommand);
    } else if (a.id === 'M06') {
      const cmd = command as RiftbornCommand, v = this.data.actors.find(t => t.id === 'C02' && t.hp > 0 && t.side === 'player');
      if (cmd === 'rift_surge') a.calm = 0; else if (cmd === 'rift_lash') a.calm = (a.calm ?? 0) + 1;
      a.intent = riftbornNext(cmd, a.aiStep ?? 0, !!a.lethalSurge, a.calm ?? 0, !!v);
      if (!a.lethalSurge && cmd !== 'rift_gather') a.aiStep = (a.aiStep ?? 0) + 1;
    } else if (a.id === 'M04') {
      const cmd = command as GravornCommand;
      a.intent = gravornNext(cmd, a.aiStep ?? 0);
      if (cmd !== 'gravorn_brace') a.aiStep = (a.aiStep ?? 0) + 1;
    } else a.intent = a.id === 'B02'
      ? command === 'attack' ? 'knight_guard' : command === 'knight_guard' ? 'knight_thrust' : command === 'knight_thrust' ? 'knight_recover' : 'knight_strike'
      : command === 'attack' ? 'windup' : command === 'boss_windup' ? 'sweep' : command === 'boss_sweep' ? 'recover' : 'strike';
  }
  /**
   * Varlgrim: fase hanya bertransisi di luar jeda telegraf (setelah aksi yang BUKAN stance/mark/call/hold). Transisi = jeda `phase_shift`
   * tanpa kerusakan, lalu pola fase baru. Meteor tidak dipanggil bila Velthia tumbang dan tidak sebelum >= 2 aksi biasa.
   */
  private advanceVarlgrim(a: BattleActor, command: VarlgrimCommand): void {
    const v = this.data.actors.find(t => t.id === 'C02' && t.side === 'player' && t.hp > 0);
    if (command === 'meteor_fall' || command === 'phase_shift') a.calm = 0; else if (isPlainCommand(command)) a.calm = (a.calm ?? 0) + 1;
    const target = varlgrimPhaseFor(a.hp, a.stats.HP);
    if (!LEAD_IN[command] && a.hp > 0 && target > (a.phase ?? 1)) {
      a.phase = target; a.aiStep = 0; a.calm = 0; a.intent = 'phase_shift';
      if (target === 3) this.phaseEntered = true;
      return;
    }
    const pick = varlgrimNext(command, { phase: a.phase ?? 1, step: a.aiStep ?? 0, calm: a.calm ?? 0, rot: a.rot ?? 0, falls: this.data.meteor?.falls ?? 0 }, !!v);
    if (pick.use === 'step') a.aiStep = (a.aiStep ?? 0) + 1;
    if (pick.use === 'rot') a.rot = (a.rot ?? 0) + 1;
    a.intent = pick.next;
  }
  addStatus(actorId: string, id: StatusId, turns: number): void {
    if (!Number.isInteger(turns) || turns < 1) throw new Error('Invalid status duration');
    const a = this.data.actors.find(t => t.id === actorId);
    if (!a || a.hp <= 0) return;
    if (id === 'stun' && a.id === 'C02' && this.data.meteor?.open) return; // Velthia kebal Stun selama jendela ancaman besar
    if (id === 'stun' && (BOSS_IDS.has(a.id) || a.stunGuard)) return; // R2 (P6): boss kebal Stun; tidak bisa Stun dua giliran berturut-turut
    if (BOSS_IDS.has(a.id) && DEBUFFS.has(id)) turns = Math.min(turns, STATUS_TURNS.boss);
    const opposite = OPPOSITE[id];
    if (opposite && a.statuses.some(s => s.id === opposite)) { a.statuses = a.statuses.filter(s => s.id !== opposite); return; } // naik dan turun saling meniadakan
    const existing = a.statuses.find(s => s.id === id);
    if (existing) existing.turns = Math.max(existing.turns, turns); // refresh, never stack multipliers
    else a.statuses.push({ id, turns });
  }
  private checkOutcome(): void {
    if (this.data.outcome === 'escaped') return;
    if (!this.data.actors.some(a => a.side === 'player' && a.hp > 0)) this.data.outcome = 'defeat';
    else if (!this.data.actors.some(a => a.side === 'enemy' && a.hp > 0)) this.data.outcome = 'victory';
  }
}
