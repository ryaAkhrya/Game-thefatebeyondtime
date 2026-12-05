/**
 * Daftar aset lingkungan tambahan (Polish Sprint 2). BootScene memuat semuanya; tiap area menambah baris sendiri di
 * bagian miliknya agar tidak bentrok. Atlas = PNG + JSON berformat Phaser atlas (frames) dengan `pivot` per frame
 * (sama seperti forest1 props). Path relatif terhadap web/public.
 */
import { AVELORIA_C4_ATLASES, AVELORIA_C4_IMAGES } from './aveloriaC4Assets';
import { FORTRESS_ATLASES, FORTRESS_IMAGES } from './fortressAssets';
export interface EnvAtlas { key: string; image: string; json: string }
export interface EnvImage { key: string; url: string }

// ---- Hutan (Hutan 1, tepi hutan, Hutan 2) ----
const FOREST_ATLASES: EnvAtlas[] = [
  { key: 'forest2_props', image: 'assets/environment/forest2/props.png', json: 'assets/environment/forest2/props.json' },
];
const FOREST_IMAGES: EnvImage[] = [
  { key: 'forest_edge_ground', url: 'assets/environment/forest_edge/ground.png' },
  { key: 'forest2_ground', url: 'assets/environment/forest2/ground.png' },
  // R10a: Jalan Barat dipanggang dengan GroundKit + palet Hutan 1 (scripts/gen-west-road-art.mjs)
  { key: 'west_road_ground', url: 'assets/environment/west_road/ground.png' },
];

// ---- Kota (Aveloria, Liora) ----
const TOWN_ATLASES: EnvAtlas[] = [
  { key: 'town_aveloria', image: 'assets/environment/town/aveloria_atlas.png', json: 'assets/environment/town/aveloria_atlas.json' },
  { key: 'town_liora', image: 'assets/environment/town/liora_atlas.png', json: 'assets/environment/town/liora_atlas.json' },
  // Aveloria krisis Chapter III: retakan, batu/air/api membeku, jam, panji, warga evakuasi (scripts/town-art/crisis-*.mjs)
  { key: 'town_crisis', image: 'assets/environment/town/town_crisis_atlas.png', json: 'assets/environment/town/town_crisis_atlas.json' },
  // R5b (B4): warga tak bernama Bab I–II (Aveloria, Liora, interior, Pengingat Jurus) — scripts/town-art/resident-sprites.mjs
  { key: 'town_residents', image: 'assets/environment/town/town_residents_atlas.png', json: 'assets/environment/town/town_residents_atlas.json' },
  // R10b: perabot interior (kasur, tungku + api, karpet, oven, alat tenun, lemari, dll.) — skill pixel-art, scripts/interior-art/r10b/
  { key: 'interior_props', image: 'assets/environment/interior/interior_props.png', json: 'assets/environment/interior/interior_props.json' },
];
const TOWN_IMAGES: EnvImage[] = [
  { key: 'town_aveloria_ground', url: 'assets/environment/town/aveloria_ground.png' },
  { key: 'town_liora_ground', url: 'assets/environment/town/liora_ground.png' },
  // R10b: latar ruangan interior dipanggang per gaya (menggantikan lukisan kanvas runtime)
  { key: 'interior_room_wood', url: 'assets/environment/interior/room_wood.png' },
  { key: 'interior_room_plaster', url: 'assets/environment/interior/room_plaster.png' },
  { key: 'interior_room_stone', url: 'assets/environment/interior/room_stone.png' },
];

// ---- Kuil Jejak (Chapter III) ----
const TEMPLE_ATLASES: EnvAtlas[] = [
  { key: 'temple_props', image: 'assets/environment/temple/props.png', json: 'assets/environment/temple/props.json' },
];
const TEMPLE_IMAGES: EnvImage[] = [
  { key: 'temple_ground', url: 'assets/environment/temple/ground.png' },
];

export const ENV_ATLASES: readonly EnvAtlas[] = [...FOREST_ATLASES, ...TOWN_ATLASES, ...TEMPLE_ATLASES, ...AVELORIA_C4_ATLASES, ...FORTRESS_ATLASES];
export const ENV_IMAGES: readonly EnvImage[] = [...FOREST_IMAGES, ...TOWN_IMAGES, ...TEMPLE_IMAGES, ...AVELORIA_C4_IMAGES, ...FORTRESS_IMAGES];
