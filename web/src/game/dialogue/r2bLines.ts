import type { DialogueLine } from './types';

// DRAFT_IMPL (R2b, §4.1) — naskah sementara momen "kok bisa?" C01 pasca-battle saat belajar jurus baru.
export const YARIC_NEW_MOVE_CONFUSED_LINE: DialogueLine = {
  type: 'line',
  id: 'r2b_c01_kok_bisa',
  speaker: 'C01',
  expression: 'CONFUSED',
  kind: 'speech',
  text: 'Eh? Tanganku… gerak sendiri? Aku nggak pernah belajar ini… kayaknya.',
  source: 'DRAFT_IMPL',
};
