import type Phaser from 'phaser';
import { playState, registerCharacterAnims, registerSitAnim, type CharacterAnimMeta } from './CharacterAnims';
import { FollowTrail, facingFrom, type Facing4, keepGap } from './followTrail';
import { SPRINT_SPEED } from './movement';
import { RunDust } from './runDust';

/** Atlas eksplorasi anggota party yang dipakai follower (atlas DRAFT yang sudah ada; tidak ada art baru). */
export const FOLLOWER_ATLAS: Readonly<Record<string, { key: string; tag: string }>> = {
  C02: { key: 'C02_CITY_EXPLORE', tag: 'c02follow' },
  C03: { key: 'C03_CH2_EXPLORE', tag: 'c03follow' },
};
export const FOLLOW_SPACING = 22;
const SNAP_DIST = 110;

interface Follower { id: string; sprite: Phaser.GameObjects.Sprite; shadow: Phaser.GameObjects.Ellipse; tag: string; facing: Facing4; dust: RunDust; sit: string | null }

/**
 * R3 (B6): follower global. Semua anggota party aktif selain Yaric mengikuti jejak langkah pemain di area yang tidak
 * mengatur follower sendiri (lihat WorldScene). Tanpa collision (seperti follower lama), kecepatan dibatasi agar
 * melangkah, dan langsung "snap" ke sisi pemain bila tertinggal jauh (teleport cerita, muat save).
 */
export class PartyFollowers {
  private readonly trail = new FollowTrail();
  private readonly list: Follower[] = [];
  private hidden = false;

  constructor(scene: Phaser.Scene, members: readonly string[], player: { x: number; y: number; facing: Facing4 }, area = '') {
    this.trail.reset(player.x, player.y);
    const back = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] }[player.facing];
    members.forEach((id, k) => {
      const a = FOLLOWER_ATLAS[id];
      if (!a || !scene.textures.exists(a.key)) return;
      const meta = scene.cache.json.get(`${a.key}:meta`) as CharacterAnimMeta | undefined;
      registerCharacterAnims(scene, a.key, a.tag, meta, 6);
      const sit = registerSitAnim(scene, a.key, a.tag, meta);
      const d = FOLLOW_SPACING * (k + 1);
      const x = player.x + back[0]! * d, y = player.y + back[1]! * d;
      const shadow = scene.add.ellipse(x, y - 1, 18, 6, 0x20272a, 0.35).setDepth(y - 1);
      const sprite = scene.add.sprite(x, y, a.key, 0).setOrigin(0.5, 47 / 48).setDepth(y);
      playState(sprite, a.tag, 'idle', player.facing, true);
      this.list.push({ id, sprite, shadow, tag: a.tag, facing: player.facing, dust: new RunDust(scene, area), sit });
      this.trail.push(x, y);
    });
    // jejak awal: dari follower terjauh ke pemain agar sampel pertama tepat di belakang
    this.trail.reset(this.list.at(-1)?.sprite.x ?? player.x, this.list.at(-1)?.sprite.y ?? player.y);
    for (let i = this.list.length - 2; i >= 0; i--) this.trail.push(this.list[i]!.sprite.x, this.list[i]!.sprite.y);
    this.trail.push(player.x, player.y);
  }

  get ids(): string[] { return this.list.map(f => f.id); }

  private sitting = false;
  /** R5b: istirahat — follower duduk (frame duduk atlas) di tempatnya, menghadap depan; false = kembali idle. */
  sit(on: boolean): void {
    this.sitting = on;
    for (const f of this.list) {
      if (on && f.sit) f.sprite.anims.play(f.sit, true);
      else { f.facing = 'down'; playState(f.sprite, f.tag, 'idle', 'down', true); }
    }
  }
  get isSitting(): boolean { return this.sitting; }

  setVisible(v: boolean): void { this.hidden = !v; for (const f of this.list) { f.sprite.setVisible(v); f.shadow.setVisible(v); } }

  /** Taruh semua follower tepat di belakang pemain (sesudah teleport cerita). */
  snap(player: { x: number; y: number; facing: Facing4 }): void {
    const back = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] }[player.facing];
    this.trail.reset(player.x + back[0]! * FOLLOW_SPACING * (this.list.length + 1), player.y + back[1]! * FOLLOW_SPACING * (this.list.length + 1));
    this.trail.push(player.x, player.y);
    this.list.forEach((f, k) => { const p = this.trail.sample(FOLLOW_SPACING * (k + 1)); f.sprite.setPosition(Math.round(p.x), Math.round(p.y)); f.facing = player.facing; });
  }

  update(player: { x: number; y: number; facing: Facing4 }, moving: boolean, sprinting: boolean, deltaMs: number): void {
    if (!this.list.length || this.sitting) return;
    this.trail.push(player.x, player.y);
    const maxStep = SPRINT_SPEED * 1.15 * (deltaMs / 1000);
    this.list.forEach((f, k) => {
      const s = f.sprite;
      const target = keepGap(s, this.trail.sample(FOLLOW_SPACING * (k + 1)), player);
      let dx = target.x - s.x, dy = target.y - s.y;
      const dist = Math.hypot(dx, dy);
      if (dist > SNAP_DIST) { this.snap(player); return; }
      if (dist > maxStep) { dx *= maxStep / dist; dy *= maxStep / dist; }
      const walking = dist > 0.6;
      if (walking) { s.x += dx; s.y += dy; f.facing = facingFrom(dx, dy, f.facing); }
      else if (!moving) f.facing = facingFrom(player.x - s.x, player.y - s.y, f.facing);
      const x = Math.round(s.x), y = Math.round(s.y);
      s.setDepth(y); f.shadow.setPosition(x, y - 1).setDepth(y - 1);
      if (!this.hidden) f.dust.update(x, y, walking && sprinting, f.facing);
      if (!this.hidden) playState(s, f.tag, walking ? (sprinting ? 'sprint' : 'walk') : 'idle', f.facing, true);
    });
  }

  debug(): { id: string; x: number; y: number; facing: string }[] {
    return this.list.map(f => ({ id: f.id, x: Math.round(f.sprite.x), y: Math.round(f.sprite.y), facing: f.facing }));
  }
}
