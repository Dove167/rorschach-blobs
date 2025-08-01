import { Palette, gradient } from './palette';

// Vector utils
type Vec2 = { x: number; y: number };
const v = (x = 0, y = 0): Vec2 => ({ x, y });
const add = (a: Vec2, b: Vec2) => v(a.x + b.x, a.y + b.y);
const sub = (a: Vec2, b: Vec2) => v(a.x - b.x, a.y - b.y);
const mul = (a: Vec2, s: number) => v(a.x * s, a.y * s);
const len = (a: Vec2) => Math.hypot(a.x, a.y);
const norm = (a: Vec2) => {
  const l = len(a) || 1;
  return v(a.x / l, a.y / l);
};
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

// Simple pseudo noise based on smoothly blended hash
function hash(n: number) {
  const x = Math.sin(n) * 43758.5453123;
  return x - Math.floor(x);
}
function noise1(x: number) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return (1 - u) * hash(i) + u * hash(i + 1);
}
function noise2(x: number, y: number) {
  return noise1(x + noise1(y * 57.0) * 19.0);
}

export type RorschachOptions = {
  palette: Palette;
  symmetry?: 'vertical' | 'horizontal' | 'quad';
  seed?: number;
  dragInfluence?: number; // 0..1
  jitter?: number; // 0..1 additional noise
  stroke?: boolean;
  background?: string | null;
};

const DEFAULTS: Required<Omit<RorschachOptions, 'palette'>> = {
  symmetry: 'vertical',
  seed: 1337,
  dragInfluence: 0.7,
  jitter: 0.4,
  stroke: false,
  background: null,
};

type Pointer = {
  id: number;
  pos: Vec2;
  last: Vec2;
  down: boolean;
  strength: number;
};

export class Rorschach {
  private ctx: CanvasRenderingContext2D;
  private width = 0;
  private height = 0;
  private dpr = 1;

  private opts: RorschachOptions;
  private running = false;
  private raf = 0;

  private t = 0;
  private seed = 0;

  private pointers: Map<number, Pointer> = new Map();
  private mouseDown = false;

  constructor(
    private canvas: HTMLCanvasElement,
    opts: RorschachOptions
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context not available');
    this.ctx = ctx;
    this.opts = { ...DEFAULTS, ...opts };
    this.seed = (this.opts.seed ?? 1337) | 0;

    this.bindInput();
  }

  setPalette(palette: Palette) {
    this.opts.palette = palette;
  }

  setDPR(dpr: number) {
    this.dpr = dpr;
    // redraw next frame
  }

  setSymmetry(sym: RorschachOptions['symmetry']) {
    if (sym) this.opts.symmetry = sym;
  }

  setBackground(bg: string | null) {
    this.opts.background = bg;
  }

  resize(w: number, h: number) {
    this.width = Math.floor(w);
    this.height = Math.floor(h);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.loop();
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  private loop = () => {
    if (!this.running) return;
    this.t += 0.016; // ~60fps phase
    this.draw();
    this.raf = requestAnimationFrame(this.loop);
  };

  private bindInput() {
    const toLocal = (clientX: number, clientY: number): Vec2 => {
      const rect = this.canvas.getBoundingClientRect();
      const x = (clientX - rect.left) * this.dpr;
      const y = (clientY - rect.top) * this.dpr;
      return v(x, y);
    };

    const onDown = (id: number, x: number, y: number) => {
      const p: Pointer = { id, pos: v(x, y), last: v(x, y), down: true, strength: 1 };
      this.pointers.set(id, p);
      this.mouseDown = true;
    };
    const onMove = (id: number, x: number, y: number) => {
      const p = this.pointers.get(id);
      if (p) {
        p.last = p.pos;
        p.pos = v(x, y);
        p.strength = clamp(len(sub(p.pos, p.last)) / 12, 0, 1);
      }
    };
    const onUp = (id: number) => {
      const p = this.pointers.get(id);
      if (p) p.down = false;
      this.pointers.delete(id);
      this.mouseDown = false;
    };

    // Mouse
    this.canvas.addEventListener('mousedown', (e) => {
      const p = toLocal(e.clientX, e.clientY);
      onDown(1, p.x, p.y);
    });
    window.addEventListener('mousemove', (e) => {
      const p = toLocal(e.clientX, e.clientY);
      onMove(1, p.x, p.y);
    });
    window.addEventListener('mouseup', () => onUp(1));

    // Touch
    this.canvas.addEventListener('touchstart', (e) => {
      for (const t of Array.from(e.changedTouches)) {
        const p = toLocal(t.clientX, t.clientY);
        onDown(t.identifier, p.x, p.y);
      }
      e.preventDefault();
    }, { passive: false });

    this.canvas.addEventListener('touchmove', (e) => {
      for (const t of Array.from(e.changedTouches)) {
        const p = toLocal(t.clientX, t.clientY);
        onMove(t.identifier, p.x, p.y);
      }
      e.preventDefault();
    }, { passive: false });

    window.addEventListener('touchend', (e) => {
      for (const t of Array.from(e.changedTouches)) onUp(t.identifier);
    });
    window.addEventListener('touchcancel', (e) => {
      for (const t of Array.from(e.changedTouches)) onUp(t.identifier);
    });
  }

  private drawBackground() {
    const { ctx, width: W, height: H } = this;
    const bg = this.opts.background ?? null;
    if (bg) {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
    } else {
      // subtle vignette
      const g = ctx.createRadialGradient(W * 0.8, H * -0.1, 0, W * 0.8, H * -0.1, Math.hypot(W, H));
      g.addColorStop(0, 'rgba(255,255,255,0.02)');
      g.addColorStop(1, 'rgba(0,0,0,0.08)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
  }

  private sampleField(p: Vec2): { color: string; alpha: number } {
    // compute layered noise field influenced by pointers
    const nx = (p.x + this.seed * 17) * 0.002;
    const ny = (p.y + this.seed * 31) * 0.002;

    const base = noise2(nx + this.t * 0.15, ny - this.t * 0.11);
    const detail = noise2(nx * 2.3 - this.t * 0.3, ny * 2.1 + this.t * 0.28);

    // pointer influence
    let influence = 0;
    for (const ptr of this.pointers.values()) {
      const d = len(sub(p, ptr.pos));
      const effect = Math.exp(-d * 0.01) * ptr.strength * (this.opts.dragInfluence ?? 0.7);
      influence += effect;
    }
    influence = clamp(influence, 0, 1);

    const mix = clamp(base * 0.65 + detail * 0.35 + influence * (this.opts.jitter ?? 0.4), 0, 1);

    // color from palette stops
    const c = gradient(this.opts.palette.stops, mix);
    const alpha = 0.75 * (0.25 + mix * 0.75);
    return { color: c, alpha };
  }

  private paintHalf() {
    const { ctx, width: W, height: H } = this;

    const STEP = Math.max(1, Math.floor(Math.min(W, H) / 200));
    ctx.globalCompositeOperation = 'lighter';

    for (let y = 0; y < H; y += STEP) {
      for (let x = 0; x < Math.floor(W / 2); x += STEP) {
        const { color, alpha } = this.sampleField(v(x + 0.5 * STEP, y + 0.5 * STEP));
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha * 0.08;
        ctx.fillRect(x, y, STEP, STEP);
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  private mirror() {
    const { ctx, width: W, height: H } = this;
    const half = Math.floor(W / 2);
    const sym = this.opts.symmetry ?? 'vertical';

    if (sym === 'vertical' || sym === 'quad') {
      const img = ctx.getImageData(0, 0, half, H);
      // draw mirrored to right side
      ctx.save();
      ctx.translate(W, 0);
      ctx.scale(-1, 1);
      ctx.putImageData(img, 0, 0);
      ctx.restore();
    }
    if (sym === 'horizontal' || sym === 'quad') {
      const img = ctx.getImageData(0, 0, W, Math.floor(H / 2));
      ctx.save();
      ctx.translate(0, H);
      ctx.scale(1, -1);
      ctx.putImageData(img, 0, 0);
      ctx.restore();
    }
  }

  private draw() {
    const { ctx, width: W, height: H } = this;
    if (W === 0 || H === 0) return;

    ctx.save();
    this.drawBackground();
    this.paintHalf();
    this.mirror();
    ctx.restore();

    // decay pointer strengths
    for (const p of this.pointers.values()) {
      p.strength *= 0.9;
      if (p.strength < 0.01) p.strength = 0;
    }
  }
}