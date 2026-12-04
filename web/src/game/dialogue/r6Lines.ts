import type { CharacterId } from '../data/ids';
import { C4_AVE_DERRRIA, C4_AVE_ROSTER_CLOSE } from './chapter4.aveloria';
import type { DialogueLine, DialogueScript, ExpressionId } from './types';

/**
 * R6 (docs/production/revision01/R6_NASKAH_DRAFT.md, U1–U3 disetujui GD 4 Des 2026). Baris persis dari draf; ID `R6-...`
 * terpisah supaya ID penghubung Bab IV yang sudah ada tidak bergeser.
 */
function line(id: string, speaker: CharacterId | 'SYSTEM', expression: ExpressionId | undefined, text: string): DialogueLine {
  return { type: 'line', id: `R6-${id}`, speaker, expression, text, kind: speaker === 'SYSTEM' ? 'system' : 'speech', source: 'R6', pauseMs: 350 };
}

/** U1: Sayap Senja menjemput di Gerbang Luar (hanya bila naga sudah dijinakkan di Bab II). */
export const R6_RETURN_DRAGON: DialogueScript = { id: 'R6-RETURN-DRAGON', nodes: [
  line('U1-01', 'SYSTEM', undefined, 'Dari balik awan, bayangan bersayap jingga berputar sekali di atas Gerbang Luar, lalu mendarat di batu hitam.'),
  line('U1-02', 'C01', 'SURPRISED', 'Dia nungguin kita dari tadi?'),
  line('U1-03', 'C02', 'NEUTRAL', 'Sepertinya ia juga ingin tahu apakah kotanya masih berdiri.'),
  line('U1-04', 'C01', 'DETERMINED', 'Kalau begitu jangan bikin dia nunggu lagi.'),
] };

/** U2: Derria menyinggung kain pedagang yang diselamatkan (hanya bila event bandit Jalan Barat selesai). */
export const R6_DERRIA_CLOTH = line('U2-01', 'C09', 'AMUSED', 'Kain dari pedagang yang kalian tolong itu? Sekarang jadi selimut buat anak-anak di tenda sana. Jangan bilang aku lembek.');
export const R6_AVE_DERRIA_BANDIT: DialogueScript = { id: 'R6-AVE-DERRIA-BANDIT', nodes: [...C4_AVE_DERRRIA.nodes, R6_DERRIA_CLOTH] };

/** U3: catatan Zira di pojok papan daftar warga (disisipkan sesudah baris pengamatan, sebelum percakapan). */
export const R6_ROSTER_ZIRA = line('U3-01', 'SYSTEM', undefined, 'Di pojok papan, dengan tulisan lain, ada catatan pendek: "Bila perlu tempat bermalam, Liora punya tujuh atap dan teh hangat. — Z."');
const rosterAt = C4_AVE_ROSTER_CLOSE.nodes.findIndex(n => n.type === 'line' && n.id === 'C4-AVE-RO-03') + 1;
export const R6_AVE_ROSTER: DialogueScript = { id: 'R6-AVE-ROSTER', nodes: [...C4_AVE_ROSTER_CLOSE.nodes.slice(0, rosterAt), R6_ROSTER_ZIRA, ...C4_AVE_ROSTER_CLOSE.nodes.slice(rosterAt)] };
