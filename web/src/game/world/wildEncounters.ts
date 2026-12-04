/**
 * R3 (F4, F6): random encounter di zona rumput tinggi. MURNI (tanpa Phaser) agar ambang, cooldown, dan tabel berbobot
 * bisa dites. Desain: docs/production/revision01/R3_WORLD_DESIGN.md §2 D1–D3.
 *  - hanya di area luar tertentu (bukan kota/kuil/benteng), hanya sesudah gerbang cerita terpenuhi;
 *  - ambang 14–26 langkah (1 langkah = 16 px gerak di dalam zona); scene baru (mis. pulang dari battle) mulai dari 0 = cooldown alami;
 *  - memakai monster yang sudah ada (M01–M03); hadiah kecil, tanpa item, dapat diulang.
 */
import { C2 } from '../story/chapter2Flags';
import { R5C_NAMES, R5C_WILD_REWARD } from '../combat/r5cEnemies';

export const WILD_ENCOUNTERS = ['wild_m01', 'wild_m02', 'wild_m03', 'wild_m01_m02', 'wild_m01_m03', 'wild_m02_m03',
  // R5c (K5): kroco baru & elit (combat/r5cEnemies.ts)
  'wild_m10', 'wild_m11', 'wild_m10_m02', 'wild_m11_m03', 'wild_m01e', 'wild_m02e', 'wild_m03e'] as const;
export type WildEncounterId = (typeof WILD_ENCOUNTERS)[number];
export const isWildEncounter = (id: string): id is WildEncounterId => (WILD_ENCOUNTERS as readonly string[]).includes(id);

export type WildMonsterId = 'M01' | 'M02' | 'M03' | 'M10' | 'M11' | 'M01E' | 'M02E' | 'M03E';
export const WILD_PARTY: Readonly<Record<WildEncounterId, readonly WildMonsterId[]>> = {
  wild_m01: ['M01'], wild_m02: ['M02'], wild_m03: ['M03'],
  wild_m01_m02: ['M01', 'M02'], wild_m01_m03: ['M01', 'M03'], wild_m02_m03: ['M02', 'M03'],
  wild_m10: ['M10'], wild_m11: ['M11'], wild_m10_m02: ['M10', 'M02'], wild_m11_m03: ['M11', 'M03'],
  wild_m01e: ['M01E'], wild_m02e: ['M02E'], wild_m03e: ['M03E'],
};
const PER_MONSTER: Readonly<Record<WildMonsterId, { exp: number; gold: number }>> = { M01: { exp: 9, gold: 3 }, M02: { exp: 11, gold: 4 }, M03: { exp: 11, gold: 4 }, ...R5C_WILD_REWARD };
/**
 * R3 sisa (F4): plafon EXP liar per tahap cerita. EXP liar penuh, tetapi TIDAK PERNAH mendorong EXP Yaric melewati plafon
 * tahap itu (sesudahnya 0 EXP, emas tetap). Hadiah naskah tetap boleh melewati plafon. Jadi encounter liar bisa menutup
 * kekurangan level, tetapi grinding tidak membuat party kelewat kuat sebelum boss. Angka DRAF; dasar: simulasi EXP
 * (tests/unit/revision01-r3-sisa.test.ts) + simulasi battle boss kelewat level (tests/unit/r2-balance.test.ts) — lihat PROGRESS.md.
 *  - Bab I (jalur wajib pra-Mournfang 25 EXP, L2): plafon 48 (tetap L2; + Mournfang 45 = 93 = plafon Bab II, sehingga
 *    grinding di Bab I tidak "menumpuk" ke Bab II)
 *  - Bab II sebelum Veyrath (jalur wajib 98, L3): plafon 93 (+ duo 28 + patroli 18 = maks 139 → Veyrath tetap L3;
 *    di L4 simulasi percobaan pertama Veyrath 95,5%, di atas target R2 75–90%)
 *  - Bab II sesudah Veyrath (jalur wajib 183, L4): plafon 234 (tetap L4) → Chronolith paling tinggi dihadapi di L5 (284),
 *    sama dengan jalur lama semua-opsional (251, L5)
 */
export const WILD_EXP_CEILING = { chapter1: 48, chapter2: 93, chapter2AfterVeyrath: 234 } as const;
export function wildExpCeiling(flags: Readonly<Record<string, boolean>>, chapter: string): number {
  if (chapter === 'I') return WILD_EXP_CEILING.chapter1;
  return flags[C2.veyrath] ? WILD_EXP_CEILING.chapter2AfterVeyrath : WILD_EXP_CEILING.chapter2;
}
export interface WildRewardCtx { exp: number; flags: Readonly<Record<string, boolean>>; chapter: string }
/** Hadiah berulang (tanpa flag ledger). ±35% battle naskah sejenis; tanpa item. EXP dipotong oleh batas tahap (lihat atas). */
export function wildReward(id: WildEncounterId, ctx: WildRewardCtx = { exp: 0, flags: {}, chapter: 'I' }): { id: string; exp: number; gold: number; repeatable: true } {
  const sum = WILD_PARTY[id].reduce((a, m) => ({ exp: a.exp + PER_MONSTER[m].exp, gold: a.gold + PER_MONSTER[m].gold }), { exp: 0, gold: 0 });
  const exp = Math.max(0, Math.min(sum.exp, wildExpCeiling(ctx.flags, ctx.chapter) - ctx.exp));
  return { id: `reward.${id}`, exp, gold: sum.gold, repeatable: true };
}
const MONSTER_NAME: Readonly<Record<WildMonsterId, string>> = { M01: 'Hollowling', M02: 'Briaroot', M03: 'Wisplet', M10: R5C_NAMES.M10, M11: R5C_NAMES.M11, M01E: R5C_NAMES.M01E, M02E: R5C_NAMES.M02E, M03E: R5C_NAMES.M03E };
export const wildLabel = (id: WildEncounterId): string => WILD_PARTY[id].length > 1 ? 'Dua musuh' : MONSTER_NAME[WILD_PARTY[id][0]!];

export const ENCOUNTER = { stepPx: 16, minSteps: 14, maxSteps: 26 } as const;

export interface EncounterZone { id: string; x: number; y: number; w: number; h: number }
export interface Weighted { id: WildEncounterId; w: number }
interface Ctx { flags: Readonly<Record<string, boolean>>; chapter: string; party: readonly string[] }
export interface AreaEncounters { zones: readonly EncounterZone[]; table(ctx: Ctx): readonly Weighted[] | null }

/** Zona per area. Koordinat dunia; dirancang tidak menutup pemicu cerita dan titik spawn. */
export const AREA_ENCOUNTERS: Readonly<Record<string, AreaEncounters>> = {
  forest_1: {
    // jalan hutan sesudah lorong berulang terpecahkan (story.c1_loop) — sisi selatan jalan, menyisakan jalur bersih
    zones: [{ id: 'f1_grass_a', x: 380, y: 530, w: 380, h: 42 }, { id: 'f1_grass_b', x: 900, y: 530, w: 560, h: 42 }],
    table: ({ flags, chapter }) => !flags['battle.first_hollowling'] || !flags['story.c1_loop'] ? null
      : chapter === 'I' ? [{ id: 'wild_m01', w: 100 }]
      : [{ id: 'wild_m01', w: 50 }, { id: 'wild_m02', w: 30 }, { id: 'wild_m01_m02', w: 20 }, { id: 'wild_m01e', w: 6 }, { id: 'wild_m02e', w: 4 }],
  },
  forest_2: {
    // rumput tinggi di jalur penebang (antara pemicu bayangan dan tikungan Torvan); jalur penjaga tua dibiarkan bersih (titik istirahat)
    zones: [{ id: 'f2_trail_grass', x: 336, y: 568, w: 300, h: 64 }],
    table: ({ flags, party }) => !flags['battle.duo_tutorial'] || !party.includes('C03') ? null
      : [{ id: 'wild_m02', w: 30 }, { id: 'wild_m03', w: 25 }, { id: 'wild_m01_m02', w: 20 }, { id: 'wild_m02_m03', w: 15 }, { id: 'wild_m01_m03', w: 10 },
        // R5c (K5): kroco baru + elit (±8%)
        { id: 'wild_m10', w: 12 }, { id: 'wild_m11', w: 12 }, { id: 'wild_m10_m02', w: 8 }, { id: 'wild_m11_m03', w: 6 },
        { id: 'wild_m02e', w: 5 }, { id: 'wild_m03e', w: 5 }, { id: 'wild_m01e', w: 3 }],
  },
  west_road: {
    // rumput tinggi di luar jalan tanah (lihat WEST_ROAD_PATHS di world/westRoad.ts); jalan sendiri aman
    zones: [{ id: 'wr_grass_east', x: 1400, y: 608, w: 260, h: 110 }, { id: 'wr_grass_mid', x: 1080, y: 352, w: 220, h: 76 }, { id: 'wr_grass_south', x: 720, y: 606, w: 280, h: 110 }, { id: 'wr_grass_west', x: 150, y: 570, w: 300, h: 120 }],
    table: ({ chapter }) => chapter === 'I' ? [{ id: 'wild_m01', w: 30 }, { id: 'wild_m03', w: 25 }, { id: 'wild_m01_m03', w: 25 }, { id: 'wild_m02', w: 20 }]
      : chapter === 'II' ? [{ id: 'wild_m01', w: 30 }, { id: 'wild_m03', w: 25 }, { id: 'wild_m01_m03', w: 25 }, { id: 'wild_m02', w: 20 },
        // R5c (K5): kroco baru di Bab II + elit (±8%)
        { id: 'wild_m10', w: 12 }, { id: 'wild_m11', w: 10 }, { id: 'wild_m01e', w: 6 }, { id: 'wild_m03e', w: 5 }]
      : null,
  },
};

export function zoneAt(area: string, x: number, y: number, zones = AREA_ENCOUNTERS[area]?.zones ?? []): EncounterZone | null {
  return zones.find(z => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) ?? null;
}

export function pickWeighted(table: readonly Weighted[], r: number): WildEncounterId {
  const total = table.reduce((n, e) => n + e.w, 0);
  let left = r * total;
  for (const e of table) { if (left < e.w) return e.id; left -= e.w; }
  return table[table.length - 1]!.id;
}

/** Penghitung langkah di zona. `update` mengembalikan true tepat saat ambang tercapai (lalu ambang baru diundi). */
export class EncounterCounter {
  private dist = 0;
  steps = 0;
  threshold: number;
  constructor(private readonly rng: () => number = Math.random) { this.threshold = this.roll(); }
  private roll(): number { return ENCOUNTER.minSteps + Math.floor(this.rng() * (ENCOUNTER.maxSteps - ENCOUNTER.minSteps + 1)); }
  update(movedPx: number, inZone: boolean): boolean {
    if (!inZone || movedPx <= 0) return false;
    this.dist += movedPx;
    while (this.dist >= ENCOUNTER.stepPx) { this.dist -= ENCOUNTER.stepPx; this.steps++; }
    if (this.steps < this.threshold) return false;
    this.steps = 0; this.dist = 0; this.threshold = this.roll();
    return true;
  }
}
