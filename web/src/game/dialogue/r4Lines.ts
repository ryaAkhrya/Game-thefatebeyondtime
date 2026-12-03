import type { CharacterId } from '../data/ids';
import type { DialogueLine, DialogueScript, ExpressionId } from './types';

/**
 * R4 (naskah disetujui Game Director 3 Des 2026, `docs/production/revision01/R4_NASKAH_DRAFT.md`): adegan baru yang tidak
 * punya padanan kanon di DIALOGUE_EVENTS.json — api unggun perjalanan pulang (G7) dan komentar Torvan saat Terbang (lore naga).
 */
const line = (id: string, speaker: CharacterId, expression: ExpressionId, text: string): DialogueLine =>
  ({ type: 'line', id, speaker, expression, text, kind: 'speech', source: 'R4', pauseMs: 350 });
const narr = (id: string, text: string): DialogueLine => ({ type: 'line', id, speaker: 'SYSTEM', text, kind: 'system', source: 'R4', pauseMs: 400 });
const T = (id: string, e: ExpressionId, text: string): DialogueLine => line(id, 'C03', e, text);
const Y = (id: string, e: ExpressionId, text: string): DialogueLine => line(id, 'C01', e, text);

/** Flag: api unggun Torvan–Yaric sudah diputar (pos Jalan Barat, atau gerbang selatan Aveloria bila pemain Terbang). */
export const CAMPFIRE_SEEN = 'r4.c2_campfire';
/** Flag: komentar Torvan saat pertama Terbang bersama. */
export const TORVAN_FLIGHT_SEEN = 'r4.torvan_flight';

/**
 * G7: obrolan perjalanan pulang. `atGate` = versi cadangan di gerbang selatan Aveloria (GD, keputusan §8.2) bila pos
 * istirahat terlewat karena Terbang. `dragonTamed` mengganti satu baris Torvan (menyebut naga).
 */
export function campfireScript(opts: { atGate: boolean; dragonTamed: boolean }): DialogueScript {
  return { id: opts.atGate ? 'R4-CAMPFIRE-GATE' : 'R4-CAMPFIRE', nodes: [
    opts.atGate
      ? narr('R4-CF-00G', 'Sebelum gerbang, Torvan duduk di batu pinggir jalan dan menolak berdiri.')
      : narr('R4-CF-00', 'Bara di pos istirahat masih hangat. Torvan sudah duduk sebelum Yaric sempat bertanya mau berhenti atau tidak.'),
    T('R4-CF-01', 'MISCHIEVOUS', 'Istirahat. Kakiku protes dari tadi.'),
    Y('R4-CF-02', 'CONFUSED', 'Kamu yang jalan paling depan terus.'),
    T('R4-CF-03', 'MISCHIEVOUS', 'Makanya kakiku yang paling capek. Logis.'),
    Y('R4-CF-04', 'NEUTRAL', '…Torvan. Boleh nanya?'),
    T('R4-CF-05', 'CURIOUS', 'Boleh. Belum tentu kujawab.'),
    Y('R4-CF-06', 'NEUTRAL', 'Kamu tinggal di mana? Orang tuamu nggak nyariin?'),
    T('R4-CF-07', 'NEUTRAL', 'Aku tinggal di banyak tempat. Mereka nggak nyariin. Mereka tahu aku pasti pulang.'),
    Y('R4-CF-08', 'CONFUSED', 'Itu bukan jawaban.'),
    T('R4-CF-09', 'MISCHIEVOUS', 'Itu jawaban. Cuma bukan yang kamu mau.'),
    Y('R4-CF-10', 'EMBARRASSED', '…Oke. Kamu menang.'),
    T('R4-CF-11', 'CURIOUS', 'Sekarang giliranku. Nama "Yaric" itu. Kamu dapat dari mana?'),
    Y('R4-CF-12', 'EMBARRASSED', 'Dari… batu.'),
    T('R4-CF-13', 'SURPRISED', 'Batu.'),
    Y('R4-CF-14', 'EMBARRASSED', 'Ada tulisannya di batu penanda. Aku baca, terus… ya, kuambil. Habis aku nggak punya yang lain.'),
    T('R4-CF-15', 'NEUTRAL', 'Kebanyakan orang dapat nama dari orang tuanya. Kamu nemu sendiri, terus milih sendiri.'),
    T('R4-CF-16', 'MISCHIEVOUS', 'Menurutku itu lebih susah. Dan sedikit lebih keren.'),
    Y('R4-CF-17', 'SURPRISED', 'Kamu nggak ketawa?'),
    T('R4-CF-18', 'MISCHIEVOUS', 'Aku ketawa dalam hati. Sopan.'),
    Y('R4-CF-19', 'SAD', '…Kadang aku takut. Kalau ingatanku balik, terus ternyata aku orang yang nyebelin. Atau jahat.'),
    T('R4-CF-20', 'CURIOUS', 'Terus kamu mau apa?'),
    Y('R4-CF-21', 'SAD', 'Nggak tahu. Kabur, mungkin.'),
    opts.dragonTamed
      ? T('R4-CF-22D', 'SOLEMN', 'Yang nyabut duri dari sayap naga, yang ngajak ngobrol zirah sebelum berantem, yang bagi rotinya dua pertiga buat aku, itu juga kamu, lho. Bukan cuma yang dulu.')
      : T('R4-CF-22', 'SOLEMN', 'Yang ngajak ngobrol zirah sebelum berantem, yang bagi rotinya dua pertiga buat aku, itu juga kamu, lho. Bukan cuma yang dulu.'),
    Y('R4-CF-23', 'SURPRISED', 'Aku bagi dua pertiga?'),
    T('R4-CF-24', 'MISCHIEVOUS', 'Aku yang motong. Tapi kamu nggak protes. Itu dihitung.'),
    Y('R4-CF-25', 'HAPPY', 'Kamu tuh, ya.'),
    narr('R4-CF-26', opts.atGate ? 'Torvan menatap gerbang kota.' : 'Torvan menatap bara.'),
    opts.atGate
      ? T('R4-CF-27G', 'SOLEMN', 'Gerbang ini dari dulu berdiri di tempat yang sama. Orang datang, pergi, ganti-ganti. Gerbangnya tetap.')
      : T('R4-CF-27', 'SOLEMN', 'Api di pos ini dari dulu nyala di tempat yang sama. Orang datang, pergi, ganti-ganti. Apinya tetap.'),
    Y('R4-CF-28', 'CONFUSED', '"Dari dulu"? Kamu ngomong kayak kakek-kakek.'),
    T('R4-CF-29', 'MISCHIEVOUS', 'Nenekku yang bilang. …Ayo jalan. Ratu nggak suka nunggu, kan?'),
    Y('R4-CF-30', 'SURPRISED', 'Kok kamu tahu?'),
    T('R4-CF-31', 'MISCHIEVOUS', 'Kelihatan dari surat yang kamu pegangin terus dari tadi.'),
  ] };
}

/** Lore naga: sekali, saat pertama Terbang dengan Torvan di party. */
export const R4_TORVAN_FLIGHT: DialogueScript = { id: 'R4-TORVAN-FLIGHT', nodes: [
  T('R4-TF-01', 'CURIOUS', 'Naga senja dulu banyak di tebing itu. Mereka suka angin sore. …Kata buku.'),
  Y('R4-TF-02', 'SURPRISED', 'Kamu bisa baca?'),
  T('R4-TF-03', 'UPSET', 'Tersinggung.'),
] };
