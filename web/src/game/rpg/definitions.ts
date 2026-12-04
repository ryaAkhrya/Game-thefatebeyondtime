import type { Stats } from '../combat/BattleEngine';

/** Phase 3 balancing and new passive/item names are DRAFT; no narrative unlocks are invented. */
export type ClassId = 'swordsman' | 'mage' | 'royal_mage';
export type EquipmentSlot = 'weapon' | 'armor';
/**
 * Kurva EXP bersama (Phase 8): indeks i = EXP kumulatif untuk mencapai level i+1. Lima entri pertama TIDAK BOLEH berubah
 * (save lama sah tanpa migrasi). Panjang array = level maksimum; entri terakhir = batas EXP. DRAFT, tinjau setelah playtest.
 */
export const LEVEL_THRESHOLDS: readonly number[] = [0, 25, 70, 140, 235, 300, 395, 500, 650, 800];
export const MAX_LEVEL = LEVEL_THRESHOLDS.length;
export const EXP_CAP = LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1]!;
export interface ProgressionProfile {
  id: string; classId: ClassId; base: Stats; growth: Stats; thresholds: readonly number[];
  /** Opsional: pertumbuhan per level SESUDAH `lateFromLevel` (level di atasnya memakai ini; level <= lateFromLevel tetap memakai `growth`). */
  lateGrowth?: Stats; lateFromLevel?: number;
  /**
   * R2 (P3): bonus pasif lama (dulu dibeli dengan poin jurus) dilebur ke pertumbuhan. Bonus berlaku mulai `level`,
   * pada jadwal yang sama dengan saat pasif itu paling cepat bisa dibuka dengan poin jurus.
   */
  levelBonuses?: readonly { level: number; bonus: Partial<Stats>; from: string }[];
}
/**
 * R2 (K8): `moves` = jurus aktif (maks 3), `knownMoves` = semua yang pernah dipelajari (termasuk yang dilupakan/ditolak; untuk
 * NPC Pengingat Jurus), `pendingMoves` = jurus baru yang menunggu keputusan pemain. Poin jurus dihapus.
 */
export interface CharacterProgress {
  classId: ClassId; level: number; exp: number; baseStats: Stats;
  moves: string[]; knownMoves: string[]; pendingMoves: string[]; equipment: Record<EquipmentSlot, string | null>;
}
export interface RpgState { gold: number; characters: Record<string, CharacterProgress> }
export const MAX_GOLD = 999999;
export const MAX_ITEMS = 999;
export const YARIC_PROFILE: ProgressionProfile = {
  id: 'C01', classId: 'swordsman',
  base: { HP: 96, MP: 12, ATK: 16, DEF: 6, MAG: 5, MDEF: 7, SPD: 10 },
  growth: { HP: 12, MP: 2, ATK: 3, DEF: 1, MAG: 1, MDEF: 1, SPD: 1 },
  // Level 6-10 (DRAFT): tetap penyerang fisik berat, tetapi ATK/HP tumbuh lebih pelan agar kerusakan tidak meledak.
  lateGrowth: { HP: 11, MP: 2, ATK: 2, DEF: 1, MAG: 1, MDEF: 1, SPD: 1 }, lateFromLevel: 5,
  levelBonuses: [
    { level: 2, bonus: { ATK: 2 }, from: 'heavy_grip' }, { level: 3, bonus: { DEF: 2 }, from: 'firm_stance' },
    { level: 5, bonus: { ATK: 2 }, from: 'keen_edge' }, { level: 6, bonus: { HP: 14, MP: 3 }, from: 'deep_breath' },
    { level: 8, bonus: { DEF: 1, MDEF: 2, SPD: 1 }, from: 'veteran_poise' },
  ],
  thresholds: LEVEL_THRESHOLDS,
};
/** ASSUMPTION / DRAFT: Torvan starts below Yaric's physical power, with faster support turns. */
export const TORVAN_PROFILE: ProgressionProfile = {
  id: 'C03', classId: 'mage',
  base: { HP: 62, MP: 20, ATK: 7, DEF: 5, MAG: 15, MDEF: 11, SPD: 13 },
  growth: { HP: 7, MP: 4, ATK: 1, DEF: 1, MAG: 2, MDEF: 2, SPD: 1 },
  lateGrowth: { HP: 6, MP: 3, ATK: 1, DEF: 1, MAG: 1, MDEF: 2, SPD: 1 }, lateFromLevel: 5,
  thresholds: LEVEL_THRESHOLDS,
};
/** ASSUMPTION / DRAFT Chapter III: Ratu tanpa senjata; HP rendah, MP/MAG/MDEF tinggi, kecepatan di bawah Yaric. */
export const VELTHIA_PROFILE: ProgressionProfile = {
  id: 'C02', classId: 'royal_mage',
  base: { HP: 70, MP: 26, ATK: 6, DEF: 5, MAG: 16, MDEF: 12, SPD: 9 },
  growth: { HP: 8, MP: 4, ATK: 1, DEF: 1, MAG: 2, MDEF: 2, SPD: 1 },
  // Level 6-10 (DRAFT): tetap rapuh (HP rendah); MAG tumbuh pelan agar Denyut/Pulih tidak melonjak, MDEF tetap unggul.
  lateGrowth: { HP: 7, MP: 3, ATK: 0, DEF: 1, MAG: 1, MDEF: 2, SPD: 1 }, lateFromLevel: 5,
  levelBonuses: [
    { level: 2, bonus: { MAG: 2 }, from: 'gentle_light' }, { level: 3, bonus: { DEF: 1, MDEF: 2 }, from: 'royal_poise' },
    { level: 5, bonus: { MP: 6 }, from: 'clear_mind' }, { level: 7, bonus: { HP: 10, MDEF: 2 }, from: 'calm_veil' },
    { level: 9, bonus: { MAG: 2 }, from: 'echo_focus' },
  ],
  thresholds: LEVEL_THRESHOLDS,
};
export const PROFILES: Readonly<Record<string, ProgressionProfile>> = { C01: YARIC_PROFILE, C03: TORVAN_PROFILE, C02: VELTHIA_PROFILE };
/** Perlengkapan awal per anggota (slot kosong = null; Velthia tidak punya senjata). */
export const STARTING_EQUIPMENT: Readonly<Record<string, Record<EquipmentSlot, string | null>>> = {
  C01: { weapon: 'yaric_greatsword', armor: 'travel_coat' },
  C03: { weapon: 'twig_staff', armor: null },
  C02: { weapon: null, armor: 'royal_robe' },
};
export interface ItemDefinition {
  id: string; name: string; description: string; kind: 'consumable' | 'equipment' | 'key';
  buy: number; sell: number; sellable: boolean; healHP?: number;
  /** R3 (F4): penolak encounter liar — jumlah langkah aktif. */
  wardSteps?: number;
  slot?: EquipmentSlot; classes?: readonly ClassId[]; bonus?: Partial<Stats>;
}
export const ITEMS: Readonly<Record<string, ItemDefinition>> = {
  potion: { id: 'potion', name: 'Potion', description: 'Pulihkan hingga 36 HP. Tidak dipakai saat HP penuh.', kind: 'consumable', healHP: 36, buy: 12, sell: 6, sellable: true },
  // R3 (F4): penolak encounter liar (DECISIONS D07 "repel item opsional"). Nama, harga, dan durasi DRAF.
  warding_item: { id: 'warding_item', name: 'Dupa Penolak', description: 'Asapnya membuat monster liar menjauh selama 120 langkah. Tidak berpengaruh pada pertarungan cerita. Data DRAF.', kind: 'consumable', wardSteps: 120, buy: 15, sell: 7, sellable: true },
  yaric_greatsword: { id: 'yaric_greatsword', name: 'Pedang Besar', description: 'Greatsword berat. ATK +4. Tampilan pedang tetap.', kind: 'equipment', slot: 'weapon', classes: ['swordsman'], bonus: { ATK: 4 }, buy: 0, sell: 0, sellable: false },
  // R5c (H2): pakaian Yaric mengubah tampilan (warna mantel) di eksplorasi, battle & potret; lihat rpg/outfits.ts. ID lama tetap.
  travel_coat: { id: 'travel_coat', name: 'Mantel Pengembara', description: 'Mantel merah pengembara. DEF +2. Data perlengkapan DRAF.', kind: 'equipment', slot: 'armor', classes: ['swordsman', 'mage', 'royal_mage'], bonus: { DEF: 2 }, buy: 20, sell: 8, sellable: true },
  market_jacket: { id: 'market_jacket', name: 'Jaket Pasar Aveloria', description: 'Jaket biru tua buatan penjahit pasar. DEF +2, MDEF +2. Mengubah warna mantel Yaric. Data DRAF.', kind: 'equipment', slot: 'armor', classes: ['swordsman'], bonus: { DEF: 2, MDEF: 2 }, buy: 45, sell: 18, sellable: true },
  warden_vest: { id: 'warden_vest', name: 'Rompi Penjaga', description: 'Rompi hijau zaitun ala penjaga jalan. DEF +3, SPD +1. Mengubah warna mantel Yaric. Data DRAF.', kind: 'equipment', slot: 'armor', classes: ['swordsman'], bonus: { DEF: 3, SPD: 1 }, buy: 70, sell: 28, sellable: true },
  // Test harness only: never granted by Chapter I or placed in the forest.
  qa_staff: { id: 'qa_staff', name: 'Tongkat Uji', description: 'Perlengkapan uji kelas penyihir; bukan hadiah cerita.', kind: 'equipment', slot: 'weapon', classes: ['mage'], bonus: { MAG: 3 }, buy: 20, sell: 8, sellable: true },
  qa_key: { id: 'qa_key', name: 'Penanda Uji', description: 'Barang penting uji. Tidak dijual atau dibuang.', kind: 'key', buy: 0, sell: 0, sellable: false },
  royal_robe: { id: 'royal_robe', name: 'Jubah Istana', description: 'Jubah sederhana Velthia. DEF +2, MDEF +3. Data DRAF.', kind: 'equipment', slot: 'armor', classes: ['royal_mage'], bonus: { DEF: 2, MDEF: 3 }, buy: 0, sell: 0, sellable: false },
  twig_staff: { id: 'twig_staff', name: 'Tongkat Ranting', description: 'Tongkat kecil Torvan. MAG +2. Data DRAF.', kind: 'equipment', slot: 'weapon', classes: ['mage'], bonus: { MAG: 2 }, buy: 0, sell: 0, sellable: false },
  // Phase 8: hanya dari peti Benteng Penjaga (tidak dijual). Nama dan angka DRAF.
  warden_plate: { id: 'warden_plate', name: 'Zirah Penjaga', description: 'Zirah tua para penjaga Benteng. DEF +3. Hanya untuk petarung pedang. Data DRAF.', kind: 'equipment', slot: 'armor', classes: ['swordsman'], bonus: { DEF: 3 }, buy: 0, sell: 0, sellable: false },
  keeper_robe: { id: 'keeper_robe', name: 'Jubah Pengawas', description: 'Jubah tenun para pengawas Benteng. DEF +2, MDEF +4. Hanya untuk penyihir kerajaan. Data DRAF.', kind: 'equipment', slot: 'armor', classes: ['royal_mage'], bonus: { DEF: 2, MDEF: 4 }, buy: 0, sell: 0, sellable: false },
};
export const STARTER_ITEMS = { yaric_greatsword: 1, travel_coat: 1 };
/** R2 (K8): pohon jurus/poin jurus dihapus. Jurus aktif ada di rpg/moves.ts; bonus pasif lama dilebur ke `levelBonuses` profil. */
export const HOLLOWLING_REWARD = { id: 'reward.first_hollowling.rpg', exp: 25, gold: 8 } as const;
