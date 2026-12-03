import type Phaser from 'phaser';
import { C2 } from '../story/chapter2Flags';
import { footBox, type Facing } from './Collision';
import { FollowTrail, facingFrom } from './followTrail';
import { FOLLOW_SPACING } from './PartyFollowers';
import { SPRINT_SPEED } from './movement';
import { playState, registerCharacterAnims, type CharacterAnimMeta } from './CharacterAnims';
import type { LoadedMap } from './forest1';
import type { Interactable } from './Interaction';
import { drawChapter2Ground } from './chapter2Maps';
import { Forest2Barricade, drawForest2 } from './forest2Art';
import { drawResident, VEYRATH_ENCOUNTER } from './residentArt';
import { RESIDENT_ROUTES, RoutineWalker } from './residentRoutine';

const VEYRATH_HOME = { x: 1032, y: 296 } as const;

/** Gumpalan kabut lembut (gradasi radial, dibuat sekali). */
function softFogTexture(scene: Phaser.Scene): string {
  const key = 'r2d-fog-soft';
  if (scene.textures.exists(key)) return key;
  const t = scene.textures.createCanvas(key, 96, 96)!;
  const ctx = t.getContext();
  const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  g.addColorStop(0, 'rgba(206,222,218,0.75)');
  g.addColorStop(0.55, 'rgba(206,222,218,0.30)');
  g.addColorStop(1, 'rgba(206,222,218,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 96, 96);
  t.refresh();
  return key;
}

/** Renderer only. All named sprites are the existing DRAFT atlases, with their original pivots. */
export class Chapter2View {
  private zira?: Phaser.GameObjects.Sprite;
  private torvan?: Phaser.GameObjects.Sprite;
  private veyrath?: Phaser.GameObjects.Sprite;
  private barricade?: { setVisible(value: boolean): unknown };
  private veyrathFog: Phaser.GameObjects.GameObject[] = [];
  private veyrathDormant = false;
  private followX = 684;
  private followY = 496;
  private joined = false;
  /** R3 (B6): jejak langkah (bukan lerp meluncur). */
  private readonly trail = new FollowTrail();
  private trailReady = false;
  private torvanFacing: Facing = 'right';
  /** R3d (F7): warga Liora yang berpatroli. */
  private readonly villagers: { g: Phaser.GameObjects.Graphics; task: string; walker: RoutineWalker }[] = [];
  private clock = 0;
  constructor(scene: Phaser.Scene, private readonly loaded: LoadedMap, private readonly interactables: Interactable[]) {
    const area = loaded.map.id as 'liora' | 'forest_2';
    if (area === 'forest_2') drawForest2(scene); else drawChapter2Ground(scene, area);
    if (area === 'liora') {
      registerCharacterAnims(scene, 'C07_CH2_EXPLORE', 'c07', scene.cache.json.get('C07_CH2_EXPLORE:meta') as CharacterAnimMeta | undefined, 6);
      this.zira = scene.add.sprite(480, 320, 'C07_CH2_EXPLORE', 0).setOrigin(0.5, 47 / 48).setDepth(320);
      playState(this.zira, 'c07', 'idle', 'down', true);
      loaded.collision.setDynamic('zira', footBox(480, 320));
      for (const [x, y, coat, task] of [[428, 584, 0x667057, 'guard'], [348, 464, 0x927859, 'drying']] as const) {
        const g = scene.add.graphics().setPosition(x, y).setDepth(y);
        drawResident(g, coat, task);
        loaded.collision.setDynamic(task, footBox(x, y));
        const route = RESIDENT_ROUTES.liora!.find(r => r.id === task);
        if (route) this.villagers.push({ g, task, walker: new RoutineWalker(route) });
      }
    } else {
      registerCharacterAnims(scene, 'C03_CH2_EXPLORE', 'c03', scene.cache.json.get('C03_CH2_EXPLORE:meta') as CharacterAnimMeta | undefined, 6);
      this.torvan = scene.add.sprite(684, 496, 'C03_CH2_EXPLORE', 0).setOrigin(0.5, 47 / 48).setDepth(496);
      playState(this.torvan, 'c03', 'idle', 'right', true);
      this.veyrath = scene.add.sprite(VEYRATH_HOME.x, VEYRATH_HOME.y, VEYRATH_ENCOUNTER.key).setOrigin(0.5, VEYRATH_ENCOUNTER.pivotY / VEYRATH_ENCOUNTER.size).setDepth(296);
      this.barricade = new Forest2Barricade(scene); // palisade log pile, art in forest2Art.ts
    }
  }
  apply(flags: Record<string, boolean>): void {
    this.joined = !!flags[C2.torvan];
    if (this.loaded.map.id === 'forest_2') {
      this.loaded.collision.setDynamic('torvan', this.joined ? null : footBox(684, 496));
      const pass = this.loaded.map.solidRects.find(s => s.id === 'veyrath_passage')!;
      this.loaded.collision.setDynamic('veyrath_passage', flags[C2.veyrath] ? null : pass);
      this.veyrath!.setVisible(!flags[C2.veyrath]); this.barricade!.setVisible(!flags[C2.veyrath]);
      // R2d: sebelum intro, Veyrath tampak sebagai zirah tua yang tertancap (redup, sedikit merunduk). Sesudahnya berdiri.
      this.veyrathDormant = !flags[C2.veyrath] && !flags[C2.veyrathIntro];
      if (this.veyrathDormant) this.veyrath!.setTint(0x5d6466).setY(VEYRATH_HOME.y + 3);
      else this.veyrath!.clearTint().setY(VEYRATH_HOME.y);
      for (const it of this.interactables) {
        if (it.id === 'torvan') it.enabled = !this.joined;
        if (it.id === 'veyrath') it.enabled = !!flags[C2.tutorial] && !flags[C2.veyrath];
        if (it.id === 'fragment_a') it.enabled = !!flags[C2.veyrath];
        if (it.id === 'fragment_b') it.enabled = !!flags[C2.fragmentA];
        if (it.id === 'forest2_rest') it.enabled = this.joined;
        if (it.id === 'forest2_to_city') it.enabled = false; // R3b (F10): teleport laporan dihapus
      }
    } else {
      for (const it of this.interactables) if (it.id === 'liora_to_forest') it.enabled = !!flags[C2.zira];
    }
  }
  /** R2d: posisi pementasan (tengah zirah) untuk kamera. */
  veyrathFocus(): { x: number; y: number } { return { x: VEYRATH_HOME.x, y: VEYRATH_HOME.y - 24 }; }

  /** R2d: kabut menebal di sekitar penjaga (lapisan dunia, tanpa art baru). */
  fogIn(scene: Phaser.Scene, ms = 900): Promise<void> {
    this.fogOut(scene, 0);
    const { x, y } = VEYRATH_HOME;
    const veil = scene.add.rectangle(x, y - 40, 1400, 900, 0x9fb6b2, 1).setDepth(900).setAlpha(0);
    const tex = softFogTexture(scene);
    const blobs = [-300, -150, 0, 150, 300].map((dx, i) => scene.add.image(x + dx, y + 10 - (i % 2) * 36, tex).setScale(4.2, 0.9).setDepth(901).setAlpha(0));
    this.veyrathFog = [veil, ...blobs];
    return new Promise(resolve => {
      scene.tweens.add({ targets: veil, alpha: 0.22, duration: ms, ease: 'Sine.easeInOut', onComplete: () => resolve() });
      blobs.forEach((b, i) => {
        scene.tweens.add({ targets: b, alpha: 0.5, duration: ms, ease: 'Sine.easeInOut' });
        scene.tweens.add({ targets: b, x: b.x + (i % 2 ? -18 : 18), duration: 3600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      });
    });
  }
  fogOut(scene: Phaser.Scene, ms = 500): void {
    const objs = this.veyrathFog; this.veyrathFog = [];
    if (!objs.length) return;
    if (ms <= 0) { objs.forEach(o => o.destroy()); return; }
    scene.tweens.add({ targets: objs, alpha: 0, duration: ms, onComplete: () => objs.forEach(o => o.destroy()) });
  }

  /** R2d: zirah berderit lalu bangkit perlahan (warna kembali, berdiri tegak). */
  rise(scene: Phaser.Scene, ms = 900): Promise<void> {
    const v = this.veyrath;
    if (!v) return Promise.resolve();
    this.veyrathDormant = false;
    const tint = { t: 0 };
    return new Promise(resolve => {
      scene.tweens.add({ targets: v, x: { from: v.x - 1, to: v.x + 1 }, duration: 70, yoyo: true, repeat: 3, onComplete: () => v.setX(VEYRATH_HOME.x) });
      scene.tweens.add({
        targets: tint, t: 1, duration: ms, delay: 300, ease: 'Sine.easeInOut',
        onUpdate: () => {
          const k = tint.t, c = (a: number, b: number): number => Math.round(a + (b - a) * k);
          v.setTint((c(0x5d, 0xff) << 16) | (c(0x64, 0xff) << 8) | c(0x66, 0xff));
          v.setY(Math.round(VEYRATH_HOME.y + 3 - 3 * k));
        },
        onComplete: () => { v.clearTint().setY(VEYRATH_HOME.y); resolve(); },
      });
    });
  }

  update(player: { x: number; y: number; facing: Facing }, moving: boolean, delta: number, sprinting = false, busy = false): void {
    this.clock += delta;
    for (const v of this.villagers) {
      const w = v.walker;
      w.step(delta, busy || Math.hypot(player.x - w.x, player.y - w.y) < 30);
      const bob = w.moving && Math.floor(this.clock / 170) % 2 === 0 ? -1 : 0;
      v.g.setPosition(Math.round(w.x), Math.round(w.y) + bob).setDepth(Math.round(w.y)).setScale(w.facingLeft ? -1 : 1, 1);
      this.loaded.collision.setDynamic(v.task, footBox(Math.round(w.x), Math.round(w.y)));
      const it = this.interactables.find(i => i.id === (v.task === 'guard' ? 'village_guard' : v.task));
      if (it) { it.x = w.x - 20; it.y = w.y - 16; }
    }
    if (!this.torvan || !this.joined) return;
    // R3 (B6): Torvan melangkah di jejak Yaric (berbelok di tikungan yang sama), bukan meluncur memotong sudut.
    if (!this.trailReady || Math.hypot(player.x - this.followX, player.y - this.followY) > 110) {
      const back = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] }[player.facing];
      this.followX = player.x + back[0]! * FOLLOW_SPACING; this.followY = player.y + back[1]! * FOLLOW_SPACING;
      this.trail.reset(this.followX, this.followY); this.trailReady = true;
    }
    this.trail.push(player.x, player.y);
    const t = this.trail.sample(FOLLOW_SPACING);
    const maxStep = SPRINT_SPEED * 1.15 * (delta / 1000);
    let dx = t.x - this.followX, dy = t.y - this.followY;
    const dist = Math.hypot(dx, dy);
    if (dist > maxStep) { dx *= maxStep / dist; dy *= maxStep / dist; }
    const walking = dist > 0.6;
    if (walking) { this.followX += dx; this.followY += dy; this.torvanFacing = facingFrom(dx, dy, this.torvanFacing); }
    else if (!moving) this.torvanFacing = facingFrom(player.x - this.followX, player.y - this.followY, this.torvanFacing);
    this.torvan.setPosition(Math.round(this.followX), Math.round(this.followY)).setDepth(Math.round(this.followY));
    playState(this.torvan, 'c03', walking ? (sprinting ? 'sprint' : 'walk') : 'idle', this.torvanFacing, true);
  }
  debug(): Record<string, unknown> {
    return { area: this.loaded.map.id, zira: this.zira ? { texture: this.zira.texture.key, x: this.zira.x, y: this.zira.y } : null,
      torvan: this.torvan ? { texture: this.torvan.texture.key, x: Math.round(this.torvan.x), y: Math.round(this.torvan.y), joined: this.joined } : null,
      veyrathVisible: !!this.veyrath?.visible, veyrathDormant: this.veyrathDormant, veyrathFog: this.veyrathFog.length, passageBlocked: this.loaded.collision.hasDynamic('veyrath_passage') };
  }
}
