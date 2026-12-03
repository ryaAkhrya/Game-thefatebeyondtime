import { UNKNOWN_LABEL, displayNameOf } from '../story/identity';
import { isKnown } from '../story/known';
import { DISPLAY_NAMES, type DialogueLine } from './types';

/**
 * Label pembicara pada kotak dialog. Yaric tanpa nama (???) sampai identitasnya terungkap; monolog batin (thought)
 * pra-pengungkapan tidak memakai label sama sekali. Label eksplisit pada baris (mis. "Catatan A") selalu dihormati.
 *
 * R4 (G5/K13): bila `flags` diberikan, tokoh bernama lain juga tampil "???" sampai dikenal (lihat `story/known.ts`).
 * Baris yang memperkenalkan nama (`reveals`) sudah memakai nama itu.
 */
export function speakerLabel(line: DialogueLine, nameKnown: boolean, flags?: Readonly<Record<string, boolean>>): string {
  if (line.label !== undefined) return line.label;
  const known = nameKnown || line.reveals === 'C01';
  if (line.kind === 'thought' && line.speaker === 'C01' && !known) return '';
  if (flags && line.speaker !== 'C01' && line.speaker !== 'SYSTEM' && line.reveals !== line.speaker && !isKnown(line.speaker, flags)) return UNKNOWN_LABEL;
  return displayNameOf(line.speaker, known, DISPLAY_NAMES);
}
