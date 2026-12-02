import { type MoveInfo, type MoveKind, type MoveTarget } from './moves';
import { UNKNOWN_SELF } from '../story/identity';

/* R2b Poin 5: logika murni layar Jurus Baru (tanpa Phaser) — dipakai NewMoveModal.ts dan tes unit. */
export interface PendingMoveEntry {
  charId: string;
  moveId: string;
}

/** Antrean jurus tertunda sesuai urutan party (C01 dulu, lalu partner), lalu id lain yang tersisa. */
export function collectPendingMoves(
  party: readonly string[],
  pending?: Readonly<Record<string, readonly string[]>>,
): PendingMoveEntry[] {
  if (!pending) return [];
  const out: PendingMoveEntry[] = [];
  const seen = new Set<string>();
  for (const charId of [...party, ...Object.keys(pending)]) {
    if (seen.has(charId)) continue;
    seen.add(charId);
    for (const moveId of pending[charId] ?? []) out.push({ charId, moveId });
  }
  return out;
}

/** Deskripsi di PLAYER_MOVES diawali "N MP." — MP sudah tampil terpisah, jadi awalan itu dibuang untuk layar ini. */
export function moveBlurb(info: MoveInfo | undefined): string {
  return (info?.description ?? '').replace(/^\s*\d+\s*MP\.\s*/, '');
}
const KIND_LABEL: Record<MoveKind, string> = { physical: 'Fisik', magic: 'Sihir', support: 'Dukungan' };
/** Label target; 'yaric' tidak pernah menampilkan nama sebelum `identity.name_known`. */
export function targetLabel(target: MoveTarget, known: boolean): string {
  switch (target) {
    case 'enemy': return 'Satu musuh';
    case 'ally': return 'Satu sekutu';
    case 'allies': return 'Semua sekutu';
    case 'self': return 'Diri sendiri';
    case 'yaric': return known ? 'Yaric' : UNKNOWN_SELF;
  }
}
export function moveMeta(info: MoveInfo | undefined, known: boolean): string {
  if (!info) return '';
  return `${KIND_LABEL[info.kind]} · ${targetLabel(info.target, known)}`;
}
