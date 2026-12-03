import type { GameStateData } from '../systems/GameState';
import { C2 } from '../story/chapter2Flags';
import { AVELORIA_FROM_WEST, LIORA_FROM_WEST } from './westRoad';

/**
 * R3e (K11): fast travel "Terbang" bersama naga jinak Sayap Senja. MURNI (tanpa Phaser).
 * Tidak ada teleport tanpa alasan: Terbang hanya tersedia sesudah naga dijinakkan (flag DRAGON_TAMED), hanya dari area luar,
 * dan cerita menahannya di Bab III (krisis Aveloria) & Bab IV (Benteng) — R3_WORLD_DESIGN.md D9–D10.
 */
export const DRAGON_TAMED = 'r3.dragon_tamed';

type Facing = 'up' | 'down' | 'left' | 'right';
export interface FlyDestination { id: string; label: string; area: 'aveloria' | 'west_road' | 'liora' | 'forest_2'; at: { x: number; y: number; facing: Facing }; requires?: string }

export const FLY_DESTINATIONS: readonly FlyDestination[] = [
  { id: 'aveloria', label: 'Aveloria (gerbang selatan)', area: 'aveloria', at: { ...AVELORIA_FROM_WEST } },
  { id: 'cliff', label: 'Tebing Angin (Jalan Barat)', area: 'west_road', at: { x: 1008, y: 200, facing: 'down' } },
  { id: 'liora', label: 'Desa Liora', area: 'liora', at: { ...LIORA_FROM_WEST }, requires: C2.farewell },
  { id: 'forest_2', label: 'Hutan Lama (pintu masuk)', area: 'forest_2', at: { x: 152, y: 560, facing: 'right' }, requires: C2.zira },
];

const OUTDOOR = new Set(['forest_1', 'forest_edge', 'aveloria', 'liora', 'forest_2', 'west_road']);

/** Apakah Terbang bisa dipakai sekarang; `reason` untuk petunjuk menu bila tidak. */
export function flyAvailability(d: Pick<GameStateData, 'flags' | 'chapter' | 'area'> | null): { ok: boolean; reason?: string } {
  if (!d || !d.flags[DRAGON_TAMED]) return { ok: false, reason: 'Belum ada yang bisa membawamu terbang.' };
  if (d.chapter === 'III') return { ok: false, reason: 'Langit di atas Aveloria sedang retak. Sayap Senja tidak mau terbang.' };
  if (d.chapter !== 'I' && d.chapter !== 'II') return { ok: false, reason: 'Sayap Senja tidak bisa menjangkaumu di sini.' };
  if (!OUTDOOR.has(d.area)) return { ok: false, reason: 'Keluar ke tempat terbuka dulu.' };
  return { ok: true };
}

export function flyDestinations(d: Pick<GameStateData, 'flags' | 'area'>): FlyDestination[] {
  return FLY_DESTINATIONS.filter(f => !f.requires || d.flags[f.requires]);
}
