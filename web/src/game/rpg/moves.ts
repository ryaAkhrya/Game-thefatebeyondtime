import { VELTHIA_SKILL_INFO } from './velthia';

/**
 * R2 (K8): jurus pemain per level ala Pokémon. Maksimal 3 jurus aktif per karakter; jurus ke-4 masuk antrean `pendingMoves`
 * dan pemain memilih jurus yang dilupakan (layar "Jurus Baru"). Jurus yang dilupakan atau ditolak tetap tercatat di
 * `knownMoves` agar NPC Pengingat Jurus bisa mengajarkannya lagi. Poin jurus sudah dihapus.
 * Angka DRAFT: lihat docs/production/revision01/R2_BATTLE_DESIGN.md §4.
 */
export const MAX_ACTIVE_MOVES = 3;
/** `self` = tanpa pilih target (Tangkis Balik). */
export type MoveTarget = 'enemy' | 'ally' | 'allies' | 'yaric' | 'self';
export type MoveKind = 'physical' | 'magic' | 'support';
export interface MoveInfo { id: string; name: string; mp: number; target: MoveTarget; kind: MoveKind; description: string }
export type PartyId = 'C01' | 'C02' | 'C03';

export const PLAYER_MOVES: Readonly<Record<string, MoveInfo>> = {
  // ---- Yaric (C01) ----
  ground_slam: { id: 'ground_slam', name: 'Ground Slam', mp: 4, target: 'enemy', kind: 'physical', description: '4 MP. Hantaman tanah, kerusakan fisik besar. Bisa memotong sapuan Mournfang.' },
  tebas_kembar: { id: 'tebas_kembar', name: 'Tebas Kembar', mp: 5, target: 'enemy', kind: 'physical', description: '5 MP. Dua tebasan cepat. Tiap tebasan bisa kena, meleset, atau kritis sendiri.' },
  tangkis_balik: { id: 'tangkis_balik', name: 'Tangkis Balik', mp: 4, target: 'self', kind: 'support', description: '4 MP. Bertahan sampai giliran berikutnya dan membalas tiap serangan fisik yang masuk.' },
  pecah_zirah: { id: 'pecah_zirah', name: 'Pecah Zirah', mp: 6, target: 'enemy', kind: 'physical', description: '6 MP. Tebasan berat yang menurunkan DEF musuh selama 3 giliran.' },
  // ---- Torvan (C03) ----
  ranting_nakal: { id: 'ranting_nakal', name: 'Ranting Nakal', mp: 3, target: 'enemy', kind: 'magic', description: '3 MP. Sihir daun; ampuh pada musuh berpelindung dan bisa memutus kuda-kuda Veyrath.' },
  bukan_aku: { id: 'bukan_aku', name: 'Bukan Aku!', mp: 2, target: 'ally', kind: 'support', description: '2 MP. DEF satu sekutu naik sampai ia selesai bertindak.' },
  tunas_bandel: { id: 'tunas_bandel', name: 'Tunas Bandel', mp: 4, target: 'ally', kind: 'support', description: '4 MP. Pulihkan 24 HP satu sekutu.' },
  getah_lengket: { id: 'getah_lengket', name: 'Getah Lengket', mp: 3, target: 'enemy', kind: 'magic', description: '3 MP. Sihir getah ringan yang memperlambat satu musuh (SPD turun).' },
  // ---- Velthia (C02): satu sumber dengan rpg/velthia.ts ----
  ...Object.fromEntries(Object.values(VELTHIA_SKILL_INFO).map(v => [v.id, {
    id: v.id, name: v.name, mp: v.mp, target: v.target, kind: v.id === 'velthia_pulse' ? 'magic' as const : 'support' as const, description: v.description,
  }])),
};

/** Urutan belajar per karakter. Level di sini = level saat jurus dipelajari. */
export const LEARNSETS: Readonly<Record<PartyId, readonly { id: string; level: number }[]>> = {
  C01: [{ id: 'ground_slam', level: 1 }, { id: 'tebas_kembar', level: 3 }, { id: 'tangkis_balik', level: 5 }, { id: 'pecah_zirah', level: 7 }],
  C03: [{ id: 'ranting_nakal', level: 1 }, { id: 'bukan_aku', level: 1 }, { id: 'tunas_bandel', level: 1 }, { id: 'getah_lengket', level: 2 }],
  C02: Object.values(VELTHIA_SKILL_INFO).map(v => ({ id: v.id, level: v.unlockLevel })),
};

export const isPartyId = (id: string): id is PartyId => id === 'C01' || id === 'C02' || id === 'C03';
/** Semua jurus yang tersedia sampai `level` (urutan belajar). */
export function movesUpTo(id: PartyId, level: number): string[] {
  return LEARNSETS[id].filter(m => m.level <= level).map(m => m.id);
}
/** Jurus yang dipelajari tepat saat naik dari `from` ke `to` (eksklusif from, inklusif to). */
export function movesBetween(id: PartyId, from: number, to: number): string[] {
  return LEARNSETS[id].filter(m => m.level > from && m.level <= to).map(m => m.id);
}
export interface MoveState { moves: string[]; knownMoves: string[]; pendingMoves: string[] }
/** Karakter baru/migrasi: tiga jurus pertama aktif, sisanya menunggu keputusan pemain. */
export function initialMoveState(id: PartyId, level: number): MoveState {
  const all = movesUpTo(id, level);
  const moves = all.slice(0, MAX_ACTIVE_MOVES);
  return { moves, knownMoves: [...moves], pendingMoves: all.slice(MAX_ACTIVE_MOVES) };
}
/** Tambahkan jurus baru hasil naik level: langsung aktif bila slot masih ada, selain itu masuk antrean. Tidak memutasi input. */
export function learnMoves(state: MoveState, learned: readonly string[]): MoveState {
  const next: MoveState = { moves: [...state.moves], knownMoves: [...state.knownMoves], pendingMoves: [...state.pendingMoves] };
  for (const id of learned) {
    if (next.knownMoves.includes(id) || next.pendingMoves.includes(id)) continue;
    if (next.moves.length < MAX_ACTIVE_MOVES && next.pendingMoves.length === 0) { next.moves.push(id); next.knownMoves.push(id); }
    else next.pendingMoves.push(id);
  }
  return next;
}
