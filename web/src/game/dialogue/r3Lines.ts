import type { DialogueLine, DialogueScript } from './types';

/** R3 (F12) DRAFT_IMPL — baris Yaric saat tanah bergetar sebelum Mournfang muncul. Naskah final di R4. */
export const R3_MOURNFANG_QUAKE: DialogueScript = { id: 'R3-MOURNFANG-QUAKE', nodes: [
  { type: 'line', id: 'R3-MF-01', speaker: 'C01', expression: 'SURPRISED', kind: 'speech', source: 'DRAFT_IMPL', pauseMs: 300, text: 'Eh… gempa? …Tanahnya kenapa?' },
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
  narr('R3-DR-07', 'Pecahan itu retak di tanganmu, lalu memudar seperti debu cahaya.'),
  beast('R3-DR-08', '???', '…Rrr.'),
  say('R3-DR-09', 'C01', 'HAPPY', 'Udah nggak sakit, kan? Warnamu kayak langit sore… Sayap Senja. Boleh kupanggil begitu?'),
  beast('R3-DR-10', DRAGON_NAME, '…Krrrk!'),
  narr('R3-DR-11', 'Sayap Senja menunduk dan menyentuhkan moncongnya ke bahumu. Kalau kau memanggilnya dari tempat terbuka, ia akan datang.'),
] };

export const R3_DRAGON_REST: DialogueScript = { id: 'R3-DRAGON-REST', nodes: [
  beast('R3-DR-12', DRAGON_NAME, '…Zzz.'),
  narr('R3-DR-13', 'Sayap Senja tidur melingkar di tebing. Panggil ia lewat menu Jeda → Terbang.'),
] };
