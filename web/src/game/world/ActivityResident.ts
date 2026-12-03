import type Phaser from 'phaser';
import type { CollisionMap } from './Collision';
import { footBox } from './Collision';
import type { Interactable } from './Interaction';
import { ResidentSprite, residentVariant } from './residentSprites';
import { RoutineWalker } from './residentRoutine';
import { activityPose, type ActivityDef, type ActivityPose } from './residentActivities';

/**
 * R3 sisa (F7): satu warga beraktivitas (nyangkul, menimba, mengobrol, anak berlari). R5b: sprite atlas `town_residents`
 * (frame aktivitas tampak samping, anak berjalan dengan animasi jalan 4 frame; anak digambar asli, tanpa skala pecahan). Diam (pose istirahat) saat adegan, malam lonceng, atau pemain berdiri di dekatnya (diajak bicara).
 * Collision dinamis + kotak bicara ikut posisi (anak berlari). Warga pengobrol menampilkan gelembung "…" saat gilirannya.
 */
export class ActivityResident {
  readonly graphic: Phaser.GameObjects.Sprite;
  private readonly actor: ResidentSprite;
  private readonly bubble?: Phaser.GameObjects.Graphics;
  private readonly walker?: RoutineWalker;
  private pose: ActivityPose | null = null;
  private clock = 0;
  x: number; y: number;

  constructor(scene: Phaser.Scene, readonly def: ActivityDef, private readonly collision: CollisionMap, private readonly interactables: Interactable[]) {
    this.x = def.x; this.y = def.y;
    this.actor = new ResidentSprite(scene, def.x, def.y, residentVariant(def.id));
    this.graphic = this.actor.sprite;
    if (def.route) this.walker = new RoutineWalker(def.route);
    if (def.kind === 'chat') {
      const b = scene.add.graphics().setDepth(def.y + 400).setVisible(false);
      b.fillStyle(0x2b2620, 0.9); b.fillRoundedRect(-9, -7, 18, 10, 3); b.fillTriangle(-2, 3, 3, 3, -1, 6);
      b.fillStyle(0xf1e6cf, 1); b.fillRoundedRect(-8, -6, 16, 8, 3); b.fillTriangle(-1, 2, 2, 2, -1, 4);
      b.fillStyle(0x4a4238, 1); for (const dx of [-4, 0, 4]) b.fillRect(dx - 1, -3, 2, 2);
      this.bubble = b;
    }
    this.apply(activityPose(def, 0, true).pose, 0);
    this.collision.setDynamic(`resident:${def.id}`, footBox(def.x, def.y));
  }

  private apply(pose: ActivityPose, bob: number): void {
    this.pose = pose;
    const left = this.walker ? this.walker.facingLeft : !!this.def.flip;
    if (pose === 'child') this.actor.move(this.walker?.moving ? this.walker.heading : 'down', !!this.walker?.moving);
    else this.actor.pose(pose, left);
    // anak berlari: gerak kaki dari animasi jalan, bukan lompatan 1 px
    const dy = pose === 'child' ? 0 : bob;
    this.graphic.setPosition(Math.round(this.x), Math.round(this.y) + dy).setDepth(Math.round(this.y));
  }

  /** `blocked` = adegan/malam; pemain dekat juga menghentikan aktivitas. */
  update(deltaMs: number, blocked: boolean, player?: { x: number; y: number }): void {
    this.clock += deltaMs;
    const near = !!player && Math.hypot(player.x - this.x, player.y - this.y) < 30;
    const paused = blocked || near;
    if (this.walker) {
      this.walker.step(deltaMs, paused);
      this.x = this.walker.x; this.y = this.walker.y;
      if (this.graphic.visible) this.collision.setDynamic(`resident:${this.def.id}`, footBox(Math.round(this.x), Math.round(this.y)));
      const it = this.interactables.find(i => i.id === this.def.id);
      if (it) { it.x = this.x - 12; it.y = this.y - 14; }
    }
    const st = activityPose(this.def, this.clock, paused || (!!this.walker && !this.walker.moving));
    this.apply(st.pose, this.walker && !this.walker.moving ? 0 : st.bob);
    if (this.bubble) this.bubble.setVisible(this.graphic.visible && st.talking).setPosition(Math.round(this.x) + (this.def.flip ? -6 : 6), Math.round(this.y) - 50);
  }

  setVisible(v: boolean): void {
    this.graphic.setVisible(v);
    this.bubble?.setVisible(false);
    this.collision.setDynamic(`resident:${this.def.id}`, v ? footBox(Math.round(this.x), Math.round(this.y)) : null);
  }

  debug(): { id: string; kind: string; x: number; y: number; pose: string | null; moving: boolean } {
    return { id: this.def.id, kind: this.def.kind, x: Math.round(this.x), y: Math.round(this.y), pose: this.pose, moving: !!this.walker?.moving };
  }
}
