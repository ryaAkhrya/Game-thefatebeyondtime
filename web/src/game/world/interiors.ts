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

export type Furniture = { f: string; atlas?: 'town_aveloria' | 'town_liora' | 'interior_props'; x: number; y: number; solid?: [number, number]; inspect?: string; id?: string; under?: boolean };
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

/**
 * R10b: latar ruangan dipanggang (`interior_room_<style>`, scripts/interior-art/r10b/build.py): tutup dinding samping 16 px,
 * dinding depan mulai y 278 dengan celah pintu = ROOM_EXIT. Area pijak mengikuti gambar itu.
 */
export const ROOM_WALK: readonly Rect[] = [
  { x: 18, y: ROOM_FLOOR_TOP, w: ROOM_W - 36, h: 278 - ROOM_FLOOR_TOP },
  { x: ROOM_EXIT.x, y: ROOM_EXIT.y, w: ROOM_EXIT.w, h: ROOM_EXIT.h },
];
/** Jendela di dinding belakang tiap gaya (x tengah) — perabot tinggi diletakkan di antaranya. */
export const ROOM_WINDOWS: Readonly<Record<InteriorDef['style'], readonly number[]>> = { wood: [72, 208, 344], plaster: [72, 208, 344], stone: [208] };

const A = 'town_aveloria' as const, L = 'town_liora' as const, I = 'interior_props' as const;
/** R10b: perabot interior digambar dengan skill pixel-art (atlas `interior_props`). Nama lama PROC dipertahankan sebagai alias. */
export const PROC = { bed: 'int_bed_blue', hearth: 'int_hearth', rug: 'int_rug_red' } as const;
const bed = (q: 'blue' | 'green' | 'red', x: number, y = 140, inspect?: string): Furniture => ({ f: `int_bed_${q}`, atlas: I, x, y, solid: [42, 44], ...(inspect ? { inspect } : {}) });
const hearth = (x: number, inspect?: string): Furniture => ({ f: 'int_hearth', atlas: I, x, y: 96, solid: [52, 16], ...(inspect ? { inspect } : {}) });
const rug = (c: 'red' | 'green' | 'plum', x: number, y: number): Furniture => ({ f: `int_rug_${c}`, atlas: I, x, y, under: true });
const ward = (x: number, liora = true): Furniture => ({ f: liora ? 'int_wardrobe_l' : 'int_wardrobe', atlas: I, x, y: 94, solid: [34, 14] });
const plant = (x: number, y = 96): Furniture => ({ f: 'int_plant', atlas: I, x, y, solid: [14, 8] });
/** Meja bundar Liora + dua bangku kecil. */
const dining = (x: number, y = 182): Furniture[] => [
  { f: 'int_table_round', atlas: I, x, y, solid: [42, 14] },
  { f: 'int_stool', atlas: I, x: x - 34, y: y + 4, solid: [12, 6] }, { f: 'int_stool', atlas: I, x: x + 34, y: y + 4, solid: [12, 6] },
];

export const INTERIORS: readonly InteriorDef[] = [
  // ---------------- Aveloria (plester setengah-kayu; arsip batu)
  { id: 'ave_home1', name: 'Rumah Pembuat Roti', area: 'aveloria', style: 'plaster', door: { x: 248, y: 832 },
    furniture: [
      bed('blue', 48), ward(140, false),
      { f: 'int_oven', atlas: I, x: 276, y: 96, solid: [52, 16], inspect: 'Oven bata masih hangat. Dua roti terakhir ditinggal di pinggirnya, sengaja, untuk siapa saja yang lapar.' },
      { f: 'ave_desk80', atlas: A, x: 208, y: 180, solid: [80, 18] }, { f: 'ave_chair', atlas: A, x: 156, y: 186, solid: [20, 10] },
      rug('red', 208, 236), { f: 'ave_barrel', atlas: A, x: 380, y: 230, solid: [22, 12] }, plant(372),
      { f: 'ave_sacks', atlas: A, x: 300, y: 240, solid: [38, 12], inspect: 'Karung tepung, setengah kosong. Debunya menempel di lantai.' },
    ],
    npcs: [{ id: 'baker', x: 290, y: 150, coat: 0x8e7160, task: 'sort', label: 'Pembuat roti', lines: ['Tamu? Duduklah sebentar. Roti pagi tadi sudah habis, tapi aromanya belum.', 'Kalau lewat besok subuh, mampir. Yang pertama keluar dari oven selalu yang paling enak.'] }] },
  { id: 'ave_home2', name: 'Rumah Penenun', area: 'aveloria', style: 'plaster', door: { x: 240, y: 960, face: 'down' }, // pintu di sisi utara (selatan rumah = tembok kota)
    furniture: [
      bed('red', 48), { f: 'int_loom', atlas: I, x: 140, y: 98, solid: [54, 14], inspect: 'Kain setengah jadi di alat tenun: ungu, kuning kunyit, hijau lumut. Polanya belum selesai bercerita.' },
      hearth(276), { f: 'ave_desk40', atlas: A, x: 300, y: 184, solid: [44, 14] }, { f: 'ave_chair', atlas: A, x: 340, y: 190, solid: [20, 10] },
      rug('plum', 208, 236), plant(372),
      { f: 'ave_crates', atlas: A, x: 92, y: 236, solid: [54, 14], inspect: 'Gulungan benang berwarna kulit kayu dan lumut.' },
    ],
    npcs: [{ id: 'weaver', x: 150, y: 220, coat: 0x6f6a8a, task: 'watch', label: 'Penenun tua', lines: ['Benang ini kuwarnai dengan kulit kayu dari Hutan Lama. Warnanya tidak pernah sama dua kali.', 'Anak muda sekarang buru-buru. Kain yang baik butuh sabar… dan sedikit lupa waktu.'] }] },
  { id: 'ave_inn', name: 'Penginapan Lentera', area: 'aveloria', style: 'wood', door: { x: 1040, y: 944, face: 'down' }, // sisi utara (selatan = tembok kota)
    furniture: [
      { f: 'ave_council_table', atlas: A, x: 208, y: 162, solid: [168, 18] },
      { f: 'ave_bench', atlas: A, x: 120, y: 206, solid: [42, 10] }, { f: 'ave_bench', atlas: A, x: 296, y: 206, solid: [42, 10] },
      { f: 'ave_desk40', atlas: A, x: 110, y: 250, solid: [44, 14] }, { f: 'ave_desk40', atlas: A, x: 306, y: 250, solid: [44, 14] },
      { f: 'ave_barrel', atlas: A, x: 32, y: 96, solid: [22, 12] }, { f: 'ave_barrel', atlas: A, x: 56, y: 96, solid: [22, 12] }, { f: 'ave_barrel', atlas: A, x: 384, y: 96, solid: [22, 12] },
      hearth(276), ward(140, false), plant(32, 250),
    ],
    npcs: [{ id: 'innkeeper', x: 208, y: 118, coat: 0x7c5a44, task: 'carry', label: 'Pemilik penginapan', lines: ['Kamar penuh pedagang dari Liora. Kalau kau cuma mau duduk, kursi di pojok kosong.', 'Dengar lonceng menara tadi malam? Dua kali. Para pedagang tidak berhenti membicarakannya.'] }] },
  { id: 'ave_archive', name: 'Arsip Kerajaan', area: 'aveloria', style: 'stone', door: { x: 976, y: 792 },
    furniture: [
      { f: 'ave_shelf_a', atlas: A, x: 60, y: 92, solid: [54, 14], inspect: 'Catatan kejadian tiap musim. Sebagian lembar baru ditulis ulang dengan tinta yang lebih segar.' },
      { f: 'ave_shelf_b', atlas: A, x: 120, y: 92, solid: [54, 14] }, { f: 'ave_shelf_a', atlas: A, x: 296, y: 92, solid: [54, 14] },
      { f: 'ave_shelf_b', atlas: A, x: 356, y: 92, solid: [54, 14], inspect: 'Peta lama. Jalan barat ke Liora digambar lebih panjang dari yang kau ingat.' },
      { f: 'ave_desk80', atlas: A, x: 208, y: 170, solid: [80, 18], inspect: 'Meja kerja Azie. Tumpukan laporan disusun sangat rapi — kecuali satu yang dilipat terburu-buru.' },
      { f: 'ave_chair', atlas: A, x: 208, y: 150, solid: [20, 10] },
      rug('plum', 208, 232), { f: 'ave_crates', atlas: A, x: 360, y: 236, solid: [54, 14] }, plant(40, 240),
    ],
    npcs: [] },
  // ---------------- Liora (papan kayu). Tiap rumah punya tata letak & perabot khas sendiri.
  { id: 'lio_house_nw', name: 'Rumah Zira', area: 'liora', style: 'wood', door: { x: 232, y: 280 },
    furniture: [
      bed('green', 48), ward(140), hearth(276, 'Teko di atas tungku masih hangat. Ada dua cangkir di sampingnya, seolah Zira selalu menunggu tamu.'),
      // meja teh: kursi kiri/kanan dipakai adegan teh R4 (Zira duduk di kursi kanan)
      { f: 'int_table_round', atlas: I, x: 208, y: 176, solid: [42, 14] },
      { f: 'lio_chair', atlas: L, x: 160, y: 174, solid: [20, 10] }, { f: 'lio_chair', atlas: L, x: 256, y: 174, solid: [20, 10] },
      rug('green', 208, 236), plant(372),
      { f: 'lio_woodpile', atlas: L, x: 92, y: 236, solid: [50, 14], inspect: 'Potongan bingkai ukiran yang belum selesai.' },
    ],
    npcs: [] },
  { id: 'lio_house_ne', name: 'Rumah Petani', area: 'liora', style: 'wood', door: { x: 728, y: 280 },
    furniture: [
      hearth(140), ward(276), bed('red', 368), ...dining(220),
      { f: 'lio_hay', atlas: L, x: 92, y: 236, solid: [42, 14], inspect: 'Benih jagung diikat di jerami, digantung biar tidak dimakan tikus.' },
      { f: 'lio_barrel_water', atlas: L, x: 372, y: 236, solid: [22, 12] },
    ],
    npcs: [{ id: 'farmer', x: 300, y: 216, coat: 0x6b7a4a, task: 'sort', label: 'Petani', lines: ['Panen tahun ini lambat. Kata orang tua, waktu di hutan sedang "tersendat".', 'Kau dari Aveloria? Bilang pada Ratu, jalan barat butuh obor lebih banyak.'] }] },
  { id: 'lio_house_sw', name: 'Rumah Penjaga Desa', area: 'liora', style: 'wood', door: { x: 232, y: 512 },
    furniture: [
      hearth(140), ward(276), bed('blue', 368), ...dining(200),
      { f: 'lio_rack_a', atlas: L, x: 300, y: 250, solid: [58, 14], inspect: 'Tombak cadangan dan peta jalan setapak ke utara, ditandai batu-batu penanda.' },
      { f: 'lio_barrel', atlas: L, x: 40, y: 236, solid: [22, 12] },
    ],
    npcs: [] },
  { id: 'lio_house_se', name: 'Rumah Keluarga Penebang', area: 'liora', style: 'wood', door: { x: 736, y: 512 },
    furniture: [
      bed('red', 48), bed('green', 104), hearth(276), plant(372), ...dining(220, 186),
      { f: 'lio_woodpile', atlas: L, x: 92, y: 240, solid: [50, 14], inspect: 'Kayu bakar disusun rapi. Potongan paling kecil jelas hasil kerja si anak.' },
    ],
    npcs: [{ id: 'kid', x: 316, y: 226, coat: 0x9a6a4a, task: 'drying', label: 'Anak penebang', lines: ['Kakak dari Aveloria? Katanya di sana ada lonceng yang bunyinya dua kali!', 'Ayah bilang jangan main ke tebing di jalan barat. Katanya ada yang besar tinggal di sana…'] }] },
  // R5d (F9): rumah baru di perluasan timur (seberang jembatan). Baris DRAFT_IMPL.
  { id: 'lio_house_river', name: 'Rumah Pencari Ikan', area: 'liora', style: 'wood', door: { x: 1592, y: 280 },
    furniture: [
      { f: 'int_net_rack', atlas: I, x: 140, y: 100, solid: [46, 12], inspect: 'Jaring dijemur di rak. Ada simpul baru di satu sudut — robek kena sesuatu yang lebih besar dari ikan.' },
      hearth(276), bed('blue', 368), ...dining(200, 190), rug('green', 300, 250),
      { f: 'lio_barrel_water', atlas: L, x: 60, y: 236, solid: [22, 12], inspect: 'Tong berisi air sungai. Dua ekor ikan kecil berenang berputar-putar, menunggu jadi makan malam.' },
    ],
    npcs: [{ id: 'fisher', x: 300, y: 214, coat: 0x4f6f78, task: 'watch', label: 'Pencari ikan', lines: ['Sungai ini biasanya tenang. Tapi akhir-akhir ini arusnya kadang berbalik sebentar, lalu normal lagi. Aneh, kan?', 'Kalau mau lihat ikan, berdiri saja di jembatan pagi-pagi. Mereka suka bayangan papannya.'] }] },
  { id: 'lio_house_herder', name: 'Rumah Peternak', area: 'liora', style: 'wood', door: { x: 1680, y: 624 },
    furniture: [
      bed('red', 48), ward(140), hearth(276), rug('green', 220, 236), { f: 'lio_barrel', atlas: L, x: 372, y: 236, solid: [22, 12] },
      { f: 'lio_hay', atlas: L, x: 300, y: 236, solid: [42, 14], inspect: 'Jerami kering untuk alas domba. Baunya seperti matahari sore.' },
    ],
    npcs: [{ id: 'herder', x: 150, y: 214, coat: 0x8a7a5a, task: 'watch', label: 'Peternak', lines: ['Domba-dombaku gelisah tiap senja. Mereka menatap ke arah tebing di jalan barat, semuanya bareng.', 'Ayam-ayam itu bebas keliling, jadi hati-hati melangkah. Yang paling gendut namanya Ratu. Jangan bilang siapa-siapa.'] }] },
  { id: 'lio_house_healer', name: 'Rumah Tabib Desa', area: 'liora', style: 'wood', door: { x: 1576, y: 1000 },
    furniture: [
      { f: 'int_herb_shelf', atlas: I, x: 140, y: 94, solid: [42, 14], inspect: 'Ikatan daun dan akar yang dijemur terbalik. Tiap ikat diberi tali warna berbeda.' },
      hearth(276, 'Panci kecil berisi rebusan daun. Pahitnya tercium sampai ke pintu.'), bed('green', 368), plant(32), ...dining(230, 190),
    ],
    npcs: [{ id: 'healer', x: 130, y: 214, coat: 0x6a7a6a, task: 'sort', label: 'Tabib desa', lines: ['Luka dari hutan utara sembuhnya lambat, seolah lukanya lupa harus menutup. Bawa ramuan kalau ke sana.', 'Zira? Dia datang tiap bulan untuk minyak kayu. Katanya biar ukirannya tidak retak. Aku curiga itu cuma alasan buat ngobrol.'] }] },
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
