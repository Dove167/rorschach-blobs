// Plain JS version to ensure it works now without TS client runtime.
// This file mirrors the TypeScript logic with minimal differences.

import { PALETTES } from '/public/js/palette.js';
import { Rorschach } from '/public/js/rorschach.js';
import { createUI } from '/public/js/ui.js';

function safeAppend(parentSel, child) {
  const parent = document.querySelector(parentSel);
  if (!parent) throw new Error(`Missing parent ${parentSel}`);
  parent.appendChild(child);
  return child;
}

function init() {
  console.log('[boot-js] init');

  // Insert canvas container into .stage
  const container = safeAppend(
    '.stage',
    Object.assign(document.createElement('div'), { className: 'stage-canvas' })
  );

  // Create canvas
  const canvas = Object.assign(document.createElement('canvas'), { className: 'rorschach-canvas' });
  container.appendChild(canvas);

  // Create Rorschach engine
  const initialPalette = PALETTES.cosmic;
  const engine = new Rorschach(canvas, { palette: initialPalette });

  // Build UI under <main>
  const uiHost = safeAppend('main', Object.assign(document.createElement('div'), { className: 'ui' }));
  createUI(uiHost, engine);

  // Handle resize
  const resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = container.getBoundingClientRect();
    const w = Math.max(320, rect.width);
    const h = Math.max(400, rect.height);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    engine.setDPR(dpr);
    if (typeof engine.resize === 'function') engine.resize(canvas.width, canvas.height);
  };
  window.addEventListener('resize', resize);
  resize();

  // Start
  engine.start();
  console.log('[boot-js] started');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}