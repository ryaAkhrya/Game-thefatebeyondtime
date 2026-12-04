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
import { PROC, ROOM_EXIT, ROOM_FLOOR_TOP, ROOM_H, ROOM_SPAWN, ROOM_W, interiorById, roomSolids, type InteriorDef } from '../world/interiors';
import type { HudScene } from './HudScene';
import type { DialogueScript } from '../dialogue/types';
import { c2ZiraTea } from '../dialogue/chapter2';
import { C2 } from '../story/chapter2Flags';
import { DRAGON_TAMED } from '../world/flight';
import { journalNotes } from '../story/journal';

/**
 * R3c (F8): interior rumah sebagai overlay. Dunia di-pause di depan pintu; keset bawah = keluar. Tanpa follower (party
 * menunggu di luar). Ruangan: lantai/dinding prosedural + perabot dari atlas kota yang sudah ada + warga code-native (DRAFT).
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
    this.collision = new CollisionMap(ROOM_W, ROOM_H, [{ shape: 'rect', x: 20, y: ROOM_FLOOR_TOP, w: ROOM_W - 40, h: ROOM_H - ROOM_FLOOR_TOP }], solids);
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

  /** Lantai, dinding belakang (jendela + cahaya), bayangan dinding — dilukis sekali per gaya. */
  private drawRoom(): void {
    const key = `r3-room-${this.def.style}`;
    if (!this.textures.exists(key)) {
      const t = this.textures.createCanvas(key, ROOM_W, ROOM_H)!;
      const c = t.getContext();
      const hash = (x: number, y: number): number => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
      const wall = this.def.style === 'stone' ? ['#3a3c40', '#46484c', '#52545a'] : this.def.style === 'plaster' ? ['#b9a58a', '#c8b597', '#d6c3a4'] : ['#6b4d36', '#7a593f', '#886548'];
      const floor = this.def.style === 'stone' ? ['#4a4b4e', '#56575a', '#626366', '#6e6f72'] : ['#5a3f2b', '#664832', '#72513a', '#7e5b41'];
      for (let y = 0; y < ROOM_H; y++) for (let x = 0; x < ROOM_W; x++) {
        let col: string;
        if (y < ROOM_FLOOR_TOP - 12) {
          const stripe = this.def.style === 'wood' ? (x % 22 === 0 ? 0 : 1 + (hash(x / 22 | 0, 1) > 0.5 ? 1 : 0)) : this.def.style === 'stone' ? ((y % 14 === 0 || (x + ((y / 14 | 0) % 2) * 16) % 32 === 0) ? 0 : 1 + (hash(x >> 4, y >> 3) > 0.6 ? 1 : 0)) : 1 + (hash(x >> 1, y >> 1) > 0.85 ? 1 : 0);
          col = wall[stripe]!;
        } else if (y < ROOM_FLOOR_TOP - 4) col = this.def.style === 'plaster' ? '#7a5a3e' : '#2e2118'; // lis bawah dinding
        else {
          const plank = this.def.style === 'stone' ? ((y - ROOM_FLOOR_TOP) % 24 === 0 || (x + (((y - ROOM_FLOOR_TOP) / 24 | 0) % 2) * 18) % 36 === 0) : ((y - ROOM_FLOOR_TOP) % 12 === 0 || (x + (((y - ROOM_FLOOR_TOP) / 12 | 0) * 37)) % 64 === 0);
          col = plank ? floor[0]! : floor[1 + Math.floor(hash(x >> 2, y >> 1) * 2.6)]!;
        }
        c.fillStyle = col; c.fillRect(x, y, 1, 1);
      }
      // jendela + berkas cahaya di lantai
      for (const wx of [96, 300]) {
        c.fillStyle = '#2b2620'; c.fillRect(wx - 18, 14, 36, 36);
        c.fillStyle = '#9fc4d8'; c.fillRect(wx - 15, 17, 30, 30);
        c.fillStyle = '#d9ecf2'; c.fillRect(wx - 15, 17, 12, 12);
        c.fillStyle = '#2b2620'; c.fillRect(wx - 1, 17, 2, 30); c.fillRect(wx - 15, 31, 30, 2);
        const g = c.createLinearGradient(0, ROOM_FLOOR_TOP, 0, ROOM_FLOOR_TOP + 120);
        g.addColorStop(0, 'rgba(255,236,190,0.18)'); g.addColorStop(1, 'rgba(255,236,190,0)');
        c.fillStyle = g; c.beginPath(); c.moveTo(wx - 16, ROOM_FLOOR_TOP); c.lineTo(wx + 16, ROOM_FLOOR_TOP); c.lineTo(wx + 40, ROOM_FLOOR_TOP + 120); c.lineTo(wx - 4, ROOM_FLOOR_TOP + 120); c.fill();
      }
      // bayangan kontak dinding & tepi samping
      const sh = c.createLinearGradient(0, ROOM_FLOOR_TOP - 4, 0, ROOM_FLOOR_TOP + 14); sh.addColorStop(0, 'rgba(10,8,12,0.45)'); sh.addColorStop(1, 'rgba(10,8,12,0)');
      c.fillStyle = sh; c.fillRect(0, ROOM_FLOOR_TOP - 4, ROOM_W, 18);
      c.fillStyle = '#1a1310'; c.fillRect(0, 0, 14, ROOM_H); c.fillRect(ROOM_W - 14, 0, 14, ROOM_H);
      // keset pintu
      c.fillStyle = '#6a2e2a'; c.fillRect(ROOM_EXIT.x, ROOM_EXIT.y, ROOM_EXIT.w, 10); c.fillStyle = '#8a443a'; c.fillRect(ROOM_EXIT.x + 3, ROOM_EXIT.y + 2, ROOM_EXIT.w - 6, 6);
      t.refresh();
    }
    this.add.image(0, 0, key).setOrigin(0, 0).setDepth(-1000);
    for (const f of this.def.furniture) {
      if (f.f === PROC.bed) this.procBed(f.x, f.y);
      else if (f.f === PROC.hearth) this.procHearth(f.x, f.y);
      else if (f.f === PROC.rug) {
        const r = this.add.graphics().setDepth(-900);
        r.fillStyle(0x5a2a26); r.fillRect(f.x - 47, f.y - 18, 94, 36);
        r.fillStyle(0x7a3d34); r.fillRect(f.x - 44, f.y - 15, 88, 30);
        r.fillStyle(0xb06a4a); r.fillRect(f.x - 38, f.y - 10, 76, 2); r.fillRect(f.x - 38, f.y + 8, 76, 2);
        for (let i = -3; i <= 3; i++) r.fillRect(f.x + i * 11 - 2, f.y - 2, 4, 4); // motif
      }
      else if (f.atlas && this.textures.exists(f.atlas) && this.textures.get(f.atlas).has(f.f)) {
        const meta = this.cache.json.get(`${f.atlas}:meta`) as { frames?: Record<string, { pivot?: { x: number; y: number } }> } | undefined;
        const pv = meta?.frames?.[f.f]?.pivot ?? { x: 0.5, y: 1 };
        this.add.image(f.x, f.y, f.atlas, f.f).setOrigin(pv.x, pv.y).setDepth(f.y);
      }
    }
  }
  private procBed(x: number, y: number): void {
    const g = this.add.graphics().setDepth(y);
    g.fillStyle(0x1e1612); g.fillRect(x - 23, y - 56, 46, 57); // garis luar
    g.fillStyle(0x5a3d28); g.fillRect(x - 22, y - 55, 44, 55); // rangka kayu
    g.fillStyle(0x7a5436); g.fillRect(x - 22, y - 55, 44, 3); g.fillRect(x - 22, y - 4, 44, 3);
    g.fillStyle(0xd8cfb8); g.fillRect(x - 18, y - 50, 36, 11); g.fillStyle(0xf0e8d4); g.fillRect(x - 17, y - 49, 16, 5); g.fillRect(x + 1, y - 49, 16, 5); // bantal
    g.fillStyle(0x4f6c7c); g.fillRect(x - 19, y - 38, 38, 33); // selimut
    g.fillStyle(0x6b8a9a); g.fillRect(x - 19, y - 38, 38, 3); g.fillStyle(0x3e5866);
    for (let i = 0; i < 5; i++) g.fillRect(x - 19, y - 32 + i * 6, 38, 1); // jahitan
  }
  private procHearth(x: number, y: number): void {
    const g = this.add.graphics().setDepth(y);
    g.fillStyle(0x1a1416); g.fillRect(x - 27, y - 57, 54, 58);
    // batu tungku: blok berselang dengan sambungan gelap
    for (let row = 0; row < 7; row++) for (let col = 0; col < 4; col++) {
      const bx = x - 26 + col * 13 + (row % 2 ? 6 : 0), by = y - 56 + row * 8;
      if (bx + 12 > x + 26) continue;
      g.fillStyle([0x5a5458, 0x625c60, 0x6e686c][(row * 3 + col) % 3]!); g.fillRect(bx, by, 12, 7);
    }
    g.fillStyle(0x7a5436); g.fillRect(x - 29, y - 36, 58, 5); g.fillStyle(0x9a7048); g.fillRect(x - 29, y - 36, 58, 1); // rak perapian
    g.fillStyle(0x140e10); g.fillRect(x - 15, y - 28, 30, 26);
    g.fillStyle(0x3a2a20); g.fillRect(x - 12, y - 8, 24, 4); // kayu bakar
    const fire = this.add.rectangle(x, y - 13, 16, 10, 0xe88a3a).setDepth(y + 0.1);
    const core = this.add.rectangle(x, y - 11, 8, 6, 0xffd27a).setDepth(y + 0.2);
    this.tweens.add({ targets: core, alpha: 0.5, duration: 180, yoyo: true, repeat: -1 });
    this.tweens.add({ targets: fire, alpha: 0.6, scaleY: 1.3, duration: 260, yoyo: true, repeat: -1 });
    const glow = this.add.ellipse(x, y + 10, 90, 34, 0xf0a050, 0.12).setDepth(-899).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, alpha: 0.06, duration: 700, yoyo: true, repeat: -1 });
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
