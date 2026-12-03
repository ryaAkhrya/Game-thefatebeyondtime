import type { GameStateData } from '../systems/GameState';
import { trade, type Shop, type ShopResult } from './actions';
import { CITY_FLAG } from '../story/aveloriaFlags';

export const DERRRIA_DEFAULT_STOCK: Readonly<Record<string, number>> = { potion: 5, travel_coat: 1, warding_item: 3 };
/** ASSUMPTION DRAFT stock/pricing uses existing item prices. No free grant or restock on reload. */
export function derrriaShop(data: GameStateData): Shop {
  // R3 (F4): Dupa Penolak ditambahkan; save lama yang sudah punya stok tersimpan mendapat stok awal dupa sekali (tanpa restock).
  return { id: 'derrria', name: 'Kios Derrria', stock: { ...DERRRIA_DEFAULT_STOCK, ...structuredClone(data.world.shops?.derrria ?? {}) } };
}
/** Inventory, gold and stock commit in the same validated snapshot. Preview remains pure. */
export function tradeWithDerrria(data: GameStateData, mode: 'buy' | 'sell', id: string): ShopResult {
  if (data.area !== 'aveloria' || !data.flags[CITY_FLAG.gate]) return { ok: false, message: 'Kios belum dapat dikunjungi.' };
  const result = trade(data, derrriaShop(data), mode, id);
  if (result.ok) result.data.world.shops = { ...result.data.world.shops, derrria: structuredClone(result.shop.stock) };
  return result;
}
