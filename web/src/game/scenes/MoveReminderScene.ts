import Phaser from 'phaser';
import { MenuList, type MenuItem } from '../../ui/components/MenuList';
import { uiSfx } from '../../ui/kit/sfx';
import { menuWindow, veil, windowHint, type WindowSpec } from '../../ui/components/frame';
import { TYPE, Ui, bindRelayout } from '../../ui/kit/ui';
import { nameKnownIn, partyName } from '../../ui/labels';
import { COLORS } from '../config/palette';
import { SCENE_KEYS, type SceneKey } from '../data/ids';
import { relearnMove } from '../rpg/actions';
import { MAX_ACTIVE_MOVES, PLAYER_MOVES, type PartyId } from '../rpg/moves';
import { reminderCandidates, relearnableMoves } from '../rpg/moveReminder';
import { getServices } from '../systems/Services';

const WIN: WindowSpec = { x: 120, y: 56, w: 720, h: 428, title: 'Pengingat Jurus' };
type Step = 'member' | 'move' | 'forget';

/**
 * R2 (P2): overlay NPC Pengingat Jurus. Alur: pilih anggota → pilih jurus yang pernah dipelajari tetapi tidak aktif →
 * bila 3 slot penuh, pilih jurus aktif yang dilupakan (atau Batal). Gratis. Esc mundur satu langkah, lalu menutup.
 * Logika: rpg/moveReminder.ts + relearnMove (rpg/actions.ts). Nama Yaric tetap "???" sebelum flag identitas.
 */
export class MoveReminderScene extends Phaser.Scene {
  private ui!: Ui;
  private returnTo: SceneKey = SCENE_KEYS.World;
  private step: Step = 'member';
  private member: PartyId | null = null;
  private moveId: string | null = null;
  private menu?: MenuList;
  private messageText = '';
  private detailObjs: Phaser.GameObjects.GameObject[] = [];
  private releaseInput?: () => void;
  private relearned: string[] = [];

  constructor() { super(SCENE_KEYS.MoveReminder); }

  init(data: { returnTo?: SceneKey }): void {
    this.returnTo = data.returnTo ?? SCENE_KEYS.World;
    this.step = 'member'; this.member = null; this.moveId = null; this.menu = undefined; this.messageText = ''; this.relearned = [];
  }

  create(): void {
    this.ui = new Ui(this);
    this.render();
    this.ui.fadeIn();
    bindRelayout(this, () => this.render(this.menu?.focusedItem.id));
    const services = getServices(this);
    this.releaseInput = services.input.pushLayer('move_reminder', e => {
      if (e.intent === 'back') { uiSfx(this, 'SFX_UI_CANCEL'); this.back(); }
      else this.menu?.handleIntent(e);
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.releaseInput?.());
  }

  private back(): void {
    if (this.step === 'forget') { this.step = 'move'; this.redraw(this.moveId ?? undefined); return; }
    if (this.step === 'move') { this.step = 'member'; this.messageText = ''; this.redraw(this.member ?? undefined); return; }
    getServices(this).router.closeOverlay(this, this.returnTo);
  }

  private redraw(focusId?: string): void {
    this.menu?.destroy();
    this.children.removeAll(true);
    this.render(focusId);
  }

  private render(focusId?: string): void {
    const ui = this.ui;
    this.detailObjs = [];
    const state = getServices(this).gameState.snapshot()!;
    const known = nameKnownIn(state);
    veil(ui, 0.97);
    const who = this.member ? partyName(this.member, known) : '';
    const body = menuWindow(ui, { ...WIN, aside: this.step === 'member' ? 'Gratis' : who });
    ui.text(body.bodyX, WIN.y + WIN.h - 58, this.messageText, { size: TYPE.small, color: COLORS.bitterLime, depth: 3, width: body.bodyW });
    windowHint(ui, WIN, this.step === 'member' ? 'Enter  pilih anggota        Esc  tutup' : this.step === 'move' ? 'Enter  ingat jurus ini        Esc  kembali' : 'Enter  lupakan jurus ini        Esc  kembali');
    const dx = body.bodyX + 332, dw = body.bodyW - 332;
    const t = (x: number, y: number, v: string, o: Parameters<Ui['text']>[3] = {}): void => { this.detailObjs.push(ui.text(x, y, v, { depth: 3, ...o })); };
    const clearDetail = (): void => { this.detailObjs.forEach(o => o.destroy()); this.detailObjs = []; };
    const describeMove = (id: string, heading?: string): void => {
      clearDetail();
      const m = PLAYER_MOVES[id];
      if (!m) { t(dx, body.bodyY + 4, heading ?? '', { color: COLORS.paperDim, width: dw }); return; }
      if (heading) t(dx, body.bodyY - 2, heading, { size: TYPE.tiny, color: COLORS.paperDim });
      t(dx, body.bodyY + 14, m.name, { family: 'display', weight: '700', size: TYPE.heading + 3 });
      t(dx, body.bodyY + 50, `${m.mp} MP`, { color: COLORS.mp, weight: '600' });
      t(dx, body.bodyY + 80, m.description.replace(/^\d+ MP\.\s*/, ''), { width: dw, size: TYPE.body + 0.5, leading: 7 });
    };

    let items: MenuItem[];
    let onConfirm: (item: MenuItem) => void;
    let onFocus: (item: MenuItem) => void;
    if (this.step === 'member') {
      const list = reminderCandidates(state);
      items = list.map(c => ({ id: c.id, label: partyName(c.id, known), right: c.moves.length ? `${c.moves.length} jurus` : '—',
        disabled: !c.moves.length, disabledHint: `${partyName(c.id, known)} belum melupakan jurus apa pun.` }));
      if (!items.length) items.push({ id: 'none', label: 'Tidak ada anggota', disabled: true });
      onFocus = item => {
        clearDetail();
        const c = list.find(x => x.id === item.id);
        if (!c) return;
        t(dx, body.bodyY + 4, partyName(c.id, known), { family: 'display', weight: '700', size: TYPE.heading + 3 });
        const active = state.rpg.characters[c.id]?.moves ?? [];
        t(dx, body.bodyY + 44, `Jurus aktif (${active.length}/${MAX_ACTIVE_MOVES})`, { color: COLORS.paperDim, size: TYPE.small });
        active.forEach((m, i) => t(dx, body.bodyY + 68 + i * 24, PLAYER_MOVES[m]?.name ?? m, { weight: '600' }));
        const y = body.bodyY + 68 + Math.max(1, active.length) * 24 + 16;
        t(dx, y, 'Bisa diingat lagi', { color: COLORS.paperDim, size: TYPE.small });
        if (!c.moves.length) t(dx, y + 24, '—', { color: COLORS.paperDim });
        c.moves.forEach((m, i) => t(dx, y + 24 + i * 24, PLAYER_MOVES[m]?.name ?? m, { color: COLORS.bitterLime, weight: '600' }));
      };
      onConfirm = item => { this.member = item.id as PartyId; this.step = 'move'; this.messageText = ''; uiSfx(this, 'SFX_UI_CONFIRM'); this.redraw(); };
    } else if (this.step === 'move') {
      const moves = relearnableMoves(state, this.member!);
      items = moves.map(id => ({ id, label: PLAYER_MOVES[id]?.name ?? id, right: `${PLAYER_MOVES[id]?.mp ?? 0} MP`, tone: COLORS.bitterLime }));
      if (!items.length) items.push({ id: 'none', label: 'Tidak ada jurus', disabled: true, disabledHint: 'Tidak ada jurus yang bisa diingat.' });
      onFocus = item => describeMove(item.id, 'Jurus yang pernah dipelajari');
      onConfirm = item => {
        this.moveId = item.id;
        const full = (state.rpg.characters[this.member!]?.moves.length ?? 0) >= MAX_ACTIVE_MOVES;
        if (full) { this.step = 'forget'; uiSfx(this, 'SFX_UI_CONFIRM'); this.redraw(); return; }
        this.apply(null);
      };
    } else {
      const active = state.rpg.characters[this.member!]?.moves ?? [];
      items = [...active.map(id => ({ id, label: PLAYER_MOVES[id]?.name ?? id, right: `${PLAYER_MOVES[id]?.mp ?? 0} MP` })), { id: 'cancel', label: 'Batal', tone: COLORS.paperDim }];
      onFocus = item => item.id === 'cancel'
        ? describeMove('', `Jurus aktif sudah ${MAX_ACTIVE_MOVES}. Batal = ${PLAYER_MOVES[this.moveId!]?.name ?? ''} tidak diingat dulu.`)
        : describeMove(item.id, `Lupakan ini demi ${PLAYER_MOVES[this.moveId!]?.name ?? ''}?`);
      onConfirm = item => {
        if (item.id === 'cancel') { uiSfx(this, 'SFX_UI_CANCEL'); this.step = 'move'; this.redraw(this.moveId ?? undefined); return; }
        this.apply(item.id);
      };
    }
    this.menu = new MenuList(this, { ui, x: body.bodyX, y: body.bodyY + 4, width: 308, rowHeight: 38, maxRows: 8, depth: 4, size: TYPE.body + 0.5, items, initialId: focusId, sfx: { confirm: false },
      onFocusChange: onFocus,
      onDisabledConfirm: item => { this.messageText = item.disabledHint ?? ''; this.redraw(item.id); },
      onConfirm });
    onFocus(this.menu.focusedItem);
  }

  private apply(forget: string | null): void {
    const services = getServices(this);
    const res = relearnMove(services.gameState.snapshot()!, this.member!, this.moveId!, forget);
    if (!res.ok) { uiSfx(this, 'SFX_UI_CANCEL'); this.messageText = res.message; this.redraw(); return; }
    services.gameState.load(res.data);
    services.checkpoints.requestAutosave();
    uiSfx(this, 'SFX_UI_SAVE_OK');
    this.relearned.push(this.moveId!);
    const forgot = forget ? `${PLAYER_MOVES[forget]?.name ?? forget} dilupakan. ` : '';
    this.messageText = `${forgot}${res.message}`;
    this.step = 'member'; this.moveId = null;
    this.redraw(this.member ?? undefined);
  }

  debugState(): Record<string, unknown> { return { step: this.step, member: this.member, moveId: this.moveId, message: this.messageText, relearned: [...this.relearned] }; }
}
