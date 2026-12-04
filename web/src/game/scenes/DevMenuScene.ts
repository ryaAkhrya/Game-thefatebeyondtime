import Phaser from 'phaser';
import { MenuList, type MenuItem } from '../../ui/components/MenuList';
import { menuWindow, veil, windowHint, type WindowSpec } from '../../ui/components/frame';
import { uiSfx } from '../../ui/kit/sfx';
import { TYPE, Ui, bindRelayout } from '../../ui/kit/ui';
import { COLORS } from '../config/palette';
import { SCENE_KEYS, type SceneKey } from '../data/ids';
import { DEV_PRESETS } from '../systems/DevMode';
import { getServices } from '../systems/Services';
import type { BattleScene } from './BattleScene';

const WIN: WindowSpec = { x: 120, y: 40, w: 720, h: 460, title: 'Mode Developer (QA)' };

/**
 * Overlay Mode Developer (F9 / Pause): memungkinkan Game Director lompat langsung ke chapter/area/boss
 * mana pun dan mengaktifkan God Mode untuk menguji bug tanpa harus mengulang dari awal.
 */
export class DevMenuScene extends Phaser.Scene {
  private ui!: Ui;
  private returnTo: SceneKey = SCENE_KEYS.Title;
  private menu?: MenuList;
  private status?: Phaser.GameObjects.Text;
  private statusText = '';
  private releaseInput?: () => void;
  private closing = false;
  private focusId?: string;

  constructor() {
    super(SCENE_KEYS.DevMenu);
  }

  init(data: { returnTo?: SceneKey }): void {
    this.returnTo = data.returnTo ?? SCENE_KEYS.Title;
    this.closing = false;
    this.menu = undefined;
    this.statusText = '';
    this.focusId = undefined;
  }

  create(): void {
    this.ui = new Ui(this);
    const services = getServices(this);
    this.build();
    this.ui.fadeIn();
    bindRelayout(this, () => { this.focusId = this.menu?.focusedItem.id; this.build(); });
    this.releaseInput = services.input.pushLayer('dev-menu', (e) => {
      if (this.closing) return;
      if (e.intent === 'back') {
        uiSfx(this, 'SFX_UI_CANCEL');
        this.close();
        return;
      }
      this.menu?.handleIntent(e);
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.releaseInput?.());
  }

  private build(): void {
    const ui = this.ui;
    const services = getServices(this);
    const { dev, gameState } = services;
    veil(ui, 0.94);
    const body = menuWindow(ui, { ...WIN, aside: dev.godMode ? 'GOD MODE: AKTIF' : 'GOD MODE: MATI' });

    const inBattle = this.scene.isActive(SCENE_KEYS.Battle) || this.scene.isPaused(SCENE_KEYS.Battle);
    const active = gameState.isActive;

    const items: MenuItem[] = [
      {
        id: 'god_mode',
        label: `God Mode (Kebal + MP Penuh + 1-Hit)`,
        right: dev.godMode ? 'ON' : 'OFF',
        tone: dev.godMode ? COLORS.bitterLime : COLORS.plumLine,
      },
      {
        id: 'no_encounters',
        label: 'Tanpa Encounter Acak (rumput tinggi)',
        right: dev.noEncounters ? 'ON' : 'OFF',
        tone: dev.noEncounters ? COLORS.bitterLime : COLORS.plumLine,
      },
      ...(inBattle ? [{
        id: 'battle_win',
        label: 'Battle: Menang Instan',
        right: 'Aksi',
        tone: COLORS.bitterLime,
      }] : []),
      {
        id: 'heal',
        label: 'Pulihkan HP & MP Penuh',
        right: active ? 'Siap' : '—',
        disabled: !active,
        disabledHint: 'Mulai game atau lompat ke chapter dulu.',
      },
      {
        id: 'level_up',
        label: 'Naik +1 Level (Party)',
        right: active ? `Lv ${gameState.snapshot()?.rpg.characters.C01?.level ?? 1}` : '—',
        disabled: !active,
        disabledHint: 'Mulai game atau lompat ke chapter dulu.',
      },
      {
        id: 'supplies',
        label: 'Tambah +500 Emas & +5 Potion',
        right: active ? `${gameState.snapshot()?.rpg.gold ?? 0} G` : '—',
        disabled: !active,
        disabledHint: 'Mulai game atau lompat ke chapter dulu.',
      },
      ...DEV_PRESETS.map(p => ({
        id: `jump:${p.id}`,
        label: `Lompat: ${p.label}`,
        right: 'Jump',
        tone: COLORS.mp,
      })),
    ];

    this.menu = new MenuList(this, {
      ui,
      x: body.bodyX,
      y: body.bodyY + 8,
      width: body.bodyW,
      rowHeight: 34,
      maxRows: 9,
      depth: 4,
      size: TYPE.body,
      items,
      initialId: this.focusId,
      onConfirm: (item) => this.handleAction(item.id),
      onDisabledConfirm: (item) => this.setStatus(item.disabledHint ?? ''),
    });

    this.status = ui.text(body.bodyX, WIN.y + WIN.h - 62, this.statusText, { size: TYPE.small, color: COLORS.bitterLime, depth: 4, width: body.bodyW });
    windowHint(ui, WIN, '↑ ↓  pilih    Enter  jalankan    Esc / F9  tutup');
  }

  private setStatus(msg: string): void {
    this.statusText = msg;
    this.status?.setText(msg);
  }

  private redraw(focusId?: string): void {
    this.focusId = focusId;
    this.menu?.destroy();
    this.children.removeAll(true);
    this.build();
  }

  private handleAction(id: string): void {
    const services = getServices(this);
    const { dev, gameState, checkpoints, router } = services;
    if (id === 'no_encounters') {
      dev.noEncounters = !dev.noEncounters;
      this.setStatus(dev.noEncounters ? 'Encounter acak MATI.' : 'Encounter acak AKTIF.');
      this.redraw('no_encounters');
      return;
    }
    if (id === 'god_mode') {
      const on = dev.toggleGodMode();
      if (this.scene.isActive(SCENE_KEYS.Battle) || this.scene.isPaused(SCENE_KEYS.Battle)) {
        (this.scene.get(SCENE_KEYS.Battle) as BattleScene).syncDevGodMode?.();
      }
      this.setStatus(on ? 'God Mode AKTIF (kebal damage, MP penuh, serangan 9999).' : 'God Mode MATI.');
      this.redraw('god_mode');
      return;
    }
    if (id === 'battle_win') {
      this.closing = true;
      router.closeOverlay(this, this.returnTo);
      (this.scene.get(SCENE_KEYS.Battle) as BattleScene).devInstantWin?.();
      return;
    }
    if (id === 'heal') {
      dev.healParty(gameState);
      this.setStatus('HP & MP seluruh party dipulihkan.');
      this.redraw('heal');
      return;
    }
    if (id === 'level_up') {
      const ok = dev.grantLevel(gameState);
      this.setStatus(ok ? `Level naik ke Lv ${gameState.snapshot()?.rpg.characters.C01?.level ?? 1}.` : 'Sudah mencapai level maksimal.');
      this.redraw('level_up');
      return;
    }
    if (id === 'supplies') {
      dev.grantSupplies(gameState);
      this.setStatus('Ditambahkan +500 emas dan +5 Potion.');
      this.redraw('supplies');
      return;
    }
    if (id.startsWith('jump:')) {
      const presetId = id.slice(5);
      const { preset, data } = dev.buildPreset(presetId);
      checkpoints.reset();
      gameState.load(data);
      this.closing = true;
      // R7: hentikan SEMUA scene lain (termasuk Title/Interior yang ter-pause oleh overlay ini).
      // Sebelumnya Title tetap ter-pause & terlihat; EndingScene berada di bawah Title dalam urutan
      // scene sehingga Ending "beku" di layar Title meski state-nya berjalan sampai complete.
      const keep = new Set<string>([SCENE_KEYS.DevMenu, SCENE_KEYS.Transition, SCENE_KEYS.Boot]);
      for (const key of Object.values(SCENE_KEYS)) {
        if (keep.has(key)) continue;
        if (this.scene.isActive(key) || this.scene.isPaused(key) || this.scene.isSleeping(key)) this.scene.stop(key);
      }
      const startData = preset.encounter ? { encounter: preset.encounter } : preset.endingReplay ? { replay: true } : undefined;
      router.goto(this, preset.scene, startData);
    }
  }

  close(): void {
    if (this.closing) return;
    this.closing = true;
    getServices(this).router.closeOverlay(this, this.returnTo);
  }
}
