// rorschach.js (plain JS)

import { gradient } from '/public/js/palette.js';

// vector helpers
const v = (x = 0, y = 0) => ({ x, y });
const sub = (a, b) => v(a.x - b.x, a.y - b.y);
const len = (a) => Math.hypot(a.x, a.y);
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

// noise (same as before)
function hash(n) { const x = Math.sin(n) * 43758.5453123; return x - Math.floor(x); }
function noise1(x) { const i = Math.floor(x), f = x - i, u = f*f*(3-2*f); return (1-u)*hash(i)+u*hash(i+1); }
function noise2(x, y) { return noise1(x + noise1(y * 57.0) * 19.0); }

export class Rorschach {
  constructor(canvas, opts) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context not available');
    this.canvas = canvas;
    this.ctx = ctx;
    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    const DEFAULTS = {
      symmetry: 'vertical',
      seed: 1337,
      dragInfluence: 0.7,
      jitter: 0.4,
      background: null,
    };
    this.opts = Object.assign({}, DEFAULTS, opts || {});
    this.seed = (this.opts.seed || 1337) | 0;

    this.running = false;
    this.raf = 0;
    this.t = 0;

    this.pointers = new Map();
    this.bindInput();
  }

  // API
  setPalette(palette) { this.opts.palette = palette; }
  setDPR(dpr) { this.dpr = dpr; }
  setSymmetry(sym) { if (sym) this.opts.symmetry = sym; }
  setBackground(bg) { this.opts.background = bg; }
  resize(w, h) { this.width = Math.floor(w); this.height = Math.floor(h); }
  start() { if (!this.running) { this.running = true; this.loop(); } }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }

  loop = () => {
    if (!this.running) return;
    this.t += 0.016;
    this.draw();
    this.raf = requestAnimationFrame(this.loop);
  };

  // Input
  bindInput() {
    const toLocal = (clientX, clientY) => {
      const rect = this.canvas.getBoundingClientRect();
      return v((clientX - rect.left) * this.dpr, (clientY - rect.top) * this.dpr);
    };
    const onDown = (id, x, y) => { this.pointers.set(id, { id, pos: v(x,y), last: v(x,y), strength: 1 }); };
    const onMove = (id, x, y) => {
      const p = this.pointers.get(id); if (!p) return;
      p.last = p.pos; p.pos = v(x,y);
      p.strength = clamp(len(sub(p.pos, p.last)) / 12, 0, 1);
    };
    const onUp = (id) => { this.pointers.delete(id); };

    this.canvas.addEventListener('mousedown', (e) => { const p = toLocal(e.clientX,e.clientY); onDown(1,p.x,p.y); });
    window.addEventListener('mousemove', (e) => { const p = toLocal(e.clientX,e.clientY); onMove(1,p.x,p.y); });
    window.addEventListener('mouseup', () => onUp(1));

    this.canvas.addEventListener('touchstart', (e) => {
      for (const t of Array.from(e.changedTouches)) { const p = toLocal(t.clientX,t.clientY); onDown(t.identifier,p.x,p.y); }
      e.preventDefault();
    }, { passive:false });
    this.canvas.addEventListener('touchmove', (e) => {
      for (const t of Array.from(e.changedTouches)) { const p = toLocal(t.clientX,t.clientY); onMove(t.identifier,p.x,p.y); }
      e.preventDefault();
    }, { passive:false });
    window.addEventListener('touchend', (e) => { for (const t of Array.from(e.changedTouches)) onUp(t.identifier); });
    window.addEventListener('touchcancel', (e) => { for (const t of Array.from(e.changedTouches)) onUp(t.identifier); });
  }

  // New: soft radial alpha mask to avoid hard rectangular edges
  radialMask(x, y, W, H) {
    const cx = W * 0.5, cy = H * 0.5;
    const dx = (x - cx) / (W * 0.55);
    const dy = (y - cy) / (H * 0.55);
    const d = Math.hypot(dx, dy); // 0..~1 at edges
    const edge = clamp(1 - (d - 0.7) * 3.0, 0, 1); // soft fade after ~70% radius
    return edge * edge; // smoother falloff
  }

  sampleField(px, py) {
    // scaled coordinates for richer detail
    const scale = 0.0022;
    const nx = (px + this.seed * 17) * scale;
    const ny = (py + this.seed * 31) * scale;

    const base = noise2(nx + this.t * 0.18, ny - this.t * 0.14);
    const detail = noise2(nx * 2.4 - this.t * 0.32, ny * 2.2 + this.t * 0.27);

    // pointer influence (suction)
    let influence = 0;
    for (const ptr of this.pointers.values()) {
      const dx = px - ptr.pos.x, dy = py - ptr.pos.y;
      const d = Math.hypot(dx, dy);
      const eff = Math.exp(-d * 0.012) * ptr.strength * (this.opts.dragInfluence || 0.7);
      influence += eff;
    }
    influence = clamp(influence, 0, 1);

    // mix + jitter
    const mix = clamp(base * 0.6 + detail * 0.4 + influence * (this.opts.jitter || 0.4), 0, 1);

    // palette color
    const c = gradient(this.opts.palette.stops, mix);
    // alpha driven by mix and radial mask to avoid square look
    const alphaCore = 0.75 * (0.25 + mix * 0.75);
    return { color: c, alphaCore };
  }

  paintHalf() {
    const ctx = this.ctx;
    const W = this.width, H = this.height;

    // Use smaller step for denser, organic look
    const STEP = Math.max(1, Math.floor(Math.min(W, H) / 300));
    ctx.globalCompositeOperation = 'lighter';

    for (let y = 0; y < H; y += STEP) {
      for (let x = 0; x < Math.floor(W / 2); x += STEP) {
        const { color, alphaCore } = this.sampleField(x + 0.5 * STEP, y + 0.5 * STEP);
        const mask = this.radialMask(x, y, W, H);
        const alpha = alphaCore * mask * 0.25; // softer per-cell
        if (alpha <= 0.001) continue;
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha;
        ctx.fillRect(x, y, STEP, STEP);
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  mirror() {
    const ctx = this.ctx;
    const W = this.width, H = this.height;
    const half = Math.floor(W / 2);
    const sym = this.opts.symmetry || 'vertical';

    if (sym === 'vertical' || sym === 'quad') {
      const img = ctx.getImageData(0, 0, half, H);
      ctx.save(); ctx.translate(W, 0); ctx.scale(-1, 1); ctx.putImageData(img, 0, 0); ctx.restore();
    }
    if (sym === 'horizontal' || sym === 'quad') {
      const img = ctx.getImageData(0, 0, W, Math.floor(H / 2));
      ctx.save(); ctx.translate(0, H); ctx.scale(1, -1); ctx.putImageData(img, 0, 0); ctx.restore();
    }
  }

  draw() {
    const ctx = this.ctx;
    const W = this.width, H = this.height;
    if (W === 0 || H === 0) return;

    // background
    if (this.opts.background) {
      ctx.fillStyle = this.opts.background;
      ctx.fillRect(0, 0, W, H);
    } else {
      // subtle vignette
      const g = ctx.createRadialGradient(W * 0.5, H * 0.4, 0, W * 0.5, H * 0.4, Math.hypot(W, H) * 0.8);
      g.addColorStop(0, 'rgba(255,255,255,0.03)');
      g.addColorStop(1, 'rgba(0,0,0,0.12)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    this.paintHalf();
    this.mirror();

    // decay pointer strengths
    for (const p of this.pointers.values()) {
      p.strength *= 0.9;
      if (p.strength < 0.01) p.strength = 0;
    }
  }
}