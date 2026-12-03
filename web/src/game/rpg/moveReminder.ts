import type { GameStateData } from '../systems/GameState';
import { MAX_ACTIVE_MOVES, PLAYER_MOVES, isPartyId, type PartyId } from './moves';

/**
 * R2 (P2): NPC Pengingat Jurus. MURNI: daftar jurus yang bisa diingat lagi. Jurus yang dilupakan/ditolak tetap tercatat di
 * `knownMoves`; yang masih menunggu keputusan (`pendingMoves`) tidak ditawarkan di sini (layar Jurus Baru yang mengurusnya).
 * Pengajaran ulang memakai `relearnMove` (rpg/actions.ts). Gratis; tidak ada biaya atau item.
 */
export function relearnableMoves(data: GameStateData, characterId: string): string[] {
  const c = data.rpg?.characters?.[characterId];
  if (!c) return [];
  return c.knownMoves.filter(m => !c.moves.includes(m) && !c.pendingMoves.includes(m) && !!PLAYER_MOVES[m]);
}

export interface ReminderCandidate { id: PartyId; moves: string[]; full: boolean }

/** Anggota party aktif (urutan party) beserta jurus yang bisa diingat. */
export function reminderCandidates(data: GameStateData): ReminderCandidate[] {
  return (data.party ?? []).filter(isPartyId).map(id => ({
    id, moves: relearnableMoves(data, id), full: (data.rpg?.characters?.[id]?.moves.length ?? 0) >= MAX_ACTIVE_MOVES,
  }));
}

export const hasRelearnable = (data: GameStateData): boolean => reminderCandidates(data).some(c => c.moves.length > 0);
