import type { DialogueLine } from './types';

/**
 * Momen "kok bisa?" C01 pasca-battle saat belajar jurus baru (R2b §4.1). R4 (disetujui GD 3 Des 2026): tiga varian bergilir,
 * bukan satu baris yang diulang. Tidak menyebut nama Yaric (bisa terjadi sebelum nama terungkap).
 */
const v = (n: number, text: string): DialogueLine =>
  ({ type: 'line', id: `r2b_c01_kok_bisa_${n}`, speaker: 'C01', expression: 'CONFUSED', kind: 'speech', text, source: 'R4' });

export const YARIC_NEW_MOVE_LINES: readonly DialogueLine[] = [
  v(1, 'Eh? Tanganku gerak sendiri… Aku nggak pernah belajar ini. Kayaknya.'),
  v(2, 'Tunggu, tunggu. Sejak kapan aku bisa begini?!'),
  v(3, 'Badanku ingat sesuatu yang kepalaku nggak. Curang.'),
];
/** Varian pertama; dipertahankan untuk pemanggil lama. */
export const YARIC_NEW_MOVE_CONFUSED_LINE: DialogueLine = YARIC_NEW_MOVE_LINES[0]!;

let turn = 0;
/** Varian berikutnya (bergilir per sesi). */
export function nextYaricNewMoveLine(): DialogueLine {
  const l = YARIC_NEW_MOVE_LINES[turn % YARIC_NEW_MOVE_LINES.length]!;
  turn++;
  return l;
}
