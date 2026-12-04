import type Phaser from 'phaser';
import type { ForestMap } from '../data/maps/forest1.map.mjs';
import { CollisionMap } from './Collision';
import { footRectOf, type LoadedMap } from './forest1';

/**
 * R3b (F3): peta baru **Jalan Barat** (60×30 tile) antara Aveloria (timur) dan Liora (barat). Padang terbuka dengan jalan
 * tanah berkelok, rumput tinggi (zona encounter, lihat wildEncounters.ts), cabang selatan buntu berisi peti, dan cabang
 * utara ke **Tebing Angin** (lokasi naga, R3e). Tanah dilukis prosedural (palet + dither seperti panggung battle R2c),
 * prop memakai atlas hutan yang sudah ada. Geometri terpisah dari art (seperti peta lain).
 */
export { WEST_W, WEST_H, WEST_FROM_AVELORIA, WEST_FROM_LIORA, AVELORIA_FROM_WEST, LIORA_FROM_WEST, WEST_CHEST, CLIFF_SPOT, WEST_REST, WEST_REST_PACK, DRAGON_REST, WEST_ROAD_PATHS } from '../data/maps/westRoad.map.mjs';
import { WEST_W, WEST_H, WEST_FROM_AVELORIA, WEST_CHEST, CLIFF_SPOT, WEST_REST, WEST_REST_PACK, WEST_WALKABLE, westRoadProps } from '../data/maps/westRoad.map.mjs';
const props = westRoadProps;

export function buildWestRoad(): ForestMap {
  return {
    id: 'west_road', width: WEST_W, height: WEST_H, tile: 32, spawn: { ...WEST_FROM_AVELORIA },
    clearing: { cx: 0, cy: 0, rx: 0, ry: 0 }, road: { y0: 0, y1: 0, startX: 0 },
    zone: { start: 0, period: 0, copies: 0, wrapX: Infinity },
    trail: { localX: 0, gladeCY: 0, gladeRX: 0, gladeRY: 0, topY: 0, mouthY: 0 },
    props: props(), npcs: [],
    walkable: WEST_WALKABLE.map(s => ({ ...s })),
    solidRects: [],
    interactables: [
      { id: 'west_sign', kind: 'sign', verb: 'Baca', x: 1736, y: 520, w: 48, h: 28 },
      { id: 'west_chest', kind: 'chest', verb: 'Buka peti', x: WEST_CHEST.x - 22, y: WEST_CHEST.y - 30, w: 44, h: 40 },
      { id: 'cliff_view', kind: 'object', verb: 'Periksa', x: CLIFF_SPOT.x - 40, y: CLIFF_SPOT.y - 40, w: 80, h: 50 },
      { id: 'west_rest', kind: 'object', verb: 'Beristirahat', x: WEST_REST.x - 22, y: WEST_REST.y - 26, w: 44, h: 40 },
      { id: 'west_rest_pack', kind: 'object', verb: 'Periksa bungkusan', x: WEST_REST_PACK.x - 14, y: WEST_REST_PACK.y - 18, w: 28, h: 26 },
      // R5c (F6): gerobak kain dicegat bandit (aktif hanya selama event; diatur WorldScene)
      { id: 'bandit_cart', kind: 'npc', verb: 'Bicara', x: 1376, y: 420, w: 140, h: 60 },
    ],
    triggers: [
      { id: 'west_to_aveloria', x: WEST_W - 22, y: 340, w: 22, h: 420 },
      { id: 'west_to_liora', x: 0, y: 340, w: 22, h: 420 },
      { id: 'cliff_enter', x: 966, y: 236, w: 90, h: 10 }, // R3e: naik ke Tebing Angin
      { id: 'west_campfire', x: WEST_REST.x + 40, y: 340, w: 12, h: 420 }, // R4 (G7): pita melintang jalan di pos istirahat
      { id: 'bandit_near', x: 1300, y: 380, w: 320, h: 150 }, // R5c (F6): teriakan minta tolong saat mendekat (sekali); di luar zona rumput
    ],
  } as ForestMap;
}

export function loadWestRoad(): LoadedMap {
  const map = buildWestRoad();
  const footRects = map.props.flatMap(p => { const r = footRectOf(p.type, p.x, p.y); return r ? [r] : []; });
  footRects.push({ x: WEST_CHEST.x - 18, y: WEST_CHEST.y - 12, w: 36, h: 14 });
  footRects.push({ x: WEST_REST.x - 12, y: WEST_REST.y - 8, w: 24, h: 10 }); // lingkar batu api unggun
  return { map, footRects, interactables: map.interactables.map(i => ({ ...i })), collision: new CollisionMap(map.width, map.height, map.walkable, footRects) };
}

// ------------------------------------------------------------------ art tanah
// R10a: dipanggang offline (scripts/gen-west-road-art.mjs, GroundKit + palet Hutan 1) menggantikan pelukis noise+dither runtime.
export const WEST_GROUND_KEY = 'west_road_ground';
export function drawWestRoadGround(scene: Phaser.Scene, _loaded: LoadedMap): void {
  scene.add.image(0, 0, WEST_GROUND_KEY).setOrigin(0, 0).setDepth(-1000);
}
