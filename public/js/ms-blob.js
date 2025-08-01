/* Immediate visible inkblot without marching-squares; mirrored circles + drag deformation.
   Once confirmed visible, we can reintroduce MS contours. */

function setupCanvas() {
  const stage = document.querySelector('.stage');
  if (!stage) throw new Error('Missing .stage element');
  stage.style.position = 'relative';

  const prev = stage.querySelector('canvas.ms-blob');
  if (prev) prev.remove();

  const canvas = document.createElement('canvas');
  canvas.className = 'ms-blob';
  stage.appendChild(canvas);

  return canvas;
}

function resizeCanvas(canvas) {
  const parent = canvas.parentElement;
  const rect = parent.getBoundingClientRect();
  const cssW = Math.max(640, Math.floor(rect.width || 800));
  const cssH = Math.max(420, Math.floor(rect.height || 520));
  if (!parent.style.minHeight) parent.style.minHeight = cssH + 'px';

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(cssW * dpr);
  canvas.height = Math.floor(cssH * dpr);
  canvas.style.width = cssW + 'px';
  canvas.style.height = cssH + 'px';

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w: cssW, h: cssH, dpr };
}

function drawMirroredInk(ctx, W, H, discs) {
  ctx.clearRect(0, 0, W, H);

  // background vignette
  const g = ctx.createRadialGradient(W * 0.5, H * 0.4, 0, W * 0.5, H * 0.4, Math.hypot(W, H) * 0.8);
  g.addColorStop(0, 'rgba(255,255,255,0.03)');
  g.addColorStop(1, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = Math.max(6, Math.floor(Math.min(W, H) * 0.02));

  // left fill
  ctx.fillStyle = '#0b0d18';
  ctx.beginPath();
  for (const d of discs) {
    ctx.moveTo(d.x + d.r, d.y);
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
  }
  ctx.fill();

  // mirror to right
  ctx.translate(W, 0);
  ctx.scale(-1, 1);
  ctx.beginPath();
  for (const d of discs) {
    const mx = d.x; // because we mirrored canvas, same x draws mirrored
    ctx.moveTo(mx + d.r, d.y);
    ctx.arc(mx, d.y, d.r, 0, Math.PI * 2);
  }
  ctx.fill();

  ctx.restore();
}

function init() {
  const canvas = setupCanvas();
  let { ctx, w, h } = resizeCanvas(canvas);
  const halfW = Math.floor(w * 0.5);

  // Seeded discs: two big + many small on left half
  const random = ((seed)=>()=> (seed = (seed*1664525+1013904223)>>>0) / 2**32)(42);
  const discs = [];
  // two big anchors
  discs.push({ x: halfW * 0.55, y: h * 0.45, r: Math.min(halfW, h) * 0.28 });
  discs.push({ x: halfW * 0.40, y: h * 0.58, r: Math.min(halfW, h) * 0.20 });
  // sprinkle small ones
  for (let i = 0; i < 18; i++) {
    discs.push({
      x: halfW * (0.30 + random() * 0.35),
      y: h * (0.25 + random() * 0.5),
      r: Math.min(halfW, h) * (0.03 + random() * 0.06),
    });
  }

  drawMirroredInk(ctx, w, h, discs);

  // Drag deform: move nearest disc toward pointer (left half clamp)
  function local(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  let dragging = false;
  canvas.addEventListener('pointerdown', (e) => {
    const p = local(e);
    dragging = true;
    deform(p);
  });
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    deform(local(e));
  });
  window.addEventListener('pointerup', () => { dragging = false; });

  function deform(p) {
    const x = Math.min(halfW - 4, Math.max(4, p.x));
    const y = Math.min(h - 4, Math.max(4, p.y));
    // find nearest disc
    let best = 0, bestD = Infinity;
    for (let i = 0; i < discs.length; i++) {
      const d = Math.hypot(discs[i].x - x, discs[i].y - y);
      if (d < bestD) { bestD = d; best = i; }
    }
    // move nearest disc fractionally toward pointer
    const dref = discs[best];
    dref.x += (x - dref.x) * 0.35;
    dref.y += (y - dref.y) * 0.35;

    drawMirroredInk(ctx, w, h, discs);
  }

  // Resize
  window.addEventListener('resize', () => {
    const res = resizeCanvas(canvas);
    ctx = res.ctx; w = res.w; h = res.h;
    drawMirroredInk(ctx, w, h, discs);
  });

  // Expose minimal control
  window.__ink = {
    discs,
    redraw: () => drawMirroredInk(ctx, w, h, discs)
  };
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();