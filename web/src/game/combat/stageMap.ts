/**
 * R2c (§8.3 R2_BATTLE_DESIGN.md): satu latar battle per area. MURNI (tanpa Phaser) agar pemetaan encounter -> panggung
 * bisa dites unit. Lukisan panggungnya ada di scenes/battleStage.ts.
 */
export type StageId = 'forest_early' | 'forest_edge' | 'forest_old' | 'temple' | 'fortress' | 'fortress_summit';

export const STAGE_LABELS: Readonly<Record<StageId, string>> = {
  forest_early: 'Hutan Awal',
  forest_edge: 'Tepi Hutan',
  forest_old: 'Hutan Lama',
  temple: 'Kuil Jejak',
  fortress: 'Benteng Penjaga',
  fortress_summit: 'Puncak Benteng',
};

/** Encounter (id string) -> panggung. Encounter tak dikenal jatuh ke Hutan Awal. R3: encounter liar mengikuti area tempatnya terjadi. */
export function stageForEncounter(encounter: string, area?: string): StageId {
  if (encounter.startsWith('wild_')) return area === 'forest_2' ? 'forest_old' : area === 'west_road' ? 'forest_edge' : 'forest_early';
  switch (encounter) {
    case 'bandit_ambush': case 'bandit_chief': return 'forest_edge'; // R5c: Jalan Barat
    case 'hollowling': return 'forest_early';
    case 'mournfang': return 'forest_edge';
    case 'duo_tutorial': case 'forest2_patrol': case 'veyrath': return 'forest_old';
    case 'temple_oathguard': case 'temple_mixed': case 'chronolith': return 'temple';
    case 'varlgrim': return 'fortress_summit';
    default: return encounter.startsWith('fortress_') ? 'fortress' : 'forest_early';
  }
}
