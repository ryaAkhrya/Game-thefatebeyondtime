import type { CharacterId } from '../data/ids';
import type { DialogueLine, DialogueScript, ExpressionId } from './types';
import { C2_VEYRATH_INTRO, C2_VEYRATH_REPEAT } from './chapter2';

/**
 * R2d (§10 R2_BATTLE_DESIGN.md, disetujui GD 2 Des 2026): intro sinematik Veyrath (D6) dan dialog sebelum Oathguard (D7).
 * R4 (3 Des 2026): intro Veyrath dipindah ke skrip gabungan `C2_VEYRATH_INTRO`; Oathguard memakai label "???" (G5).
 * Veyrath/Oathguard bukan anggota cast (tanpa potret): speaker SYSTEM + label nama, tetapi jenis 'speech' (teks putih).
 */
const line = (id: string, speaker: CharacterId, expression: ExpressionId, text: string, pauseMs = 300): DialogueLine =>
  ({ type: 'line', id, speaker, expression, text, kind: 'speech', source: 'DRAFT_IMPL', pauseMs });
const foe = (id: string, label: string, text: string, pauseMs = 550): DialogueLine =>
  ({ type: 'line', id, speaker: 'SYSTEM', label, text, kind: 'speech', source: 'DRAFT_IMPL', pauseMs });

export const VEYRATH_TITLE = { name: 'Veyrath', subtitle: 'Penjaga yang Tak Pulang' } as const;

/** R4 (D6): intro Veyrath kini satu skrip gabungan (kanon C2-07 + ucapan zirah) di `chapter2.ts`. Alias untuk pemanggil lama. */
export const R2D_VEYRATH_INTRO: DialogueScript = C2_VEYRATH_INTRO;
/** Sesudah kalah lalu kembali ke penjaga: tanpa sinematik ulang. */
export const R2D_VEYRATH_REPEAT: DialogueScript = C2_VEYRATH_REPEAT;

/** R4 (G5): Oathguard tampil "???" sampai Velthia menyebut namanya dari arsip. */
export const R2D_OATHGUARD_INTRO: DialogueScript = { id: 'R2D-OATHGUARD', nodes: [
  foe('R2D-O-01', '???', '…Sumpah… belum… dilepas.'),
  { ...line('R2D-O-02', 'C02', 'NEUTRAL', 'Arsip menyebut mereka Oathguard. Penjaga kuil. Mereka masih memegang sumpahnya, padahal yang memberi sumpah sudah lama tiada.'), source: 'R4' },
  line('R2D-O-03', 'C01', 'CONFUSED', 'Jadi… kita nggak bisa ngobrol baik-baik dulu?'),
  foe('R2D-O-04', 'Oathguard', 'Siapa pun yang melangkah ke jejak ini… diuji.'),
  line('R2D-O-05', 'C01', 'NEUTRAL', '…Oke. Nggak bisa.'),
  line('R2D-O-06', 'C02', 'STERN', 'Jangan ditertawakan. Sumpah seperti itu berat sekali dipikul.'),
] };
