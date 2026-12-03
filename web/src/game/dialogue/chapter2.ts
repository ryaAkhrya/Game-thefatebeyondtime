import source from './chapter2.lines.json';
import type { CharacterId } from '../data/ids';
import type { DialogueLine, DialogueScript, ExpressionId } from './types';
import { revealFor } from './reveals';

/** Working-dialogue entries C2-01..09 (naskah R4 disetujui GD 3 Des 2026); approved R02 remains plot authority. */
export function chapter2Script(id: string, from = 1, to = Infinity): DialogueScript {
  return { id, nodes: source.filter(l => l.scene_id === id && Number(l.line_id.slice(-3)) >= from && Number(l.line_id.slice(-3)) <= to)
    .map(l => ({ type: 'line' as const, id: l.line_id, speaker: l.speaker_id as CharacterId,
      expression: l.emotion_id as ExpressionId, portrait: l.portrait_asset_path, text: l.spoken_text,
      pauseMs: l.pause_ms, kind: 'speech' as const, source: 'DIALOGUE_EVENTS' as const, ...revealFor(l.line_id) })) };
}
export function c2Draft(id: string, text: string, speaker: CharacterId | 'SYSTEM' = 'SYSTEM', expression?: ExpressionId, label?: string): DialogueLine {
  return { type: 'line', id, text, speaker, expression, label, kind: speaker === 'SYSTEM' ? 'system' : 'speech', source: 'DRAFT_IMPL', pauseMs: 350 };
}
const working = (id: string, text: string, label: string): DialogueLine => ({
  ...c2Draft(id, text, 'SYSTEM', undefined, label), kind: 'read', source: 'CHAPTER_II_SCRIPT',
});

/** R4: narasi/pikiran/baris non-kanon dari naskah R4 yang disetujui GD (R4_NASKAH_DRAFT.md). */
export function r4Line(id: string, text: string, speaker: CharacterId | 'SYSTEM' = 'SYSTEM', expression?: ExpressionId,
  extra: Partial<Pick<DialogueLine, 'kind' | 'label' | 'pauseMs' | 'reveals' | 'whisper'>> = {}): DialogueLine {
  return { type: 'line', id, text, speaker, expression, kind: speaker === 'SYSTEM' ? 'system' : 'speech', source: 'R4', pauseMs: 400, ...extra };
}
const think = (id: string, text: string, expression: ExpressionId = 'CONFUSED'): DialogueLine => r4Line(id, text, 'C01', expression, { kind: 'thought' });

export const C2_AZIE = chapter2Script('C2-01');
export const C2_RECORDS: DialogueScript = { id: 'C2-01-RECORDS', nodes: [
  working('C2-01-X001', 'Ketika The Fate bangkit, gerbang masa ditutup.', 'Catatan A'),
  working('C2-01-X002', '...dua jalan yang pernah saling menemukan...', 'Catatan B'),
] };
export const C2_FAREWELL = chapter2Script('C2-02');
/** R4 (G3): salam dan teguran halus di halaman; lalu Zira mengajak masuk (C2-03 L001–L013). */
export const C2_ZIRA = chapter2Script('C2-03', 1, 13);
/** R4 (G3): teh di Rumah Zira (C2-03 L014–L044). Tiga baris naga hanya bila Sayap Senja sudah jinak (lore naga). */
export function c2ZiraTea(dragonTamed: boolean): DialogueScript {
  const a = chapter2Script('C2-03', 14, 26).nodes;
  const b = chapter2Script('C2-03', 27, 44).nodes;
  const dragon: DialogueLine[] = dragonTamed ? [
    r4Line('C2-03-X101', 'Kau lewat Tebing Angin? Ada bau sisik di bajumu. Dulu naga senja sering terlihat di sana sebelum hujan. Sudah lama tidak ada yang melihatnya.', 'C07', 'CAUTIOUS'),
    r4Line('C2-03-X102', 'Aku… ketemu satu. Sayapnya ketusuk pecahan aneh.', 'C01', 'EMBARRASSED'),
    r4Line('C2-03-X103', 'Kalau begitu angin sudah berubah lagi. Baik atau buruk, nanti kita lihat.', 'C07', 'NEUTRAL'),
  ] : [];
  return { id: 'C2-03-TEA', nodes: [
    r4Line('C2-03-X100', 'Rumah Zira hangat dan berbau kayu. Dua cangkir sudah menunggu di dekat tungku.'),
    a[0]!, think('C2-03-X104', 'Dua cangkir. Dia beneran selalu siap tamu.', 'NEUTRAL'), ...a.slice(1), ...dragon, ...b,
  ] };
}
export const C2_SHADOW = chapter2Script('C2-04');
export const C2_STONE: DialogueScript = { id: 'C2-04-STONE', nodes: [
  think('C2-04-X001', 'Lambangnya sama kayak ukiran Zira. Tapi goresannya lebih baru. Ada yang ke sini belum lama.'),
] };
/**
 * R4 (G4/K12): klaim nama Yaric di batu penanda pertama Hutan Lama. Dua baris klaim = baris Game Director (verbatim).
 * Label "Yaric" terbuka di baris kedua (`reveals`), lalu bisikan samar "…Yaric." (teks redup + SFX gaib pelan).
 * Ironi canon tetap: Yaric mengira ia memungut nama, padahal itu memang namanya. Tidak menyebut Yudis/reinkarnasi.
 */
export const C2_NAME_ECHO: DialogueScript = { id: 'C2-04-NAME-ECHO', nodes: [
  r4Line('C2-04-X002', 'Di bawah lumut, ujung jarinya menemukan huruf-huruf yang terpahat dalam.'),
  think('C2-04-X006', 'Ada tulisannya… "Ya… ric."'),
  r4Line('C2-04-X007', 'Yaric..? Nama yang bagus, kuambil saja sebagai identitasku.', 'C01', 'CONFUSED'),
  r4Line('C2-04-X008', 'Mulai sekarang, namaku Yaric, haha.', 'C01', 'HAPPY', { reveals: 'C01' }),
] };
export const C2_NAME_FOUND: DialogueScript = { id: 'C2-04-NAME-FOUND', nodes: [
  r4Line('C2-04-X009', 'Angin berhenti sejenak. Dari arah batu, sesuatu berbisik sangat pelan, hampir seperti suaranya sendiri.'),
  r4Line('C2-04-X003', '…Yaric.', 'SYSTEM', undefined, { label: 'Suara', whisper: true, pauseMs: 700 }),
  think('C2-04-X005', '…Barusan ada yang ngomong? Ah, pasti angin. Pasti.', 'SURPRISED'),
] };
export const C2_TORVAN = chapter2Script('C2-05');
C2_TORVAN.nodes.splice(C2_TORVAN.nodes.findIndex(n => n.id === 'C2-05-L021'), 0, { type: 'choice', id: 'C2-05-CHOICE', speaker: 'C01', options: [
  { id: 'careful', text: 'Ikut, tapi jangan bikin repot.', expression: 'DETERMINED' },
  { id: 'show_path', text: 'Kau tahu jalannya, tunjukkan.', expression: 'CONFUSED' },
] });
export const C2_DUO_INTRO = chapter2Script('C2-06', 1, 3);
export const C2_DUO_OUTRO = chapter2Script('C2-06', 4, 7);
/**
 * R4 (D6): intro Veyrath = baris kanon C2-07 L001–L006 diselingi ucapan zirah (dulu dua skrip terpisah: R2d + kanon).
 * Plakat nama tampil lebih dulu (bossIntro), jadi label "Veyrath" sudah dikenal. Lore berdiri sendiri, tanpa Varlgrim.
 */
const veyrath = (id: string, text: string, pauseMs = 550): DialogueLine => r4Line(id, text, 'SYSTEM', undefined, { label: 'Veyrath', kind: 'speech', pauseMs });
const c207 = (n: number): DialogueLine => chapter2Script('C2-07', n, n).nodes[0] as DialogueLine;
export const C2_VEYRATH_INTRO: DialogueScript = { id: 'C2-07-INTRO', nodes: [
  c207(1), veyrath('C2-07-X001', '…Jalan ini… masih dalam penjagaan.'), c207(2),
  veyrath('C2-07-X002', 'Yang lewat… harus diperiksa. Sampai yang terakhir… selamat.'), c207(3), c207(4),
  veyrath('C2-07-X003', '…Angkat… senjatamu.'), c207(5), c207(6),
] };
/** Sesudah kalah lalu kembali ke penjaga: tanpa sinematik ulang. */
export const C2_VEYRATH_REPEAT: DialogueScript = { id: 'C2-07-REPEAT', nodes: [veyrath('C2-07-X004', '…Pemeriksaan… belum selesai.', 350)] };
/** R4 (D6): penutup — sumpah dilepas ("boleh pulang"), lalu kanon C2-07 L008–L011. */
export const C2_VEYRATH_OUTRO: DialogueScript = { id: 'C2-07-OUTRO', nodes: [
  r4Line('C2-07-X005', 'Zirah itu berlutut. Pedangnya tertancap ke tanah, persis seperti pedang di makam.'),
  veyrath('C2-07-X006', '…Yang terakhir… sudah lewat?'), c207(7), veyrath('C2-07-X007', '…Pulang.', 800),
  r4Line('C2-07-X008', 'Zirah itu runtuh pelan, tinggal logam kosong dan karat.'),
  c207(8), c207(9), c207(10), c207(11),
] };
export const C2_FRAGMENT_A: DialogueScript = { id: 'C2-08-A', nodes: [
  working('C2-08-X001', 'Dua jalan... satu janji... penjaga... memisah...', 'Tulisan yang tersisa'),
  ...chapter2Script('C2-08', 1, 4).nodes,
] };
export const C2_FRAGMENT_B: DialogueScript = { id: 'C2-08-B', nodes: [
  c2Draft('C2-08-X002', 'Di tepi catatan penjaga lama tertulis Varlgrim dan kata segel. Baris ramalan di bawahnya dicoret.'),
  c2Draft('C2-08-X003', 'Sesaat, Yaric melihat tangan Velthia menutup sebuah buku. Gambar itu lenyap sebelum ia dapat mengenali ruangnya.'),
  ...chapter2Script('C2-08', 5, 8).nodes,
] };
/** R4 (G7): laporan kanon (L001–L015), lalu obrolan hal kecil dengan Velthia (L016–L051, canon R02:22). */
export const C2_RETURN: DialogueScript = { id: 'C2-09', nodes: [
  ...chapter2Script('C2-09', 1, 15).nodes,
  r4Line('C2-09-X001', 'Azie pergi membawa catatan. Torvan sudah menghilang ke arah dapur istana sebelum ada yang sempat melarang.'),
  ...chapter2Script('C2-09', 16, 51).nodes,
  r4Line('C2-09-X002', 'Dari arah dapur terdengar suara Torvan menawar roti dengan koki istana. Untuk pertama kalinya hari itu, Velthia tertawa tanpa menutup mulutnya.'),
] };
