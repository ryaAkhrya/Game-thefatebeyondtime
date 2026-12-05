/**
 * R8a: profil gerak serangan per aktor + jurus (MURNI, tanpa Phaser; diuji unit).
 * Tujuan GD: tiap serangan punya ancang-ancang -> kena -> kembali, dan tiap musuh punya beberapa variasi gerak
 * (bukan satu pose yang sama untuk semua jurus). Tempo battle juga diperlambat (lihat tempoTimeline).
 *
 * Gerak dikerjakan BattleScene dengan tween posisi/skala di sekitar pivot kaki, jadi berlaku untuk atlas apa pun.
 */
import type { ActionClass, TimelineSpec } from './presentation';

export type MotionKind =
  /** lari ke target, pukul, kembali */
  | 'lunge'
  /** terjang rendah & cepat dengan bayangan sisa */
  | 'dash'
  /** lompat melengkung ke target, pukul saat mendarat, lompat kecil kembali */
  | 'leap'
  /** mundur selangkah + gemetar, lalu serbu cepat (pukulan berat) */
  | 'charge'
  /** terjang dengan dua tebasan beruntun */
  | 'double'
  /** maju selangkah di tempat lalu merapal/menembak (proyektil, debuff jarak jauh) */
  | 'cast'
  /** gemetar + denyut skala di tempat (teriakan, gertakan) */
  | 'shout'
  /** merunduk dan menahan (buff bertahan) */
  | 'brace'
  /** naik lalu menghentak tanah di tempat */
  | 'stomp'
  /** memudar lalu muncul kembali (langkah bayangan) */
  | 'blink'
  /** tanpa gerak tambahan (aksi yang punya animasi khusus sendiri) */
  | 'none';

export type AnticipationKind = 'crouch' | 'lean_back' | 'rise' | 'tremble' | 'none';
export interface MotionProfile { kind: MotionKind; anticipation: AnticipationKind }

/** Gerak yang mendatangi target (memakai cabang terjang di BattleScene). */
export const APPROACH_KINDS: ReadonlySet<MotionKind> = new Set<MotionKind>(['lunge', 'dash', 'leap', 'charge', 'double']);
export const isApproach = (m: MotionProfile): boolean => APPROACH_KINDS.has(m.kind);

const P = (kind: MotionKind, anticipation: AnticipationKind = 'crouch'): MotionProfile => ({ kind, anticipation });

/** Gerak per jurus (berlaku untuk semua aktor yang memakainya). */
const BY_COMMAND: Readonly<Record<string, MotionProfile>> = {
  // ---- pemain
  tebas_kembar: P('double'), pecah_zirah: P('charge', 'lean_back'), gema_takdir: P('charge', 'rise'),
  ranting_nakal: P('cast', 'lean_back'), getah_lengket: P('cast', 'lean_back'), velthia_pulse: P('cast', 'rise'),
  bukan_aku: P('shout', 'tremble'), tunas_bandel: P('cast', 'rise'),
  velthia_mend: P('cast', 'rise'), velthia_ward: P('cast', 'rise'), velthia_bloom: P('cast', 'rise'), velthia_concord: P('cast', 'rise'),
  defend: P('brace', 'none'), tangkis_balik: P('brace', 'lean_back'), potion: P('none', 'none'),
  // ---- kroco Bab I–III
  jerit_hampa: P('shout', 'tremble'), tarikan_bayang: P('dash', 'lean_back'),
  spora: P('cast', 'tremble'), akar_jerat: P('stomp', 'rise'), kulit_kayu: P('brace', 'none'),
  kilat_wisp: P('cast', 'rise'), silau: P('cast', 'rise'), desis_dingin: P('shout', 'lean_back'),
  hantam_sumpah: P('charge', 'rise'), oath_brace: P('brace', 'none'),
  // ---- R5c bandit, kroco baru, elit
  gertak: P('shout', 'tremble'), tebas_golok: P('leap', 'crouch'), pisau_beracun: P('dash', 'lean_back'),
  // R11d: Kepala Bandit pemanah -> Ayunan Lebar = hujan panah di tempat (cast)
  ayunan_lebar: P('cast', 'lean_back'), tegak_kuda: P('brace', 'none'), seruduk: P('charge', 'tremble'),
  cangkang_lumut: P('brace', 'none'), gigitan: P('double', 'crouch'), langkah_bayang: P('blink', 'none'),
  cakar_senja: P('double', 'crouch'), duri_berbisa: P('cast', 'tremble'), kabut_pucat: P('cast', 'rise'), nyala_ulang: P('shout', 'rise'),
  // ---- boss
  boss_sweep: P('charge', 'lean_back'), boss_windup: P('brace', 'none'), boss_recover: P('none', 'none'), lolongan: P('shout', 'tremble'),
  knight_thrust: P('dash', 'lean_back'), knight_guard: P('brace', 'none'), knight_recover: P('none', 'none'), sumpah_penjaga: P('shout', 'rise'),
  chrono_slam: P('charge', 'rise'), chrono_sweep: P('cast', 'lean_back'), chrono_charge: P('none', 'tremble'), chrono_guard: P('brace', 'none'), chrono_rewind: P('none', 'rise'),
  keeper_strike: P('lunge', 'lean_back'), fracture_strike: P('charge', 'lean_back'),
  rift_lash: P('dash', 'lean_back'), rift_surge: P('charge', 'rise'), silau_retak: P('cast', 'rise'),
  gravorn_heave: P('charge', 'tremble'), gravorn_crush: P('leap', 'crouch'), getar_lantai: P('stomp', 'rise'), gravorn_brace: P('brace', 'none'),
  // Varlgrim temporal & meteor + Perlindungan punya animasi khusus yang sudah disinkronkan: tanpa gerak tambahan.
  keeper_stance: P('none', 'none'), time_bind: P('none', 'none'), seal_pulse: P('none', 'none'), fracture_mark: P('none', 'none'),
  distortion_wave: P('none', 'none'), phase_shift: P('none', 'none'), meteor_call: P('none', 'none'), meteor_hold: P('none', 'none'),
  meteor_fall: P('none', 'none'), velthia_aegis: P('none', 'none'), rift_gather: P('none', 'none'), ground_slam: P('none', 'none'),
};

/** Perintah yang punya profil gerak eksplisit (QA: jurus baru wajib didaftarkan). */
export const hasExplicitMotion = (command: string): boolean => Object.hasOwn(BY_COMMAND, command) || command === 'attack';

/** Serangan dasar ('attack') dibedakan per aktor agar musuh berbeda bergerak berbeda. */
const ATTACK_BY_ACTOR: Readonly<Record<string, MotionProfile>> = {
  C01: P('lunge'), C03: P('lunge', 'lean_back'), C02: P('cast', 'rise'),
  M01: P('leap'), M01E: P('leap'), M02: P('lunge', 'tremble'), M02E: P('lunge', 'tremble'),
  M05: P('lunge', 'lean_back'), M07: P('lunge', 'lean_back'), M08: P('dash', 'crouch'), M09: P('cast', 'lean_back'),
  M10: P('lunge', 'tremble'), M11: P('dash', 'crouch'), B01: P('leap'), B02: P('lunge', 'lean_back'), B03: P('charge', 'rise'),
  M04: P('charge', 'tremble'), M06: P('dash', 'lean_back'), C04: P('lunge', 'lean_back'),
};

export function motionFor(actorId: string, command: string): MotionProfile {
  if (command === 'attack') return ATTACK_BY_ACTOR[actorId] ?? P('lunge');
  return BY_COMMAND[command] ?? P('cast', 'rise');
}

/**
 * Besaran gerak (px logis panggung) — satu sumber agar mudah dirasakan ulang. Hanya TRANSLASI, tanpa skala:
 * squash/stretch pada zoom bilangan bulat menghapus/menggandakan baris piksel. Pose jongkok berasal dari frame atlas.
 */
export const MOTION = {
  leanBackPx: 10, tremblePx: 2, risePx: 3, chargeBackPx: 18, leapArcPx: 46, hopBackArcPx: 14,
  castStepPx: 10, stompRisePx: 10, doubleRecoilPx: 12,
} as const;

/**
 * R8a tempo: GD meminta battle tidak terlalu cepat. Fase gerak diperpanjang ×1,25 (hitstop & konfirmasi tetap supaya pukulan
 * tetap tegas). Linimasa meteor/Perlindungan sudah disinkronkan dengan VFX khusus: tidak diubah.
 */
export const TEMPO = 1.25;
const TEMPO_LOCKED: ReadonlySet<ActionClass> = new Set<ActionClass>(['meteor_telegraph', 'meteor_fall', 'aegis_cast']);
export function tempoTimeline(t: TimelineSpec, cls: ActionClass, k = TEMPO): TimelineSpec {
  if (TEMPO_LOCKED.has(cls)) return t;
  const s = (v: number): number => Math.round(v * k);
  return { ...t, anticipation: s(t.anticipation), windup: s(t.windup), execution: Math.round(t.execution * (1 + (k - 1) / 2)),
    reaction: s(t.reaction), recovery: s(t.recovery), handoff: s(t.handoff) };
}
