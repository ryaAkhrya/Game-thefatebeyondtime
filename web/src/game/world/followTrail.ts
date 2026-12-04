/**
 * R3 (B6): jejak langkah untuk follower ala Pokémon/EarthBound. MURNI. Pemain meninggalkan titik tiap ≥2 px gerak;
 * follower ke-k berdiri di titik sejauh `spacing × (k+1)` di belakang kepala jejak, sehingga ia melangkah di jalur yang
 * sama (berbelok di tikungan yang sama), bukan meluncur lurus memotong sudut.
 */
export interface TrailPoint { x: number; y: number }

export class FollowTrail {
  private pts: TrailPoint[] = [];
  constructor(private readonly maxPoints = 240, private readonly minStep = 2) {}

  reset(x: number, y: number): void { this.pts = [{ x, y }]; }
  get length(): number { return this.pts.length; }

  /** Catat posisi kepala (pemain). Mengembalikan true bila titik baru ditambahkan. */
  push(x: number, y: number): boolean {
    const head = this.pts[0];
    if (!head) { this.pts = [{ x, y }]; return true; }
    if (Math.hypot(x - head.x, y - head.y) < this.minStep) return false;
    this.pts.unshift({ x, y });
    if (this.pts.length > this.maxPoints) this.pts.length = this.maxPoints;
    return true;
  }

  /** Titik di jejak sejauh `dist` px dari kepala (interpolasi linear); ujung jejak bila jejak lebih pendek. */
  sample(dist: number): TrailPoint {
    if (!this.pts.length) return { x: 0, y: 0 };
    let left = dist;
    for (let i = 0; i + 1 < this.pts.length; i++) {
      const a = this.pts[i]!, b = this.pts[i + 1]!;
      const seg = Math.hypot(b.x - a.x, b.y - a.y);
      if (seg >= left) { const t = seg > 0 ? left / seg : 0; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; }
      left -= seg;
    }
    return { ...this.pts[this.pts.length - 1]! };
  }
}

/**
 * R6: jarak minimum follower–pemain. Saat pemain berbalik arah (maju ke peti lalu mundur), titik jejak `spacing` px di
 * belakang bisa jatuh di tubuh pemain sehingga sprite menumpuk. Follower tidak pernah diarahkan ke dalam `minGap`; bila sasaran
 * jejak terlalu dekat, ia terdorong ke tepi lingkar itu di sisinya sendiri.
 */
export const FOLLOW_MIN_GAP = 14;
export function keepGap(cur: TrailPoint, target: TrailPoint, player: TrailPoint, minGap = FOLLOW_MIN_GAP): TrailPoint {
  const dT = Math.hypot(target.x - player.x, target.y - player.y);
  if (dT >= minGap) return target;
  // terlalu dekat: follower terdorong ke tepi lingkar minGap di sisi tempat ia berdiri (pemain yang berbalik "mendorongnya")
  let dx = cur.x - player.x, dy = cur.y - player.y, d = Math.hypot(dx, dy);
  if (d < 0.01) { dx = target.x - player.x; dy = target.y - player.y; d = Math.hypot(dx, dy); }
  if (d < 0.01) { dx = 0; dy = 1; d = 1; }
  return { x: player.x + (dx / d) * minGap, y: player.y + (dy / d) * minGap };
}

export type Facing4 = 'up' | 'down' | 'left' | 'right';
/** Arah hadap dari vektor gerak (sumbu dominan). */
export function facingFrom(dx: number, dy: number, fallback: Facing4): Facing4 {
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return fallback;
  return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
}
