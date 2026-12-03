import type { GameStateData } from '../systems/GameState';
import { ITEMS, MAX_GOLD, MAX_ITEMS, type EquipmentSlot } from './definitions';
import { MAX_ACTIVE_MOVES, PLAYER_MOVES } from './moves';
import { effectiveStats } from './progression';
import { useConsumable } from './inventory';
import { memberVitals, setMemberVitals } from './vitals';
import { useWard } from './warding';

export type RpgResult = { ok: true; data: GameStateData; message: string } | { ok: false; message: string };
const fail = (message: string): RpgResult => ({ ok: false, message });
export function useItem(data: GameStateData, id: string, characterId = 'C01'): RpgResult {
  if (!data.party.includes(characterId as GameStateData['party'][number])) return fail('Anggota tidak aktif.');
  if (ITEMS[id]?.wardSteps) return useWard(data, id); // R3 (F4): dupa berlaku untuk seluruh party
  const stats = effectiveStats(data, characterId);
  const vitals = memberVitals(data, characterId);
  const effect = useConsumable(data.items, id, vitals ?? { hp: stats.HP, mp: stats.MP }, stats.HP);
  if (!effect) return fail('Barang tidak dapat dipakai saat ini.');
  const next = structuredClone(data); next.items = effect.items;
  setMemberVitals(next, characterId, effect.vitals);
  return { ok: true, data: next, message: `Pulih ${effect.healed} HP. Potion terpakai 1.` };
}
export function equippedCount(data: GameStateData, id: string): number {
  return Object.values(data.rpg.characters).reduce((n, c) => n + Object.values(c.equipment).filter(item => item === id).length, 0);
}
export function equip(data: GameStateData, slot: EquipmentSlot, id: string | null, characterId = 'C01'): RpgResult {
  const c = data.rpg.characters[characterId];
  if (!c || !['weapon', 'armor'].includes(slot)) return fail('Slot tidak sesuai.');
  if (id !== null) {
    const item = ITEMS[id];
    if (!item || item.kind !== 'equipment' || item.slot !== slot || !item.classes?.includes(c.classId)) return fail('Perlengkapan tidak cocok untuk kelas ini.');
    const reserved = equippedCount(data, id) - (c.equipment[slot] === id ? 1 : 0);
    if ((data.items[id] ?? 0) <= reserved) return fail('Perlengkapan tidak tersedia.');
  }
  const next = structuredClone(data); next.rpg.characters[characterId]!.equipment[slot] = id;
  const stats = effectiveStats(next, characterId);
  const vitals = memberVitals(next, characterId);
  if (vitals) { vitals.hp = Math.min(vitals.hp, stats.HP); vitals.mp = Math.min(vitals.mp, stats.MP); }
  return { ok: true, data: next, message: id ? `${ITEMS[id]!.name} dipasang.` : 'Perlengkapan dilepas. Tampilan tetap.' };
}
/**
 * R2 (K8) layar "Jurus Baru": selesaikan jurus terdepan di antrean `pendingMoves`. `forget` = jurus aktif yang dilupakan
 * (wajib bila slot penuh), atau null untuk menolak jurus baru. Jurus yang dilupakan/ditolak tetap di `knownMoves` (NPC Pengingat Jurus).
 */
export function resolvePendingMove(data: GameStateData, characterId: string, forget: string | null): RpgResult {
  const c = data.rpg.characters[characterId];
  const incoming = c?.pendingMoves[0];
  if (!c || !incoming) return fail('Tidak ada jurus baru.');
  const next = structuredClone(data), n = next.rpg.characters[characterId]!;
  n.pendingMoves.shift();
  if (!n.knownMoves.includes(incoming)) n.knownMoves.push(incoming);
  const name = PLAYER_MOVES[incoming]?.name ?? incoming;
  if (forget === null) {
    if (n.moves.length < MAX_ACTIVE_MOVES) { n.moves.push(incoming); return { ok: true, data: next, message: `${name} dipelajari.` }; }
    return { ok: true, data: next, message: `${name} tidak dipelajari.` };
  }
  const idx = n.moves.indexOf(forget);
  if (idx < 0) return fail('Jurus yang dilupakan tidak aktif.');
  n.moves[idx] = incoming;
  return { ok: true, data: next, message: `${PLAYER_MOVES[forget]?.name ?? forget} dilupakan. ${name} dipelajari.` };
}
/** NPC Pengingat Jurus (P2): ajarkan lagi jurus yang pernah dipelajari tetapi tidak aktif. `forget` wajib bila slot penuh. */
export function relearnMove(data: GameStateData, characterId: string, moveId: string, forget: string | null): RpgResult {
  const c = data.rpg.characters[characterId];
  if (!c || !c.knownMoves.includes(moveId) || c.moves.includes(moveId)) return fail('Jurus tidak bisa diingat.');
  if (forget === null && c.moves.length >= MAX_ACTIVE_MOVES) return fail('Pilih jurus yang dilupakan.');
  if (forget !== null && !c.moves.includes(forget)) return fail('Jurus yang dilupakan tidak aktif.');
  const next = structuredClone(data), n = next.rpg.characters[characterId]!;
  if (forget === null) n.moves.push(moveId); else n.moves[n.moves.indexOf(forget)] = moveId;
  return { ok: true, data: next, message: `${PLAYER_MOVES[moveId]?.name ?? moveId} diingat kembali.` };
}
export interface Shop { id: string; name: string; stock: Record<string, number> }
export type ShopResult = { ok: true; data: GameStateData; shop: Shop; message: string } | { ok: false; message: string };
/** No mutation before all checks succeed: failed buy/sell rolls back by construction. */
export function trade(data: GameStateData, shop: Shop, mode: 'buy' | 'sell', id: string, quantity = 1): ShopResult {
  const item = Object.hasOwn(ITEMS, id) ? ITEMS[id] : undefined, stock = shop.stock[id] ?? 0, owned = data.items[id] ?? 0;
  if (!item || !['buy', 'sell'].includes(mode) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 99 || !Number.isSafeInteger(owned) || owned < 0 || owned > MAX_ITEMS || !Number.isSafeInteger(stock) || stock < 0 || stock > MAX_ITEMS || !Number.isSafeInteger(data.rpg.gold) || data.rpg.gold < 0 || data.rpg.gold > MAX_GOLD) return { ok: false, message: 'Transaksi tidak valid.' };
  const value = (mode === 'buy' ? item.buy : item.sell) * quantity;
  if (mode === 'buy') {
    if (item.buy <= 0 || item.kind === 'key') return { ok: false, message: 'Barang tidak dijual.' };
    if (stock < quantity) return { ok: false, message: 'Stok toko tidak cukup.' };
    if (data.rpg.gold < value) return { ok: false, message: 'Emas tidak cukup.' };
    if (owned + quantity > MAX_ITEMS) return { ok: false, message: 'Tas sudah penuh.' };
  } else {
    if (!item.sellable || item.kind === 'key') return { ok: false, message: 'Barang ini tidak boleh dijual.' };
    if (owned - equippedCount(data, id) < quantity) return { ok: false, message: 'Barang habis atau masih dipakai.' };
    if (data.rpg.gold + value > MAX_GOLD || stock + quantity > MAX_ITEMS) return { ok: false, message: 'Batas penyimpanan tercapai.' };
  }
  const next = structuredClone(data), nextShop = structuredClone(shop), sign = mode === 'buy' ? 1 : -1;
  next.items[id] = owned + sign * quantity; next.rpg.gold -= sign * value; nextShop.stock[id] = stock - sign * quantity;
  return { ok: true, data: next, shop: nextShop, message: `${mode === 'buy' ? 'Membeli' : 'Menjual'} ${quantity} ${item.name}.` };
}
