import { COLORS } from '../../game/config/palette';

/* R2b Poin 3: data ikon status murni (tanpa Phaser) — dipakai statusIcons.ts dan tes unit. */
export type StatusKind = 'debuff' | 'buff' | 'internal';

export interface StatusIconDef {
  id: string;
  label: string;
  kind: StatusKind;
  color: number;
  accent: number;
  mask: readonly string[];
}

export interface VisibleStatus {
  id: string;
  turns?: number;
}

/**
 * Definisi ikon piksel 7x7 untuk 10 status K6 + 3 status internal + status bertahan/tangkis.
 * Satu sumber label dan ikon untuk kartu party, daftar musuh, kepala musuh, mode target, dan popup.
 */
export const STATUS_ICON_DEFS: Readonly<Record<string, StatusIconDef>> = {
  poison: {
    id: 'poison',
    label: 'Racun',
    kind: 'debuff',
    color: COLORS.poison,
    accent: COLORS.bitterLime,
    mask: [
      '...#...',
      '..###..',
      '.#+##+.',
      '.#####.',
      '.#####.',
      '..###..',
      '.......',
    ],
  },
  stun: {
    id: 'stun',
    label: 'Pingsan',
    kind: 'debuff',
    color: COLORS.warn,
    accent: COLORS.goldBright,
    mask: [
      '...#...',
      '...#...',
      '.#+#+#.',
      '###+###',
      '.#+#+#.',
      '...#...',
      '...#...',
    ],
  },
  spd_down: {
    id: 'spd_down',
    label: 'Lambat',
    kind: 'debuff',
    color: COLORS.mp,
    accent: COLORS.paper,
    mask: [
      '.#...#.',
      '...#...',
      '.#.#.#.',
      '...#...',
      '.#####.',
      '..###..',
      '...#...',
    ],
  },
  atk_down: {
    id: 'atk_down',
    label: 'Serang−',
    kind: 'debuff',
    color: COLORS.danger,
    accent: COLORS.paper,
    mask: [
      '.#.....',
      '.+#...#',
      '.+#...#',
      '###.###',
      '.#..###',
      '.#...#.',
      '.......',
    ],
  },
  def_down: {
    id: 'def_down',
    label: 'Tahan−',
    kind: 'debuff',
    color: COLORS.danger,
    accent: COLORS.paper,
    mask: [
      '.#####.',
      '###.###',
      '###+###',
      '.##.###',
      '.###.##',
      '..#.#..',
      '...#...',
    ],
  },
  acc_down: {
    id: 'acc_down',
    label: 'Silau',
    kind: 'debuff',
    color: COLORS.danger,
    accent: COLORS.warn,
    mask: [
      '#.....#',
      '.#.#.#.',
      '..###..',
      '.#+#+#.',
      '..###..',
      '.#...#.',
      '#.....#',
    ],
  },
  atk_up: {
    id: 'atk_up',
    label: 'Serang+',
    kind: 'buff',
    color: COLORS.bitterLime,
    accent: COLORS.paper,
    mask: [
      '.#...#.',
      '.+#.###',
      '.+#.###',
      '###..#.',
      '.#...#.',
      '.#.....',
      '.......',
    ],
  },
  def_up: {
    id: 'def_up',
    label: 'Tahan+',
    kind: 'buff',
    color: COLORS.bitterLime,
    accent: COLORS.paper,
    mask: [
      '.#####.',
      '###+###',
      '##+++##',
      '###+###',
      '.#####.',
      '..###..',
      '...#...',
    ],
  },
  regen: {
    id: 'regen',
    label: 'Pulih',
    kind: 'buff',
    color: COLORS.jade,
    accent: COLORS.bitterLime,
    mask: [
      '...#...',
      '..+#+..',
      '.#+++#.',
      '+++++++',
      '.#+++#.',
      '..+#+..',
      '...#...',
    ],
  },
  shield: {
    id: 'shield',
    label: 'Selubung',
    kind: 'buff',
    color: COLORS.mp,
    accent: COLORS.paper,
    mask: [
      '..###..',
      '.#+++#.',
      '#.#.#.#',
      '#..+..#',
      '#.#.#.#',
      '.#...#.',
      '..###..',
    ],
  },
  concord: {
    id: 'concord',
    label: 'Selaras',
    kind: 'internal',
    color: COLORS.goldBright,
    accent: COLORS.rose,
    mask: [
      '.#...+.',
      '.##.++.',
      '..#++..',
      '..###..',
      '.##.++.',
      '.#...+.',
      '.......',
    ],
  },
  chrono_guard: {
    id: 'chrono_guard',
    label: 'Tertutup',
    kind: 'internal',
    color: COLORS.plumMist,
    accent: COLORS.paper,
    mask: [
      '.#####.',
      '.#+++#.',
      '..###..',
      '...#...',
      '..###..',
      '.#+++#.',
      '.#####.',
    ],
  },
  aegis: {
    id: 'aegis',
    label: 'Perlindungan',
    kind: 'internal',
    color: COLORS.goldBright,
    accent: COLORS.jade,
    mask: [
      '#..#..#',
      '###+###',
      '.#####.',
      '.#####.',
      '..#+#..',
      '...#...',
      '.......',
    ],
  },
  defending: {
    id: 'defending',
    label: 'Bertahan',
    kind: 'buff',
    color: COLORS.mp,
    accent: COLORS.goldMuted,
    mask: [
      '.#####.',
      '##+++##',
      '#######',
      '.#####.',
      '..###..',
      '...#...',
      '.......',
    ],
  },
  counter: {
    id: 'counter',
    label: 'Tangkis',
    kind: 'buff',
    color: COLORS.goldBright,
    accent: COLORS.bitterLime,
    mask: [
      '.....##',
      '....##+',
      '...##..',
      '.#+#...',
      '.##....',
      '#.#....',
      '.......',
    ],
  },
};

export const REQUIRED_STATUS_IDS = [
  'poison', 'stun', 'spd_down', 'atk_down', 'def_down', 'acc_down',
  'atk_up', 'def_up', 'regen', 'shield', 'concord', 'chrono_guard', 'aegis',
] as const;

export function statusLabel(id: string): string {
  return STATUS_ICON_DEFS[id]?.label ?? id;
}

export function collectActorStatuses(actor: {
  statuses: readonly { id: string; turns: number }[];
  defending?: boolean;
  counter?: boolean;
}): VisibleStatus[] {
  const out: VisibleStatus[] = actor.statuses.map(s => ({ id: s.id, turns: s.turns }));
  if (actor.counter) out.push({ id: 'counter' });
  else if (actor.defending) out.push({ id: 'defending' });
  return out;
}

export function describeActorStatuses(actor: {
  statuses: readonly { id: string; turns: number }[];
  defending?: boolean;
  counter?: boolean;
}): string {
  const parts = actor.statuses.map(s => s.id === 'aegis' ? statusLabel(s.id) : `${statusLabel(s.id)} ${s.turns}`);
  if (actor.counter) parts.push(statusLabel('counter'));
  else if (actor.defending) parts.push(statusLabel('defending'));
  return parts.join(', ');
}
