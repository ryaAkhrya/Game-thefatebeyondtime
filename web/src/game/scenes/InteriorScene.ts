import { outfitKey, outfitTag } from '../rpg/outfits';
import Phaser from 'phaser';
import { SCENE_KEYS, type SceneKey } from '../data/ids';
import { SPRITE_KEYS } from '../data/assetPaths';
import { getServices, type Services } from '../systems/Services';
import { getDisplay, DISPLAY_EVENT } from '../systems/DisplayController';
import { CollisionMap, footBox, moveWithCollision, pointIn, type Facing } from '../world/Collision';
import { playState, registerCharacterAnims, registerSitAnim, type CharacterAnimMeta } from '../world/CharacterAnims';
import { findInteractable, type Interactable } from '../world/Interaction';
import { ResidentSprite, residentVariant, TASK_POSES } from '../world/residentSprites';
import { FootstepTracker } from '../world/footsteps';
import { WALK_SPEED, SPRINT_SPEED, approachSpeed } from '../world/movement';
import { ROOM_EXIT, ROOM_H, ROOM_SPAWN, ROOM_W, ROOM_WALK, interiorById, roomSolids, type InteriorDef } from '../world/interiors';
import type { HudScene } from './HudScene';
import type { DialogueScript } from '../dialogue/types';
import { c2ZiraTea } from '../dialogue/chapter2';
import { C2 } from '../story/chapter2Flags';
import { DRAGON_TAMED } from '../world/flight';
import { journalNotes } from '../story/journal';

/**
 * R3c (F8): interior rumah sebagai overlay. Dunia di-pause di depan pintu; keset bawah = keluar. Tanpa follower (party
 * menunggu di luar). R10b: latar ruangan dipanggang per gaya (`interior_room_<style>`) + perabot atlas `interior_props` (skill pixel-art)
 * dan atlas kota; warga dari atlas town_residents.
 */
export class InteriorScene extends Phaser.Scene {
  private services!: Services;
  private def!: InteriorDef;
  private returnTo: SceneKey = SCENE_KEYS.World;
  private player!: { x: number; y: number; facing: Facing; sprite: Phaser.GameObjects.Sprite; shadow: Phaser.GameObjects.Ellipse };
  private collision!: CollisionMap;
  private interactables: Interactable[] = [];
  private busy = false;
  private leaving = false;
  private speed = 0;
  private readonly steps = new FootstepTracker();
  private releaseInput?: () => void;
  private log: string[] = [];
  /** R4 (G3): adegan khusus saat masuk (teh di Rumah Zira). */
  private sceneMode?: 'zira_tea';
  /** R5c: tag animasi Yaric sesuai pakaian. */
  private yTag = 'c01';

  constructor() { super(SCENE_KEYS.Interior); }

  init(data: { id: string; returnTo?: SceneKey; scene?: 'zira_tea' }): void {
    this.def = interiorById(data.id)!;
    this.sceneMode = data.scene;
    this.returnTo = data.returnTo ?? SCENE_KEYS.World;
    this.busy = false; this.leaving = false; this.speed = 0; this.log = [];
  }

  private get hud(): HudScene { return this.scene.get(SCENE_KEYS.Hud) as HudScene; }

  create(): void {
    this.services = getServices(this);
    const cam = this.cameras.main;
    cam.setBackgroundColor(0x0d0a12).setRoundPixels(true);
    const zoom = (): void => { cam.setZoom(getDisplay(this).worldZoom); cam.centerOn(ROOM_W / 2, ROOM_H / 2 + 6); };
    zoom();
    this.game.events.on(DISPLAY_EVENT, zoom);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.game.events.off(DISPLAY_EVENT, zoom));

    this.drawRoom();
    const solids = roomSolids(this.def);
    this.collision = new CollisionMap(ROOM_W, ROOM_H, ROOM_WALK.map(r => ({ shape: 'rect' as const, ...r })), solids);
    this.interactables = [];
    for (const f of this.def.furniture) if (f.inspect) this.interactables.push({ id: `inspect:${f.f}:${f.x}`, kind: 'object', verb: 'Periksa', x: f.x - 24, y: f.y - 30, w: 48, h: 40 });
    for (const n of this.def.npcs) {
      // R5b (B4): warga interior memakai atlas town_residents; pekerja (memilah/menjemur) bergantian dua frame
      const actor = new ResidentSprite(this, n.x, n.y, residentVariant(n.id));
      const work = TASK_POSES[n.task];
      if (work) { let k = 0; actor.pose(work[0]!, false); this.time.addEvent({ delay: 650, loop: true, callback: () => actor.pose(work[++k % work.length]!, false) }); }
      else actor.move('down', false);
      this.interactables.push({ id: `npc:${n.id}`, kind: 'npc', verb: 'Bicara', x: n.x - 14, y: n.y - 30, w: 28, h: 40 });
    }
    // R5c (H2): Yaric memakai tekstur pakaian aktif
    const yKey = this.textures.exists(outfitKey(SPRITE_KEYS.yaric)) ? outfitKey(SPRITE_KEYS.yaric) : SPRITE_KEYS.yaric;
    this.yTag = yKey === SPRITE_KEYS.yaric ? 'c01' : outfitTag('c01');
    registerCharacterAnims(this, yKey, this.yTag, this.cache.json.get(`${yKey}:meta`) as CharacterAnimMeta | undefined, 4);
    const sprite = this.add.sprite(ROOM_SPAWN.x, ROOM_SPAWN.y, yKey, 0).setOrigin(0.5, 47 / 48);
    const shadow = this.add.ellipse(ROOM_SPAWN.x, ROOM_SPAWN.y - 1, 18, 6, 0x0d0a12, 0.35);
    this.player = { x: ROOM_SPAWN.x, y: ROOM_SPAWN.y, facing: ROOM_SPAWN.facing, sprite, shadow };
    this.services.audio.playSfx('SFX_DOOR_OPEN', { volume: 0.7 });
    cam.fadeIn(220, 13, 10, 18);

    this.releaseInput = this.services.input.pushLayer('interior', e => {
      if (this.busy || this.leaving) return;
      if (e.intent === 'confirm') void this.interact();
      else if (e.intent === 'back') this.services.router.openOverlay(this, SCENE_KEYS.Pause);
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.releaseInput?.(); this.hud?.showPrompt(null); });
    // HUD (dialog, prompt E, toast) harus di atas ruangan
    this.scene.bringToTop(SCENE_KEYS.Hud);
    this.hud?.toast(this.def.name, 1600);
    if (this.sceneMode === 'zira_tea') this.playZiraTea();
  }

  /**
   * R4 (G3): Zira mengajak minum teh. Zira duduk di kursi kanan meja, pemain di kursi kiri; dialog teh (C2-03 L014–L044) lalu
   * flag `story.c2_zira` (Jurnal diperbarui). Sesudahnya pemain bebas keluar; Zira kembali ke ukirannya di halaman.
   */
  private playZiraTea(): void {
    this.busy = true;
    const zira = this.textures.exists('C07_CH2_EXPLORE') ? this.add.sprite(262, 186, 'C07_CH2_EXPLORE', 0).setOrigin(0.5, 47 / 48).setDepth(186) : null;
    if (zira) {
      // R5b: Zira benar-benar duduk di kursinya (frame duduk atlas), bukan sprite berdiri
      const meta = this.cache.json.get('C07_CH2_EXPLORE:meta') as CharacterAnimMeta | undefined;
      registerCharacterAnims(this, 'C07_CH2_EXPLORE', 'c07', meta, 6);
      const sit = registerSitAnim(this, 'C07_CH2_EXPLORE', 'c07', meta);
      if (sit) { zira.anims.play(sit, true); this.log.push('zira:sit'); } else playState(zira, 'c07', 'idle', 'left', true);
    }
    this.player.x = 154; this.player.y = 186; this.player.facing = 'right';
    this.log.push('scene:zira_tea');
    this.time.delayedCall(450, () => void (async () => {
      const gs = this.services.gameState;
      await this.hud.playDialogue(c2ZiraTea(gs.hasFlag(DRAGON_TAMED)));
      const before = journalNotes(gs.snapshot()!.flags).length;
      if (gs.setFlag(C2.zira)) this.log.push(`flag:${C2.zira}`);
      if (journalNotes(gs.snapshot()!.flags).length > before) this.hud.showJournalToast();
      this.services.checkpoints.requestAutosave();
      this.busy = false;
    })());
  }

  /** R10b: latar dipanggang + perabot atlas. Karpet (`under`) di bawah semua; api tungku 3 frame di mulut tungku. */
  private drawRoom(): void {
    const bg = `interior_room_${this.def.style}`;
    if (this.textures.exists(bg)) this.add.image(0, 0, bg).setOrigin(0, 0).setDepth(-1000);
    if (!this.anims.exists('int_fire')) {
      this.anims.create({ key: 'int_fire', frames: ['int_fire_0', 'int_fire_1', 'int_fire_2'].map(frame => ({ key: 'interior_props', frame })), frameRate: 7, repeat: -1 });
    }
    for (const f of this.def.furniture) {
      if (!f.atlas || !this.textures.exists(f.atlas) || !this.textures.get(f.atlas).has(f.f)) { this.log.push(`missing:${f.f}`); continue; }
      const meta = this.cache.json.get(`${f.atlas}:meta`) as { frames?: Record<string, { pivot?: { x: number; y: number } }> } | undefined;
      const pv = meta?.frames?.[f.f]?.pivot ?? { x: 0.5, y: 1 };
      this.add.image(f.x, f.y, f.atlas, f.f).setOrigin(pv.x, pv.y).setDepth(f.under ? -900 + f.y / 1000 : f.y);
      if (f.f === 'int_hearth') this.add.sprite(f.x, f.y - 5, 'interior_props', 'int_fire_0').setOrigin(0.5, 1).setDepth(f.y + 0.1).play('int_fire');
    }
  }

  private async interact(): Promise<void> {
    const t = findInteractable({ x: this.player.x, y: this.player.y }, this.player.facing, this.interactables);
    if (!t) return;
    this.busy = true;
    this.hud.showPrompt(null);
    this.log.push(t.id);
    let script: DialogueScript | null = null;
    if (t.id.startsWith('npc:')) {
      const n = this.def.npcs.find(x => `npc:${x.id}` === t.id)!;
      const idx = (this.registry.get(`r3.talk.${this.def.id}.${n.id}`) as number | undefined) ?? 0;
      this.registry.set(`r3.talk.${this.def.id}.${n.id}`, idx + 1);
      script = { id: `R3-INT-${n.id}`, nodes: [{ type: 'line', id: `R3-INT-${n.id}-${idx % n.lines.length}`, speaker: 'SYSTEM', label: n.label, text: n.lines[idx % n.lines.length]!, kind: 'speech', source: 'DRAFT_IMPL', pauseMs: 250 }] };
    } else {
      const f = this.def.furniture.find(x => `inspect:${x.f}:${x.x}` === t.id);
      if (f?.inspect) script = { id: `R3-INT-${this.def.id}-INSPECT`, nodes: [{ type: 'line', id: `R3-INT-${this.def.id}-${f.x}`, speaker: 'SYSTEM', text: f.inspect, kind: 'system', source: 'DRAFT_IMPL', pauseMs: 250 }] };
    }
    if (script) await this.hud.playDialogue(script);
    this.busy = false;
  }

  private leave(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.services.audio.playSfx('SFX_DOOR_OPEN', { volume: 0.5, rate: 0.85 });
    const world = this.scene.get(SCENE_KEYS.World) as unknown as { faceAfterInterior?: (f: 'up' | 'down') => void };
    world.faceAfterInterior?.(this.def.door.face === 'down' ? 'up' : 'down');
    this.cameras.main.fadeOut(180, 13, 10, 18);
    this.cameras.main.once('camerafadeoutcomplete', () => this.services.router.closeOverlay(this, this.returnTo));
  }

  override update(_t: number, delta: number): void {
    if (!this.player || this.leaving) return;
    const input = this.services.input;
    const canMove = !this.busy && input.topLayerId === 'interior' && !this.hud?.dialogue?.active;
    const dir = canMove ? input.getMoveDirection() : null;
    let moved = 0;
    const sprint = !!dir && input.isSprintHeld();
    if (dir) {
      this.player.facing = dir;
      this.speed = approachSpeed(this.speed, sprint ? SPRINT_SPEED : WALK_SPEED, Math.min(delta, 50) / 1000);
      const v = this.speed * Math.min(delta, 50) / 1000;
      const r = moveWithCollision(this.collision, this.player.x, this.player.y, dir === 'left' ? -v : dir === 'right' ? v : 0, dir === 'up' ? -v : dir === 'down' ? v : 0);
      this.player.x = r.x; this.player.y = r.y; moved = r.moved;
    } else this.speed = 0;
    if (this.steps.update(moved, sprint)) this.services.audio.playSfx(this.def.style === 'stone' ? 'SFX_STEP_STONE' : 'SFX_STEP_DIRT', { volume: 0.7, rate: 0.95 + Math.random() * 0.1 });
    const { sprite, shadow } = this.player;
    sprite.setPosition(Math.round(this.player.x), Math.round(this.player.y)).setDepth(this.player.y);
    shadow.setPosition(Math.round(this.player.x), Math.round(this.player.y) - 1).setDepth(this.player.y - 1);
    playState(sprite, this.yTag, moved > 0 ? (sprint ? 'sprint' : 'walk') : 'idle', this.player.facing, true);
    if (pointIn(ROOM_EXIT, this.player.x, this.player.y + 4) && dir === 'down') { this.leave(); return; }
    // prompt E di atas pemain
    const t = canMove ? findInteractable({ x: this.player.x, y: this.player.y }, this.player.facing, this.interactables) : null;
    const cam = this.cameras.main;
    if (t) this.hud?.showPrompt(t.verb, { x: (t.x + t.w / 2 - cam.worldView.x) * cam.zoom, y: (Math.min(t.y, this.player.y - 54) - cam.worldView.y) * cam.zoom - 6 });
    else this.hud?.showPrompt(null);
  }

  debugState(): Record<string, unknown> {
    return { id: this.def.id, x: Math.round(this.player.x), y: Math.round(this.player.y), facing: this.player.facing, busy: this.busy, log: [...this.log], standable: this.collision.canStand(footBox(this.player.x, this.player.y)) };
  }
}
