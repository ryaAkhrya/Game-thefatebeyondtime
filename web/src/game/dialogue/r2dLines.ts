import type { CharacterId } from '../data/ids';
import type { DialogueLine, DialogueScript, ExpressionId } from './types';

/**
 * R2d (§10 R2_BATTLE_DESIGN.md, disetujui GD 2 Des 2026): intro sinematik Veyrath (D6) dan dialog sebelum Oathguard (D7).
 * Semua baris DRAFT_IMPL; naskah final dipoles di R4. Label nama mengikuti aturan lama (sistem "???" baru masuk di R4).
 * Veyrath/Oathguard bukan anggota cast (tanpa potret): speaker SYSTEM + label nama, tetapi jenis 'speech' (teks putih).
 */
const line = (id: string, speaker: CharacterId, expression: ExpressionId, text: string, pauseMs = 300): DialogueLine =>
  ({ type: 'line', id, speaker, expression, text, kind: 'speech', source: 'DRAFT_IMPL', pauseMs });
const foe = (id: string, label: string, text: string, pauseMs = 550): DialogueLine =>
  ({ type: 'line', id, speaker: 'SYSTEM', label, text, kind: 'speech', source: 'DRAFT_IMPL', pauseMs });

export const VEYRATH_TITLE = { name: 'Veyrath', subtitle: 'Penjaga yang Tak Pulang' } as const;

export const R2D_VEYRATH_INTRO: DialogueScript = { id: 'R2D-VEYRATH', nodes: [
  line('R2D-V-01', 'C03', 'SOLEMN', 'Itu… ksatria yang ada di dongeng nenek. Yang katanya masih jaga hutan, padahal perangnya udah lama selesai.'),
  foe('R2D-V-02', VEYRATH_TITLE.name, '…Hutan ini… masih dalam penjagaan.'),
  line('R2D-V-03', 'C01', 'SURPRISED', 'Kami cuma lewat! Serius, cuma lewat. Nggak ngapa-ngapain.'),
  foe('R2D-V-04', VEYRATH_TITLE.name, 'Yang lewat… meninggalkan jejak. Jejak… harus diuji.'),
  line('R2D-V-05', 'C03', 'CURIOUS', 'Dia nggak dengerin, ya?'),
  line('R2D-V-06', 'C01', 'DETERMINED', 'Kayaknya nggak.'),
] };

/** Sesudah kalah lalu kembali ke penjaga: tanpa sinematik ulang. */
export const R2D_VEYRATH_REPEAT: DialogueScript = { id: 'R2D-VEYRATH-REPEAT', nodes: [
  foe('R2D-V-R1', VEYRATH_TITLE.name, '…Jejak… belum selesai diuji.', 350),
] };

export const R2D_OATHGUARD_INTRO: DialogueScript = { id: 'R2D-OATHGUARD', nodes: [
  foe('R2D-O-01', 'Oathguard', '…Sumpah… belum… dilepas.'),
  line('R2D-O-02', 'C02', 'NEUTRAL', 'Penjaga kuil. Dia masih memegang sumpahnya, padahal yang memberinya sumpah sudah lama tiada.'),
  line('R2D-O-03', 'C01', 'CONFUSED', 'Jadi… kita nggak bisa ngobrol baik-baik dulu?'),
  foe('R2D-O-04', 'Oathguard', 'Siapa pun yang melangkah ke jejak ini… diuji.'),
  line('R2D-O-05', 'C01', 'NEUTRAL', '…Oke. Nggak bisa.'),
  line('R2D-O-06', 'C02', 'STERN', 'Jangan ditertawakan. Sumpah seperti itu berat sekali dipikul.'),
] };
