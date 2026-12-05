import { PIXELFX_SHEETS, type PixelFxId, type PixelFxSheet } from './pixelFxSheets';

/** R11d: helper murni (tanpa Phaser) untuk efek pixelfx — dipakai PixelFx dan tes. */
const BY_ID: ReadonlyMap<string, PixelFxSheet> = new Map(PIXELFX_SHEETS.map(s => [s.id, s]));

export function pixelFxSheet(id: PixelFxId): PixelFxSheet {
  const s = BY_ID.get(id);
  if (!s) throw new Error(`PixelFx sheet tidak dikenal: ${id}`);
  return s;
}

/** Durasi satu putaran efek (ms). */
export function pixelFxDurationMs(id: PixelFxId): number {
  const s = pixelFxSheet(id);
  return Math.round((s.frames / s.fps) * 1000);
}

/** Lama proyektil terbang (ms) untuk jarak tertentu: dipakai BattleScene menyinkronkan dampak dengan kedatangan. */
export function pixelFxTravelMs(distance: number, speed = 520, minMs = 180): number {
  return Math.max(minMs, Math.round((Math.max(0, distance) / speed) * 1000));
}
