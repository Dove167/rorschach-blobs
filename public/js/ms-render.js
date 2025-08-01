// Canvas2D renderer for marching squares blob + Rorschach mirror

export function renderBlob(ctx, pathLeft, W, H, opts) {
  const ink = opts.ink || '#e9ecff';
  const shadow = opts.shadow || 'rgba(0,0,0,0.35)';
  const bg = opts.background || null;

  ctx.clearRect(0, 0, W, H);

  if (bg) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
  } else {
    // subtle vignette
    const g = ctx.createRadialGradient(W * 0.5, H * 0.4, 0, W * 0.5, H * 0.4, Math.hypot(W, H) * 0.8);
    g.addColorStop(0, 'rgba(255,255,255,0.03)');
    g.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  ctx.save();
  // Soft shadow under blob
  ctx.shadowColor = shadow;
  ctx.shadowBlur = Math.max(6, Math.floor(Math.min(W, H) * 0.02));
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;

  // Left fill
  ctx.fillStyle = ink;
  ctx.fill(pathLeft);

  // Mirror to right
  ctx.translate(W, 0);
  ctx.scale(-1, 1);
  ctx.fill(pathLeft);

  ctx.restore();

  // Optional outline
  if (opts.outline) {
    ctx.strokeStyle = opts.outline;
    ctx.lineWidth = 2;
    ctx.stroke(pathLeft);
    ctx.save();
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
    ctx.stroke(pathLeft);
    ctx.restore();
  }
}