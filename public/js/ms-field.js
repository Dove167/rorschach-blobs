// Metaball scalar field + simple physics

export function makeMetaballs(count, areaW, areaH) {
  const balls = [];
  for (let i = 0; i < count; i++) {
    balls.push({
      x: areaW * (0.3 + Math.random() * 0.4),
      y: areaH * (0.25 + Math.random() * 0.5),
      r: 40 + Math.random() * 90,
      vx: (Math.random() * 2 - 1) * 0.5,
      vy: (Math.random() * 2 - 1) * 0.5,
    });
  }
  return balls;
}

export function stepMetaballs(balls, dt, boundsW, boundsH, attractor) {
  for (const b of balls) {
    if (attractor.active) {
      const dx = attractor.x - b.x;
      const dy = attractor.y - b.y;
      b.vx += dx * 0.0012;
      b.vy += dy * 0.0012;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vx *= 0.995;
    b.vy *= 0.995;

    const pad = 10;
    if (b.x < pad) { b.x = pad; b.vx *= -0.9; }
    if (b.x > boundsW - pad) { b.x = boundsW - pad; b.vx *= -0.9; }
    if (b.y < pad) { b.y = pad; b.vy *= -0.9; }
    if (b.y > boundsH - pad) { b.y = boundsH - pad; b.vy *= -0.9; }
  }
}

export function sampleField(balls, px, py, epsilon = 1.0) {
  // Sum of metaball potentials: r^2 / (d^2 + eps)
  let f = 0;
  for (const b of balls) {
    const dx = px - b.x;
    const dy = py - b.y;
    f += (b.r * b.r) / (dx * dx + dy * dy + epsilon);
  }
  return f;
}