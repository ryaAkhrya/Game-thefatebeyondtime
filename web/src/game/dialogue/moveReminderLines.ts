import type { DialogueLine, DialogueScript } from './types';

/**
 * R2 (P2): NPC Pengingat Jurus. DRAFT_IMPL (naskah final di R4). Bukan anggota cast: tanpa potret, label peran saja.
 * Selaras canon "tubuhnya masih ingat": ia tidak mengajarkan jurus baru, hanya membangunkan yang pernah dipelajari.
 */
const say = (id: string, text: string): DialogueLine =>
  ({ type: 'line', id, speaker: 'SYSTEM', label: MOVE_REMINDER_LABEL, text, kind: 'speech', source: 'DRAFT_IMPL', pauseMs: 300 });

export const MOVE_REMINDER_LABEL = 'Pengingat Jurus';

export const MOVE_REMINDER_GREETING: DialogueScript = { id: 'R2-REMINDER-GREET', nodes: [
  say('R2-REM-01', 'Tubuh itu menyimpan lebih banyak dari yang kau kira. Jurus yang pernah kau lepas… masih tidur di ujung jari.'),
  say('R2-REM-02', 'Mau kubangunkan lagi? Tak usah bayar. Aku cuma suka melihat orang ingat.'),
] };

export const MOVE_REMINDER_NOTHING: DialogueScript = { id: 'R2-REMINDER-NONE', nodes: [
  say('R2-REM-N1', 'Hm. Belum ada yang terlupa. Datanglah lagi kalau tanganmu mulai melepas sesuatu.'),
] };

/** Benteng (Bab IV): ia ikut rombongan kurir sampai gerbang luar. */
export const MOVE_REMINDER_FORTRESS: DialogueScript = { id: 'R2-REMINDER-FORT', nodes: [
  say('R2-REM-F1', 'Jangan kaget. Aku ikut kurir sampai sini. Di tempat seperti ini, orang paling sering melepas jurus yang ternyata masih ia butuhkan.'),
] };
