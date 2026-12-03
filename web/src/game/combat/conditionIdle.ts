/**
 * R2c (§8.4 C6): idle per kondisi. MURNI (tanpa Phaser) agar aturan prioritas & ambang bisa dites unit.
 * Tampilan (tint, bintang, gelembung, merunduk, terhuyung) digambar BattleScene dengan tween/overlay — tanpa gambar ulang sprite.
 */
export interface ConditionActor { hp: number; stats: { HP: number }; statuses: readonly { id: string }[] }

export interface ConditionState {
  /** HP di bawah 30%: napas lebih lambat, sesekali terhuyung, kedip merah. */
  low: boolean;
  poison: boolean;
  stun: boolean;
  slow: boolean;
  ko: boolean;
}

export const CONDITION = {
  lowRatio: 0.3,
  /** Pengali durasi frame idle saat sekarat (napas lebih lambat). */
  lowBreath: 1.5,
  /** Kedip merah: frekuensi (Hz) dan ambang sinus (bagian siklus yang merah). */
  blinkHz: 1.1,
  blinkCut: 0.55,
  /** Terhuyung: tiap N ms, goyang 1 px selama M ms. */
  staggerEveryMs: 2600,
  staggerMs: 180,
  /** Miring saat Stun (derajat) dan merunduk saat SPD↓ (piksel panggung). */
  stunAngle: 6,
  crouchPx: 2,
  /** Gelembung racun: jeda antarmunculan (ms). */
  bubbleEveryMs: 380,
  tint: { poison: 0xb4eea4, slow: 0xaec2ff, low: 0xff8a80, ko: 0x8e8a9c, none: 0xffffff },
} as const;

export function conditionOf(a: ConditionActor): ConditionState {
  const has = (id: string): boolean => a.statuses.some(s => s.id === id);
  const ko = a.hp <= 0;
  return {
    ko,
    low: !ko && a.hp / Math.max(1, a.stats.HP) < CONDITION.lowRatio,
    poison: !ko && has('poison'),
    stun: !ko && has('stun'),
    slow: !ko && has('spd_down'),
  };
}

/** Tint dasar (prioritas KO > Racun > SPD↓); kedip merah sekarat menimpa sesaat. `tMs` = jam scene. */
export function conditionTint(c: ConditionState, tMs: number): number {
  if (c.ko) return CONDITION.tint.ko;
  if (c.low && Math.sin((tMs / 1000) * Math.PI * 2 * CONDITION.blinkHz) > CONDITION.blinkCut) return CONDITION.tint.low;
  if (c.poison) return CONDITION.tint.poison;
  if (c.slow) return CONDITION.tint.slow;
  return CONDITION.tint.none;
}

/** Offset terhuyung (px) pada jam `tMs`; fase per aktor agar tidak serempak. */
export function staggerOffset(c: ConditionState, tMs: number, phaseMs = 0): number {
  if (!c.low || c.stun) return 0;
  const t = (tMs + phaseMs) % CONDITION.staggerEveryMs;
  if (t >= CONDITION.staggerMs) return 0;
  return Math.floor(t / 45) % 2 === 0 ? -1 : 1;
}
