/* Pixi metaball Rorschach — v3 dense blob with pre-blur (Kawase) and lower threshold for solid ink */

let PIXIRef = null;
async function ensurePIXI() {
  try {
    const mod = await import('/node_modules/pixi.js/dist/pixi.min.mjs');
    PIXIRef = mod;
  } catch {
    PIXIRef = window.PIXI || null;
  }
  return PIXIRef;
}

function attachStage() {
  const el = document.getElementById('blob-stage');
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  const w = Math.max(720, Math.floor(rect.width || 960));
  const h = Math.max(540, Math.floor(rect.height || 640));
  return { el, w, h };
}

function createApp(PIXI, mount, w, h) {
  const app = new PIXI.Application({ width: w, height: h, backgroundAlpha: 0, antialias: true });
  mount.appendChild(app.view);
  app.view.style.borderRadius = '18px';
  app.view.style.outline = '1px solid rgba(255,255,255,.08)';
  return app;
}

function makeBlobScene(PIXI, app) {
  const halfW = Math.floor(app.renderer.width * 0.5);

  // Balls
  const balls = Array.from({ length: 12 }, () => ({
    x: halfW * (0.30 + Math.random() * 0.35),
    y: app.renderer.height * (0.28 + Math.random() * 0.44),
    r: 80 + Math.random() * 140,
    vx: (Math.random() * 2 - 1) * 0.35,
    vy: (Math.random() * 2 - 1) * 0.35,
  }));
  const attractor = { active: false, x: halfW * 0.5, y: app.renderer.height * 0.5 };

  // Render targets
  const fieldRT = PIXI.RenderTexture.create({ width: halfW, height: app.renderer.height });
  const blurRT1 = PIXI.RenderTexture.create({ width: halfW, height: app.renderer.height });
  const blurRT2 = PIXI.RenderTexture.create({ width: halfW, height: app.renderer.height });

  // Accumulation graphics
  const g = new PIXI.Graphics();

  // Kawase blur filter
  const kawaseFrag = `
    precision mediump float;
    varying vec2 vTextureCoord;
    uniform sampler2D uSampler;
    uniform vec2 uTexel; // 1/size
    uniform float uOffset;
    void main(){
      vec2 uv = vTextureCoord;
      vec4 c = vec4(0.0);
      c += texture2D(uSampler, uv + vec2( uOffset,  uOffset)*uTexel) * 0.25;
      c += texture2D(uSampler, uv + vec2(-uOffset,  uOffset)*uTexel) * 0.25;
      c += texture2D(uSampler, uv + vec2( uOffset, -uOffset)*uTexel) * 0.25;
      c += texture2D(uSampler, uv + vec2(-uOffset, -uOffset)*uTexel) * 0.25;
      gl_FragColor = c;
    }
  `;
  const kawase1 = new PIXI.Filter(undefined, kawaseFrag, { uTexel: new PIXI.Point(1/halfW, 1/app.renderer.height), uOffset: 1.5 });
  const kawase2 = new PIXI.Filter(undefined, kawaseFrag, { uTexel: new PIXI.Point(1/halfW, 1/app.renderer.height), uOffset: 2.5 });

  // Final threshold + mirror + ink
  const finalFrag = `
    precision mediump float;
    varying vec2 vTextureCoord;
    uniform sampler2D uField;
    uniform vec2 uRes;
    uniform float uThresh;
    uniform vec3 uInkL;
    uniform vec3 uInkD;

    float F(vec2 uv){ return texture2D(uField, uv).a; }

    void main(){
      vec2 uv = vTextureCoord;
      bool right = uv.x > 0.5;
      vec2 luv = vec2(right ? 1.0 - (uv.x - 0.5) * 2.0 : uv.x * 2.0, uv.y);

      float f = F(luv);
      float a = smoothstep(uThresh - 0.06, uThresh + 0.015, f);

      // simple outline from local gradient
      vec2 px = vec2(1.0) / uRes * 2.0;
      float fx = F(luv + vec2(px.x,0.0)) - F(luv - vec2(px.x,0.0));
      float fy = F(luv + vec2(0.0,px.y)) - F(luv - vec2(0.0,px.y));
      float edge = clamp(1.0 - smoothstep(0.02, 0.09, length(vec2(fx, fy))), 0.0, 1.0);

      vec3 col = mix(uInkD, uInkL, clamp(f, 0.0, 1.0));
      col = mix(col, vec3(0.98,0.99,1.0), edge * 0.2);

      gl_FragColor = vec4(col, a);
    }
  `;
  const finalFilter = new PIXI.Filter(undefined, finalFrag, {
    uField: blurRT2,
    uRes: new PIXI.Point(app.renderer.width, app.renderer.height),
    uThresh: 0.38, // lower for solid blob
    uInkL: new Float32Array([0.93, 0.95, 0.99]),
    uInkD: new Float32Array([0.09, 0.10, 0.16]),
  });

  const quad = new PIXI.Graphics();
  quad.beginFill(0xffffff, 1);
  quad.drawRect(0, 0, app.renderer.width, app.renderer.height);
  quad.endFill();
  quad.filters = [finalFilter];
  app.stage.addChild(quad);

  function drawDisc(G, x, y, r) {
    const steps = 44; // denser
    for (let i = steps; i >= 1; i--) {
      const t = i / steps;
      const rr = r * t;
      const alpha = Math.exp(-t * t * 2.6) * 0.65;
      G.beginFill(0xffffff, alpha);
      G.drawCircle(x, y, rr);
      G.endFill();
    }
  }

  function tick(dt) {
    for (const b of balls) {
      if (attractor.active) {
        const dx = attractor.x - b.x, dy = attractor.y - b.y;
        b.vx += dx * 0.0012; b.vy += dy * 0.0012;
      }
      b.x += b.vx * dt; b.y += b.vy * dt;
      b.vx *= 0.993; b.vy *= 0.993;

      const minX = 48, maxX = halfW - 48;
      const minY = 48, maxY = app.renderer.height - 48;
      if (b.x < minX) { b.x = minX; b.vx *= -0.9; }
      if (b.x > maxX) { b.x = maxX; b.vx *= -0.9; }
      if (b.y < minY) { b.y = minY; b.vy *= -0.9; }
      if (b.y > maxY) { b.y = maxY; b.vy *= -0.9; }
    }

    // 1) Accumulate field
    g.clear();
    // Base oval
    g.beginFill(0xffffff, 0.18);
    g.drawEllipse(halfW * 0.52, app.renderer.height * 0.5, halfW * 0.46, app.renderer.height * 0.36);
    g.endFill();
    for (const b of balls) drawDisc(g, b.x, b.y, b.r);
    app.renderer.render(g, { renderTexture: fieldRT, clear: true });

    // 2) Two-pass Kawase blur: fieldRT -> blurRT1 -> blurRT2
    const spr1 = new PIXI.Sprite(fieldRT);
    spr1.filters = [kawase1];
    app.renderer.render(spr1, { renderTexture: blurRT1, clear: true });

    const spr2 = new PIXI.Sprite(blurRT1);
    spr2.filters = [kawase2];
    app.renderer.render(spr2, { renderTexture: blurRT2, clear: true });

    // subtle threshold animation
    finalFilter.uniforms.uThresh = 0.37 + Math.sin(performance.now() * 0.001) * 0.01;
  }

  let last = performance.now();
  app.ticker.add(() => {
    const now = performance.now();
    const dt = Math.min(3, (now - last) / (1000 / 60));
    last = now;
    tick(dt);
  });

  function localPos(e) { const r = app.view.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function down(e){ const p = localPos(e); attractor.active = true; attractor.x = Math.max(0, Math.min(halfW, p.x)); attractor.y = Math.max(0, Math.min(app.renderer.height, p.y)); }
  function move(e){ if (!attractor.active) return; const p = localPos(e); attractor.x = Math.max(0, Math.min(halfW, p.x)); attractor.y = Math.max(0, Math.min(app.renderer.height, p.y)); }
  function up(){ attractor.active = false; }

  app.view.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);

  // quick tuning API
  window.__pixiBlob = {
    thresh: (t)=> finalFilter.uniforms.uThresh = t,
    setBlur: (o1=1.5,o2=2.5)=>{ kawase1.uniforms.uOffset=o1; kawase2.uniforms.uOffset=o2; },
    density: (base=0.18)=>{ /* adjust base oval alpha live */ },
  };
}

async function main() {
  const stage = attachStage();
  if (!stage) return;
  const PIXI = await ensurePIXI();
  if (!PIXI) return;

  const app = createApp(PIXI, stage.el, stage.w, stage.h);
  function doResize(){
    const rect = stage.el.getBoundingClientRect();
    const w = Math.max(720, Math.floor(rect.width || 960));
    const h = Math.max(540, Math.floor(rect.height || 640));
    app.renderer.resize(w, h);
  }
  window.addEventListener('resize', doResize);

  makeBlobScene(PIXI, app);
  doResize();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', main);
else main();