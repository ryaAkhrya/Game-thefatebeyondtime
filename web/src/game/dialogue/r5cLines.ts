import type { CharacterId } from '../data/ids';
import type { DialogueLine, DialogueScript, ExpressionId } from './types';

/**
 * R5c (F6): event "Gerobak Kain di Jalan Barat" — naskah docs/production/revision01/R5C_DRAFT.md §1 (disetujui GD lewat
 * "lanjut aja", 4 Des 2026; boleh dikoreksi). ID baris = ID naskah. Bab II pulang, Yaric + Torvan.
 */
const line = (id: string, speaker: CharacterId, expression: ExpressionId, text: string): DialogueLine =>
  ({ type: 'line', id, speaker, expression, text, kind: 'speech', source: 'DRAFT_IMPL', pauseMs: 350 });
const npc = (id: string, label: string, text: string): DialogueLine =>
  ({ type: 'line', id, speaker: 'SYSTEM', label, text, kind: 'speech', source: 'DRAFT_IMPL', pauseMs: 330 });
const narr = (id: string, text: string): DialogueLine => ({ type: 'line', id, speaker: 'SYSTEM', text, kind: 'system', source: 'DRAFT_IMPL', pauseMs: 400 });
const Y = (id: string, e: ExpressionId, text: string): DialogueLine => line(id, 'C01', e, text);
const T = (id: string, e: ExpressionId, text: string): DialogueLine => line(id, 'C03', e, text);
const GOLOK = 'Bandit Golok', PISAU = 'Bandit Pisau', BOS = 'Kepala Bandit', DAGANG = 'Pedagang Kain';

export const BANDIT_EVENT = {
  /** Teriakan saat party mendekat (sekali). */
  nearFlag: 'r5c.bandit_near',
  chiefSeen: 'r5c.bandit_chief_intro',
  done: 'r5c.bandit_done',
  derriaSeen: 'r5c.derria_thanks',
  /** Hadiah pedagang (ledger reward, sekali). */
  reward: { id: 'reward.r5c_bandit_merchant', exp: 0, gold: 40, items: { potion: 2, warding_item: 1 } },
} as const;

export const R5C_BANDIT_OPEN: DialogueScript = { id: 'R5C-BANDIT-OPEN', nodes: [
  narr('R5C-B01', 'Gerobak terguling di pinggir jalan. Gulungan kain berwarna tercecer di rumput. Seorang pedagang meringkuk di balik roda.'),
  npc('R5C-B02', GOLOK, 'Wah, wah. Ada yang mau ikut belanja.'),
  npc('R5C-B03', PISAU, 'Diskon besar hari ini. Semuanya gratis… buat kami.'),
  Y('R5C-B04', 'ANGRY', 'Itu bukan diskon. Itu namanya ngerampok.'),
  npc('R5C-B05', GOLOK, 'Pinter. Mau dapat hadiah? Tas kalian. Taruh di tanah.'),
  T('R5C-B06', 'MISCHIEVOUS', 'Tasku isinya batu sama roti setengah. Kamu yakin?'),
  npc('R5C-B07', PISAU, '…Bocah itu ngeledek kita?'),
  T('R5C-B08', 'NEUTRAL', 'Nggak. Aku jujur. Itu beda.'),
  Y('R5C-B09', 'DETERMINED', 'Kami nggak mau ribut. Lepasin bapaknya, terus pergi.'),
  npc('R5C-B10', GOLOK, 'Kalau nggak?'),
  Y('R5C-B11', 'EMBARRASSED', '…Aku belum mikir sampai situ.'),
  T('R5C-B12', 'DETERMINED', 'Kalau nggak, kita ribut. Gampang.'),
] };

export const R5C_BANDIT_CHIEF: DialogueScript = { id: 'R5C-BANDIT-CHIEF', nodes: [
  narr('R5C-B13', 'Bandit Pisau terduduk, memegangi lengannya. Bandit Golok mundur ke arah semak.'),
  npc('R5C-B14', GOLOK, 'Bos! BOS! Ada yang ngelawan!'),
  narr('R5C-B15', 'Semak tersibak. Seorang lelaki tinggi bermantel tambalan melangkah keluar, menyeret golok besar di tanah.'),
  npc('R5C-B16', '???', 'Dua orang dewasa kalah sama… anak kecil dan pemuda kurus.'),
  T('R5C-B17', 'MISCHIEVOUS', 'Aku nggak kecil. Aku hemat tempat.'),
  npc('R5C-B18', BOS, 'Jalan ini punya kami sejak lonceng kota mulai ngawur. Penjaga nggak pernah lewat sini lagi.'),
  Y('R5C-B19', 'CONFUSED', 'Jadi karena nggak ada yang jaga, kalian ambil semua?'),
  npc('R5C-B20', BOS, 'Karena nggak ada yang jaga, harus ada yang ngatur. Kebetulan aku.'),
  Y('R5C-B21', 'ANGRY', '…Itu alasan paling jelek yang pernah kudengar. Dan ingatanku cuma beberapa hari.'),
  npc('R5C-B22', BOS, 'Banyak omong. Ayo.'),
] };

export const R5C_BANDIT_END: DialogueScript = { id: 'R5C-BANDIT-END', nodes: [
  narr('R5C-B23', 'Golok besar itu jatuh berdentang. Para bandit kabur ke arah hutan tanpa menoleh.'),
  npc('R5C-B24', DAGANG, 'Ya ampun… terima kasih, terima kasih. Kukira kain-kain ini bakal jadi alas tidur mereka.'),
  Y('R5C-B25', 'NEUTRAL', 'Bapak nggak apa-apa?'),
  npc('R5C-B26', DAGANG, 'Lututku gemetar, tapi masih utuh. Kain ini pesanan Derria di Aveloria. Dia bakal ngomel kalau telat. Lebih ngomel lagi kalau hilang.'),
  T('R5C-B27', 'CURIOUS', 'Derria ngomelnya lama?'),
  npc('R5C-B28', DAGANG, 'Lama dan pakai hitungan harga. Nih, ambil. Bukan bayaran, cuma terima kasih.'),
] };

export const R5C_BANDIT_END_2: DialogueScript = { id: 'R5C-BANDIT-END-2', nodes: [
  npc('R5C-B29', DAGANG, 'Bilang ke Derria, bahan rompi hijaunya selamat. Dia pasti ngerti.'),
  narr('R5C-B30', 'Pedagang itu menegakkan gerobaknya dan berangkat ke timur, jauh lebih cepat dari seharusnya untuk orang yang lututnya gemetar.'),
] };

export const R5C_DERRIA_THANKS: DialogueScript = { id: 'R5C-DERRIA', nodes: [
  line('R5C-D01', 'C09', 'AMUSED', 'Kainku sampai utuh, dan kurirnya cerita ada dua penolong. Satu pemuda bingung, satu bocah yang bilang tasnya isi batu.'),
  line('R5C-D02', 'C09', 'NEUTRAL', 'Sebagai terima kasih, Rompi Penjaga kujual ke kalian. Harga teman. Teman yang tetap bayar, ya.'),
] };
