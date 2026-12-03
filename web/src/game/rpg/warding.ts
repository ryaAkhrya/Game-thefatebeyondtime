import type { GameStateData } from '../systems/GameState';
import { ITEMS } from './definitions';
import { changeItem } from './inventory';

/**
 * R3 sisa (F4): item penolak encounter (`warding_item`, nama kerja "Dupa Penolak", DRAFT). Desain awal: DECISIONS D07,
 * BATTLE_SYSTEM.md §10 ("repel sementara menonaktifkan normal encounter sampai langkah habis, tidak memengaruhi boss").
 * Sisa langkah disimpan opsional di `world.wardSteps` (schema tetap 2; tanpa field = tidak aktif). Hanya langkah di area yang
 * sedang bisa memunculkan encounter liar yang mengurangi sisa (berjalan di kota tidak membuang dupa).
 */
export const WARD_ITEM = 'warding_item';
export const WARD_STEPS = ITEMS[WARD_ITEM]!.wardSteps!;
export const WARD_MAX = 999;
/** 1 langkah = 16 px gerak, sama dengan penghitung encounter. */
export const WARD_STEP_PX = 16;

export const wardLeft = (data: Pick<GameStateData, 'world'>): number => data.world.wardSteps ?? 0;

export type WardResult = { ok: true; data: GameStateData; message: string } | { ok: false; message: string };
/** Transaksi murni: kurangi 1 dupa, set sisa langkah penuh. Ditolak bila dupa masih aktif atau habis. */
export function useWard(data: GameStateData, id = WARD_ITEM): WardResult {
  const steps = ITEMS[id]?.wardSteps;
  if (!steps) return { ok: false, message: 'Barang ini bukan penolak.' };
  if (wardLeft(data) > 0) return { ok: false, message: 'Asap penolak masih mengepul.' };
  const items = changeItem(data.items, id, -1);
  if (!items) return { ok: false, message: `${ITEMS[id]!.name} sudah habis.` };
  const next = structuredClone(data);
  next.items = items;
  next.world.wardSteps = steps;
  return { ok: true, data: next, message: `${ITEMS[id]!.name} dinyalakan. Monster liar menjauh selama ${steps} langkah.` };
}

/** Penghitung jarak → langkah dupa. `tick` mengembalikan jumlah langkah utuh yang baru terpakai. Murni. */
export class WardTracker {
  private dist = 0;
  tick(movedPx: number): number {
    if (!(movedPx > 0)) return 0;
    this.dist += movedPx;
    const steps = Math.floor(this.dist / WARD_STEP_PX);
    this.dist -= steps * WARD_STEP_PX;
    return steps;
  }
}
