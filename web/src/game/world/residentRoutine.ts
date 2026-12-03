/**
 * R3d (F7): rutinitas warga. MURNI (tanpa Phaser): berjalan bolak-balik di rute pendek, berhenti di tiap titik,
 * menunggu bila pemain terlalu dekat (tidak pernah mendorong pemain), dan diam saat adegan cerita (busy).
 * View yang memakai ini memindahkan grafik warga + collision dinamis + kotak bicaranya.
 */
export type Pt = readonly [number, number];
export interface RouteDef { id: string; pts: readonly Pt[]; speed: number; pauseMs: number }

/** Rute warga Aveloria (Bab I–II) & Liora. Titik dipilih di jalan terbuka (diuji: semua segmen bisa dipijak). */
export const RESIDENT_ROUTES: Readonly<Record<string, readonly RouteDef[]>> = {
  aveloria: [
    { id: 'porter', pts: [[736, 1024], [872, 1024], [872, 1000], [736, 1000]], speed: 26, pauseMs: 1400 },
    { id: 'sweeper', pts: [[712, 720], [776, 720]], speed: 12, pauseMs: 900 },
    { id: 'guard', pts: [[752, 560], [704, 560], [704, 600], [752, 600]], speed: 22, pauseMs: 2200 },
  ],
  liora: [
    { id: 'guard', pts: [[420, 584], [420, 548]], speed: 18, pauseMs: 2600 },
  ],
};

export class RoutineWalker {
  x: number; y: number;
  private seg = 0; private dir = 1; private wait = 0;
  moving = false; facingLeft = false;
  /** R5b: arah jalan 4 arah untuk animasi atlas warga (sumbu dominan). */
  heading: 'left' | 'right' | 'up' | 'down' = 'down';
  constructor(readonly route: RouteDef) { this.x = route.pts[0]![0]; this.y = route.pts[0]![1]; }
  /** Maju `dtMs`. `blocked` = pemain dekat / adegan berlangsung → diam. */
  step(dtMs: number, blocked: boolean): void {
    this.moving = false;
    if (blocked || this.route.pts.length < 2) return;
    if (this.wait > 0) { this.wait -= dtMs; return; }
    const next = this.route.pts[this.seg + this.dir]!;
    const dx = next[0] - this.x, dy = next[1] - this.y, dist = Math.hypot(dx, dy);
    const stepLen = (this.route.speed * dtMs) / 1000;
    if (dist <= stepLen) {
      this.x = next[0]; this.y = next[1]; this.seg += this.dir; this.wait = this.route.pauseMs;
      if (this.seg === this.route.pts.length - 1 || this.seg === 0) this.dir = -this.dir as 1 | -1;
      return;
    }
    this.x += (dx / dist) * stepLen; this.y += (dy / dist) * stepLen;
    this.moving = true;
    if (Math.abs(dx) > 0.01) this.facingLeft = dx < 0;
    this.heading = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
  }
}
