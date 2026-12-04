import type { GameStateData } from '../systems/GameState';
import { trade, type Shop, type ShopResult } from './actions';
import { CITY_FLAG } from '../story/aveloriaFlags';

// R5c (H2/F6): Jaket Pasar sejak Bab I; Rompi Penjaga terbuka sesudah event bandit Jalan Barat (flag r5c.bandit_done). Save lama otomatis mendapat stok awal item baru (stok tersimpan digabung di atas default).
export const DERRRIA_DEFAULT_STOCK: Readonly<Record<string, number>> = { potion: 5, travel_coat: 1, warding_item: 3, market_jacket: 1, warden_vest: 1 };
/** Barang yang belum dijual pada bab tertentu. */
export const DERRRIA_LOCKED: Readonly<Record<string, (d: GameStateData) => boolean>> = { warden_vest: d => !d.flags['r5c.bandit_done'] };
/** ASSUMPTION DRAFT stock/pricing uses existing item prices. No free grant or restock on reload. */
export function derrriaShop(data: GameStateData): Shop {
  // R3 (F4): Dupa Penolak ditambahkan; save lama yang sudah punya stok tersimpan mendapat stok awal dupa sekali (tanpa restock).
  const stock: Record<string, number> = { ...DERRRIA_DEFAULT_STOCK, ...structuredClone(data.world.shops?.derrria ?? {}) };
  for (const [id, locked] of Object.entries(DERRRIA_LOCKED)) if (locked(data)) delete stock[id];
  return { id: 'derrria', name: 'Kios Derria', stock };
}
/** Inventory, gold and stock commit in the same validated snapshot. Preview remains pure. */
export function tradeWithDerrria(data: GameStateData, mode: 'buy' | 'sell', id: string): ShopResult {
  if (data.area !== 'aveloria' || !data.flags[CITY_FLAG.gate]) return { ok: false, message: 'Kios belum dapat dikunjungi.' };
  const result = trade(data, derrriaShop(data), mode, id);
  if (result.ok) result.data.world.shops = { ...result.data.world.shops, derrria: structuredClone(result.shop.stock) };
  return result;
}
