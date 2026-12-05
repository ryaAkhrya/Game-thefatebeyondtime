// DIHASILKAN oleh web/scripts/vfx/pixelfx_r11d.mjs — jangan diedit manual.
// R11d: efek battle dari skill pixelfx (MIT), dipanggang ke sprite sheet grid. Status: NEEDS_REVIEW.
export interface PixelFxSheet {
  id: string; key: string; png: string; source: string; fps: number; frames: number;
  frameSize: readonly [number, number]; pivot: readonly [number, number]; loop: boolean; travel: boolean;
}
export const PIXELFX_SHEETS: readonly PixelFxSheet[] = [
  {
    "id": "vel_bolt",
    "key": "pfx_vel_bolt",
    "png": "assets/vfx/pfx/vel_bolt.png",
    "source": "fire/fireball",
    "fps": 30,
    "frames": 36,
    "frameSize": [136, 56],
    "pivot": [112, 28],
    "loop": true,
    "travel": true
  },
  {
    "id": "vel_hit",
    "key": "pfx_vel_hit",
    "png": "assets/vfx/pfx/vel_hit.png",
    "source": "impacts/crit-hit",
    "fps": 30,
    "frames": 28,
    "frameSize": [216, 136],
    "pivot": [84, 106],
    "loop": false,
    "travel": false
  },
  {
    "id": "vel_heal",
    "key": "pfx_vel_heal",
    "png": "assets/vfx/pfx/vel_heal.png",
    "source": "holy/heal-aoe",
    "fps": 15,
    "frames": 45,
    "frameSize": [256, 136],
    "pivot": [128, 104],
    "loop": false,
    "travel": false
  },
  {
    "id": "vel_ward",
    "key": "pfx_vel_ward",
    "png": "assets/vfx/pfx/vel_ward.png",
    "source": "holy/divine-shield",
    "fps": 20,
    "frames": 48,
    "frameSize": [88, 84],
    "pivot": [44, 68],
    "loop": true,
    "travel": false
  },
  {
    "id": "vel_bloom",
    "key": "pfx_vel_bloom",
    "png": "assets/vfx/pfx/vel_bloom.png",
    "source": "nature/healing-bloom",
    "fps": 15,
    "frames": 51,
    "frameSize": [124, 120],
    "pivot": [62, 108],
    "loop": false,
    "travel": false
  },
  {
    "id": "fire_burst",
    "key": "pfx_fire_burst",
    "png": "assets/vfx/pfx/fire_burst.png",
    "source": "impacts/crit-hit",
    "fps": 30,
    "frames": 28,
    "frameSize": [216, 136],
    "pivot": [84, 106],
    "loop": false,
    "travel": false
  },
  {
    "id": "fire_ring",
    "key": "pfx_fire_ring",
    "png": "assets/vfx/pfx/fire_ring.png",
    "source": "fire/fire-ring",
    "fps": 15,
    "frames": 60,
    "frameSize": [224, 128],
    "pivot": [112, 92],
    "loop": false,
    "travel": false
  },
  {
    "id": "axe_hit",
    "key": "pfx_axe_hit",
    "png": "assets/vfx/pfx/axe_hit.png",
    "source": "impacts/crit-hit",
    "fps": 30,
    "frames": 28,
    "frameSize": [216, 136],
    "pivot": [84, 106],
    "loop": false,
    "travel": false
  },
  {
    "id": "blade_spark",
    "key": "pfx_blade_spark",
    "png": "assets/vfx/pfx/blade_spark.png",
    "source": "impacts/hit-spark",
    "fps": 30,
    "frames": 16,
    "frameSize": [136, 80],
    "pivot": [44, 64],
    "loop": false,
    "travel": false
  },
  {
    "id": "axe_cleave",
    "key": "pfx_axe_cleave",
    "png": "assets/vfx/pfx/axe_cleave.png",
    "source": "melee/heavy-cleave",
    "fps": 24,
    "frames": 47,
    "frameSize": [208, 116],
    "pivot": [68, 96],
    "loop": false,
    "travel": false
  },
  {
    "id": "dagger_flurry",
    "key": "pfx_dagger_flurry",
    "png": "assets/vfx/pfx/dagger_flurry.png",
    "source": "melee/dagger-flurry",
    "fps": 30,
    "frames": 30,
    "frameSize": [148, 104],
    "pivot": [36, 86],
    "loop": false,
    "travel": false
  },
  {
    "id": "arrow",
    "key": "pfx_arrow",
    "png": "assets/vfx/pfx/arrow.png",
    "source": "projectiles/arrow",
    "fps": 30,
    "frames": 18,
    "frameSize": [112, 32],
    "pivot": [92, 16],
    "loop": true,
    "travel": true
  },
  {
    "id": "arrow_hit",
    "key": "pfx_arrow_hit",
    "png": "assets/vfx/pfx/arrow_hit.png",
    "source": "impacts/hit-spark",
    "fps": 30,
    "frames": 16,
    "frameSize": [136, 80],
    "pivot": [44, 64],
    "loop": false,
    "travel": false
  }
] as const;
export type PixelFxId = 'vel_bolt' | 'vel_hit' | 'vel_heal' | 'vel_ward' | 'vel_bloom' | 'fire_burst' | 'fire_ring' | 'axe_hit' | 'blade_spark' | 'axe_cleave' | 'dagger_flurry' | 'arrow' | 'arrow_hit';
