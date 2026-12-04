import type { Rect } from './Collision';

/**
 * R3c (F8, K9): interior rumah. MURNI (tanpa Phaser): data ruangan + pintu luar. Ruangan dibuka sebagai overlay
 * (InteriorScene) di atas dunia yang di-pause; keluar = kembali tepat di depan pintu. Save tidak berubah (posisi tetap di luar).
 * K9: Liora semua rumah (4 + 3 perluasan R5d = 7), Aveloria 4 bangunan (2 rumah warga, penginapan, arsip) + istana (ruang audiensi yang sudah ada).
 * Bangunan lain diberi kalimat "Hmm, pemiliknya lagi nggak ada." Semua baris DRAFT_IMPL; naskah final R4.
 */
export const ROOM_W = 416;
export const ROOM_H = 288;
export const ROOM_FLOOR_TOP = 76;
/** Keset pintu keluar (bawah tengah) & titik masuk. */
export const ROOM_EXIT: Rect = { x: 184, y: 270, w: 48, h: 18 };
export const ROOM_SPAWN = { x: 208, y: 252, facing: 'up' } as const;
export const NOBODY_HOME = 'Hmm, pemiliknya lagi nggak ada.';

export type Furniture = { f: string; atlas?: 'town_aveloria' | 'town_liora'; x: number; y: number; solid?: [number, number]; inspect?: string; id?: string };
export type RoomNpc = { id: string; x: number; y: number; coat: number; task: string; label: string; lines: string[] };
export interface InteriorDef {
  id: string;
  name: string;
  area: 'aveloria' | 'liora';
  style: 'wood' | 'stone' | 'plaster';
  /** Pintu di peta luar: kotak interaksi + titik berdiri (menghadap atas). */
  door: { x: number; y: number; face?: 'up' | 'down' };
  furniture: Furniture[];
  npcs: RoomNpc[];
}

const A = 'town_aveloria' as const, L = 'town_liora' as const;
/** Perabot buatan kode (tanpa atlas): kasur & tungku. */
export const PROC = { bed: 'proc_bed', hearth: 'proc_hearth', rug: 'proc_rug' } as const;

const home = (atlas: typeof A | typeof L): Furniture[] => [
  { f: PROC.bed, x: 56, y: 132, solid: [44, 52] },
  { f: PROC.hearth, x: 330, y: 92, solid: [52, 16] },
  { f: atlas === A ? 'ave_desk80' : 'lio_planks', atlas, x: 208, y: 168, solid: [80, 18] },
  { f: atlas === A ? 'ave_chair' : 'lio_chair', atlas, x: 160, y: 174, solid: [20, 10] },
  { f: atlas === A ? 'ave_chair' : 'lio_chair', atlas, x: 256, y: 174, solid: [20, 10] },
  { f: atlas === A ? 'ave_shelf_a' : 'lio_rack_a', atlas, x: 128, y: 92, solid: [54, 14] },
  { f: atlas === A ? 'ave_barrel' : 'lio_barrel_water', atlas, x: 372, y: 230, solid: [22, 12] },
  { f: PROC.rug, x: 208, y: 236 },
];

export const INTERIORS: readonly InteriorDef[] = [
  // ---------------- Aveloria
  { id: 'ave_home1', name: 'Rumah Pembuat Roti', area: 'aveloria', style: 'plaster', door: { x: 248, y: 832 },
    furniture: [...home(A), { f: 'ave_sacks', atlas: A, x: 300, y: 240, solid: [38, 12], inspect: 'Karung tepung, setengah kosong. Debunya menempel di lantai.' }],
    npcs: [{ id: 'baker', x: 290, y: 150, coat: 0x8e7160, task: 'sort', label: 'Pembuat roti', lines: ['Tamu? Duduklah sebentar. Roti pagi tadi sudah habis, tapi aromanya belum.', 'Kalau lewat besok subuh, mampir. Yang pertama keluar dari oven selalu yang paling enak.'] }] },
  { id: 'ave_home2', name: 'Rumah Penenun', area: 'aveloria', style: 'wood', door: { x: 240, y: 960, face: 'down' }, // pintu di sisi utara (selatan rumah = tembok kota)
    furniture: [...home(A), { f: 'ave_crates', atlas: A, x: 92, y: 236, solid: [54, 14], inspect: 'Gulungan benang berwarna kulit kayu dan lumut.' }],
    npcs: [{ id: 'weaver', x: 150, y: 220, coat: 0x6f6a8a, task: 'watch', label: 'Penenun tua', lines: ['Benang ini kuwarnai dengan kulit kayu dari Hutan Lama. Warnanya tidak pernah sama dua kali.', 'Anak muda sekarang buru-buru. Kain yang baik butuh sabar… dan sedikit lupa waktu.'] }] },
  { id: 'ave_inn', name: 'Penginapan Lentera', area: 'aveloria', style: 'wood', door: { x: 1040, y: 944, face: 'down' }, // sisi utara (selatan = tembok kota)
    furniture: [
      { f: 'ave_council_table', atlas: A, x: 208, y: 128, solid: [168, 18] },
      { f: 'ave_bench', atlas: A, x: 120, y: 200, solid: [42, 10] }, { f: 'ave_bench', atlas: A, x: 296, y: 200, solid: [42, 10] },
      { f: 'ave_desk40', atlas: A, x: 120, y: 236, solid: [44, 14] }, { f: 'ave_desk40', atlas: A, x: 296, y: 236, solid: [44, 14] },
      { f: 'ave_barrel', atlas: A, x: 36, y: 96, solid: [22, 12] }, { f: 'ave_barrel', atlas: A, x: 60, y: 96, solid: [22, 12] }, { f: 'ave_barrel', atlas: A, x: 380, y: 96, solid: [22, 12] },
      { f: PROC.hearth, x: 340, y: 92, solid: [52, 16] },
    ],
    npcs: [{ id: 'innkeeper', x: 208, y: 104, coat: 0x7c5a44, task: 'carry', label: 'Pemilik penginapan', lines: ['Kamar penuh pedagang dari Liora. Kalau kau cuma mau duduk, kursi di pojok kosong.', 'Dengar lonceng menara tadi malam? Dua kali. Para pedagang tidak berhenti membicarakannya.'] }] },
  { id: 'ave_archive', name: 'Arsip Kerajaan', area: 'aveloria', style: 'stone', door: { x: 976, y: 792 },
    furniture: [
      { f: 'ave_shelf_a', atlas: A, x: 60, y: 92, solid: [54, 14], inspect: 'Catatan kejadian tiap musim. Sebagian lembar baru ditulis ulang dengan tinta yang lebih segar.' },
      { f: 'ave_shelf_b', atlas: A, x: 120, y: 92, solid: [54, 14] }, { f: 'ave_shelf_a', atlas: A, x: 296, y: 92, solid: [54, 14] },
      { f: 'ave_shelf_b', atlas: A, x: 356, y: 92, solid: [54, 14], inspect: 'Peta lama. Jalan barat ke Liora digambar lebih panjang dari yang kau ingat.' },
      { f: 'ave_desk80', atlas: A, x: 208, y: 170, solid: [80, 18], inspect: 'Meja kerja Azie. Tumpukan laporan disusun sangat rapi — kecuali satu yang dilipat terburu-buru.' },
      { f: 'ave_crates', atlas: A, x: 360, y: 236, solid: [54, 14] },
    ],
    npcs: [] },
  // ---------------- Liora
  { id: 'lio_house_nw', name: 'Rumah Zira', area: 'liora', style: 'wood', door: { x: 232, y: 280 },
    furniture: [...home(L).map(f => f.f === PROC.hearth ? { ...f, inspect: 'Teko di atas tungku masih hangat. Ada dua cangkir di sampingnya, seolah Zira selalu menunggu tamu.' } : f),
      { f: 'lio_woodpile', atlas: L, x: 92, y: 236, solid: [50, 14], inspect: 'Potongan bingkai ukiran yang belum selesai.' }],
    npcs: [] },
  { id: 'lio_house_ne', name: 'Rumah Petani', area: 'liora', style: 'wood', door: { x: 728, y: 280 },
    furniture: [...home(L), { f: 'lio_hay', atlas: L, x: 92, y: 236, solid: [42, 14] }],
    npcs: [{ id: 'farmer', x: 300, y: 216, coat: 0x6b7a4a, task: 'sort', label: 'Petani', lines: ['Panen tahun ini lambat. Kata orang tua, waktu di hutan sedang "tersendat".', 'Kau dari Aveloria? Bilang pada Ratu, jalan barat butuh obor lebih banyak.'] }] },
  { id: 'lio_house_sw', name: 'Rumah Penjaga Desa', area: 'liora', style: 'wood', door: { x: 232, y: 512 },
    furniture: [...home(L), { f: 'lio_rack_a', atlas: L, x: 300, y: 236, solid: [58, 14], inspect: 'Tombak cadangan dan peta jalan setapak ke utara, ditandai batu-batu penanda.' }],
    npcs: [] },
  { id: 'lio_house_se', name: 'Rumah Keluarga Penebang', area: 'liora', style: 'wood', door: { x: 736, y: 512 },
    furniture: [...home(L), { f: 'lio_woodpile', atlas: L, x: 92, y: 236, solid: [50, 14] }],
    npcs: [{ id: 'kid', x: 300, y: 214, coat: 0x9a6a4a, task: 'drying', label: 'Anak penebang', lines: ['Kakak dari Aveloria? Katanya di sana ada lonceng yang bunyinya dua kali!', 'Ayah bilang jangan main ke tebing di jalan barat. Katanya ada yang besar tinggal di sana…'] }] },
  // R5d (F9): rumah baru di perluasan timur (seberang jembatan). Baris DRAFT_IMPL.
  { id: 'lio_house_river', name: 'Rumah Pencari Ikan', area: 'liora', style: 'wood', door: { x: 1592, y: 280 },
    furniture: [...home(L), { f: 'lio_barrel_water', atlas: L, x: 92, y: 236, solid: [22, 12], inspect: 'Tong berisi air sungai. Dua ekor ikan kecil berenang berputar-putar, menunggu jadi makan malam.' }],
    npcs: [{ id: 'fisher', x: 300, y: 214, coat: 0x4f6f78, task: 'watch', label: 'Pencari ikan', lines: ['Sungai ini biasanya tenang. Tapi akhir-akhir ini arusnya kadang berbalik sebentar, lalu normal lagi. Aneh, kan?', 'Kalau mau lihat ikan, berdiri saja di jembatan pagi-pagi. Mereka suka bayangan papannya.'] }] },
  { id: 'lio_house_herder', name: 'Rumah Peternak', area: 'liora', style: 'wood', door: { x: 1680, y: 624 },
    furniture: [...home(L), { f: 'lio_hay', atlas: L, x: 300, y: 236, solid: [42, 14], inspect: 'Jerami kering untuk alas domba. Baunya seperti matahari sore.' }],
    npcs: [{ id: 'herder', x: 150, y: 214, coat: 0x8a7a5a, task: 'watch', label: 'Peternak', lines: ['Domba-dombaku gelisah tiap senja. Mereka menatap ke arah tebing di jalan barat, semuanya bareng.', 'Ayam-ayam itu bebas keliling, jadi hati-hati melangkah. Yang paling gendut namanya Ratu. Jangan bilang siapa-siapa.'] }] },
  { id: 'lio_house_healer', name: 'Rumah Tabib Desa', area: 'liora', style: 'wood', door: { x: 1576, y: 1000 },
    furniture: [...home(L).map(f => f.f === PROC.hearth ? { ...f, inspect: 'Panci kecil berisi rebusan daun. Pahitnya tercium sampai ke pintu.' } : f),
      { f: 'lio_rack_a', atlas: L, x: 300, y: 236, solid: [58, 14], inspect: 'Ikatan daun dan akar yang dijemur terbalik. Tiap ikat diberi tali warna berbeda.' }],
    npcs: [{ id: 'healer', x: 150, y: 214, coat: 0x6a7a6a, task: 'sort', label: 'Tabib desa', lines: ['Luka dari hutan utara sembuhnya lambat, seolah lukanya lupa harus menutup. Bawa ramuan kalau ke sana.', 'Zira? Dia datang tiap bulan untuk minyak kayu. Katanya biar ukirannya tidak retak. Aku curiga itu cuma alasan buat ngobrol.'] }] },
];

export const interiorById = (id: string): InteriorDef | undefined => INTERIORS.find(r => r.id === id);
export const doorInteractableId = (id: string): string => `door_${id}`;
/** Kotak interaksi pintu di peta luar (tepat di bawah dinding depan bangunan). */
export function doorRect(def: InteriorDef): Rect { return def.door.face === 'down' ? { x: def.door.x - 16, y: def.door.y - 14, w: 32, h: 18 } : { x: def.door.x - 16, y: def.door.y - 6, w: 32, h: 18 }; }
/** Titik berdiri pemain di depan pintu (menghadap atas). */
export function doorStand(def: InteriorDef): { x: number; y: number; face: 'up' | 'down' } {
  return def.door.face === 'down' ? { x: def.door.x, y: def.door.y - 18, face: 'down' } : { x: def.door.x, y: def.door.y + 9, face: 'up' };
}

/** Bangunan yang tidak bisa dimasuki (K9). */
/** Saat ini semua bangunan warga di Aveloria & Liora bisa dimasuki; daftar ini untuk bangunan baru (R5) yang belum punya interior. */
export const LOCKED_DOORS: readonly { id: string; area: 'aveloria' | 'liora'; x: number; y: number; text: string }[] = [];

export function roomSolids(def: InteriorDef): Rect[] {
  const out: Rect[] = [];
  for (const f of def.furniture) if (f.solid) out.push({ x: f.x - f.solid[0] / 2, y: f.y - f.solid[1], w: f.solid[0], h: f.solid[1] });
  for (const n of def.npcs) out.push({ x: n.x - 9, y: n.y - 8, w: 18, h: 10 });
  return out;
}
