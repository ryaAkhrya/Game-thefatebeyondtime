import type { DialogueLine, DialogueScript } from './types';

/** R3 (F12) DRAFT_IMPL — baris Yaric saat tanah bergetar sebelum Mournfang muncul. Naskah final di R4. */
export const R3_MOURNFANG_QUAKE: DialogueScript = { id: 'R3-MOURNFANG-QUAKE', nodes: [
  { type: 'line', id: 'R3-MF-01', speaker: 'C01', expression: 'SURPRISED', kind: 'speech', source: 'R4', pauseMs: 300, text: 'Eh— gempa? Tanahnya… kok kayak napas?' },
] };

/**
 * R3e (K11) DRAFT_IMPL — naga Sayap Senja di Tebing Angin (jalur berkenalan, tanpa battle). Kunjungan pertama ke
 * Jalan Barat terjadi SEBELUM nama Yaric terungkap: narasi memakai "kau", label C01 mengikuti aturan "???".
 */
const say = (id: string, speaker: 'C01', expression: DialogueLine['expression'], text: string): DialogueLine =>
  ({ type: 'line', id, speaker, expression, text, kind: 'speech', source: 'DRAFT_IMPL', pauseMs: 300 });
const beast = (id: string, label: string, text: string): DialogueLine =>
  ({ type: 'line', id, speaker: 'SYSTEM', label, text, kind: 'speech', source: 'DRAFT_IMPL', pauseMs: 450 });
const narr = (id: string, text: string): DialogueLine => ({ type: 'line', id, speaker: 'SYSTEM', text, kind: 'system', source: 'DRAFT_IMPL', pauseMs: 400 });

export const DRAGON_NAME = 'Sayap Senja';

export const R3_DRAGON_MEET: DialogueScript = { id: 'R3-DRAGON-MEET', nodes: [
  narr('R3-DR-01', 'Angin berputar. Bayangan besar melintas, lalu sesuatu mendarat di tebing.'),
  beast('R3-DR-02', '???', '…Grrrh…'),
  say('R3-DR-03', 'C01', 'SURPRISED', 'N-naga?! Beneran naga?!'),
  say('R3-DR-04', 'C01', 'CONFUSED', 'Tunggu… sayapnya. Ada yang nyangkut di situ. Pecahan itu bergetar kayak jarum jam yang rusak.'),
  beast('R3-DR-05', '???', '…Hhhrr…'),
  say('R3-DR-06', 'C01', 'DETERMINED', 'Tenang. Aku nggak akan nyakitin kamu. Biar kucabut, ya?'),
] };

export const R3_DRAGON_TAME: DialogueScript = { id: 'R3-DRAGON-TAME', nodes: [
  { ...narr('R3-DR-07', 'Pecahan itu dingin dan berdenyut di tanganmu, seperti jam yang jatuh tapi masih berdetak. Lalu ia retak dan memudar seperti debu cahaya.'), source: 'R4' },
  beast('R3-DR-08', '???', '…Rrr.'),
  say('R3-DR-09', 'C01', 'HAPPY', 'Udah nggak sakit, kan? Warnamu kayak langit sore… Sayap Senja. Boleh kupanggil begitu?'),
  beast('R3-DR-10', DRAGON_NAME, '…Krrrk!'),
  narr('R3-DR-11', 'Sayap Senja menunduk dan menyentuhkan moncongnya ke bahumu. Kalau kau memanggilnya dari tempat terbuka, ia akan datang.'),
] };

export const R3_DRAGON_REST: DialogueScript = { id: 'R3-DRAGON-REST', nodes: [
  beast('R3-DR-12', DRAGON_NAME, '…Zzz.'),
  narr('R3-DR-13', 'Sayap Senja tidur melingkar di tebing. Panggil ia lewat menu Jeda → Terbang.'),
] };

/**
 * R3 sisa (D6, R2_BATTLE_DESIGN §10.1) DRAFT_IMPL — foreshadowing Veyrath di Hutan Lama sebelum boss: makam penjaga dan dua
 * potongan catatan sumpah. Naskah final R4. Sengaja TIDAK menyinggung Varlgrim (lore Veyrath berdiri sendiri).
 */
const torvan = (id: string, text: string): DialogueLine =>
  ({ type: 'line', id, speaker: 'C03', expression: 'NEUTRAL', text, kind: 'speech', source: 'DRAFT_IMPL', pauseMs: 300 });
export const R3_OATH_GRAVE: DialogueScript = { id: 'R3-OATH-GRAVE', nodes: [
  narr('R3-OG-01', 'Gundukan tanah tua di bawah batu penanda yang patah. Sebilah pedang berkarat tertancap di depannya.'),
  narr('R3-OG-02', 'Ukirannya hampir hilang dimakan lumut: "…yang berjaga sampai jalan ini aman."'),
] };
/** Tambahan bila Torvan sudah bergabung: legenda "ksatria yang masih berjaga" (benih baris Torvan di intro Veyrath). */
export const R3_OATH_GRAVE_TORVAN: DialogueScript = { id: 'R3-OATH-GRAVE-T', nodes: [
  torvan('R3-OG-T01', 'Nenek bilang ini makam penjaga hutan. Tapi katanya kuburannya kosong. Penjaganya nggak pernah pulang.'),
  say('R3-OG-T02', 'C01', 'CONFUSED', 'Nggak pernah pulang… tapi masih jaga?'),
  torvan('R3-OG-T03', 'Itu cuma dongeng. …Mungkin.'),
] };
export const R3_OATH_NOTE_1: DialogueScript = { id: 'R3-OATH-NOTE-1', nodes: [
  narr('R3-ON1-01', 'Secarik kulit kayu terselip di celah batang, tulisannya pudar:'),
  narr('R3-ON1-02', '"Aku bersumpah menjaga jalan lama sampai yang terakhir lewat dengan selamat. Jika aku tumbang, biar zirahku yang berjaga."'),
] };
export const R3_OATH_NOTE_2: DialogueScript = { id: 'R3-OATH-NOTE-2', nodes: [
  narr('R3-ON2-01', 'Potongan catatan lain, dipaku di tiang lapuk: "Hari ke-… Tak ada lagi yang lewat. Tapi sumpah tak kenal hari libur. Aku tetap di pos."'),
  narr('R3-ON2-02', 'Di bawahnya ada goresan yang jauh lebih baru, seperti tulisan penebang: "Jangan dekati zirah di ujung jalan."'),
] };

/**
 * R4 (D6): makam sesudah Veyrath kalah — seikat bunga segar muncul (benih Torvan sebagai pencipta dunia; disetujui GD).
 * Sekali saja, bila Torvan di party.
 */
const r4 = (l: DialogueLine): DialogueLine => ({ ...l, source: 'R4' });
export const R4_GRAVE_FLOWERS: DialogueScript = { id: 'R4-GRAVE-FLOWERS', nodes: [
  r4(narr('R4-GF-01', 'Di depan pedang berkarat kini ada seikat bunga liar yang masih segar.')),
  r4(torvan('R4-GF-02', 'Kuburannya masih kosong. Tapi kayaknya sekarang dia udah bisa pulang.')),
  r4(say('R4-GF-03', 'C01', 'CONFUSED', 'Kamu yang naruh bunganya?')),
  r4({ ...torvan('R4-GF-04', 'Bukan. …Tadi belum ada, ya?'), expression: 'MISCHIEVOUS' }),
] };

