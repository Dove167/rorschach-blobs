import { Rorschach } from './rorschach';
import { PALETTES } from './palette';

export function createUI(host: HTMLElement, engine: Rorschach) {
  host.innerHTML = '';

  const panel = document.createElement('div');
  panel.className = 'panel';
  Object.assign(panel.style, {
    position: 'fixed',
    right: '16px',
    top: '16px',
    background: 'rgba(0,0,0,0.35)',
    border: '1px solid rgba(255,255,255,0.15)',
    backdropFilter: 'blur(8px)',
    color: '#e9ecff',
    padding: '10px 12px',
    borderRadius: '12px',
    font: '13px/1.3 system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, Cantarell, Helvetica Neue, Arial, sans-serif',
    zIndex: 20,
    boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
    minWidth: '220px'
  });

  const title = document.createElement('div');
  title.textContent = 'Rorschach Controls';
  Object.assign(title.style, { fontWeight: '600', marginBottom: '8px', letterSpacing: '0.3px' });
  panel.appendChild(title);

  // Palette selector
  panel.appendChild(labelRow('Palette', (row) => {
    const select = document.createElement('select');
    for (const key of Object.keys(PALETTES)) {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = PALETTES[key].name;
      row.appendChild(select);
      select.appendChild(opt);
    }
    select.value = 'cosmic';
    select.addEventListener('change', () => {
      engine.setPalette(PALETTES[select.value]);
    });
    row.appendChild(select);
  }));

  // Symmetry
  panel.appendChild(labelRow('Symmetry', (row) => {
    const select = document.createElement('select');
    ['vertical', 'horizontal', 'quad'].forEach((v) => {
      const opt = document.createElement('option');
      opt.value = v;
      opt.textContent = v;
      select.appendChild(opt);
    });
    select.value = 'vertical';
    select.addEventListener('change', () => engine.setSymmetry(select.value as any));
    row.appendChild(select);
  }));

  // Background toggle
  panel.appendChild(labelRow('Background', (row) => {
    const select = document.createElement('select');
    ['auto', 'palette', 'none'].forEach((v) => {
      const opt = document.createElement('option');
      opt.value = v;
      opt.textContent = v;
      select.appendChild(opt);
    });
    select.value = 'auto';
    select.addEventListener('change', () => {
      if (select.value === 'palette') {
        const key = (document.querySelector('.panel select') as HTMLSelectElement)?.value || 'cosmic';
        engine.setBackground(PALETTES[key].background || '#0f1226');
      } else if (select.value === 'none') {
        engine.setBackground('#00000000');
      } else {
        engine.setBackground(null);
      }
    });
    row.appendChild(select);
  }));

  // Drag influence
  panel.appendChild(sliderRow('Drag influence', 0, 1, 0.01, 0.7, (val) => {
    // @ts-ignore internal option
    (engine as any).opts.dragInfluence = val;
  }));

  // Jitter
  panel.appendChild(sliderRow('Jitter', 0, 1, 0.01, 0.4, (val) => {
    // @ts-ignore internal option
    (engine as any).opts.jitter = val;
  }));

  // Buttons
  const buttons = document.createElement('div');
  Object.assign(buttons.style, { display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap' });

  const pauseBtn = button('Pause', () => {
    // @ts-ignore private
    if ((engine as any).running) {
      engine.stop();
      pauseBtn.textContent = 'Resume';
    } else {
      engine.start();
      pauseBtn.textContent = 'Pause';
    }
  });
  const clearBtn = button('Clear', () => {
    const c = (engine as any).canvas as HTMLCanvasElement;
    const ctx = (engine as any).ctx as CanvasRenderingContext2D;
    ctx.clearRect(0, 0, c.width, c.height);
  });

  buttons.appendChild(pauseBtn);
  buttons.appendChild(clearBtn);
  panel.appendChild(buttons);

  host.appendChild(panel);
}

function labelRow(label: string, attach: (row: HTMLElement) => void) {
  const row = document.createElement('div');
  Object.assign(row.style, { display: 'grid', gridTemplateColumns: '1fr auto', gap: '8px', alignItems: 'center', margin: '6px 0' });

  const l = document.createElement('label');
  l.textContent = label;
  Object.assign(l.style, { opacity: 0.9 });
  row.appendChild(l);

  const right = document.createElement('div');
  row.appendChild(right);
  attach(right);
  return row;
}

function sliderRow(label: string, min: number, max: number, step: number, value: number, onChange: (v: number) => void) {
  const row = document.createElement('div');
  Object.assign(row.style, { display: 'grid', gridTemplateColumns: '1fr auto', gap: '8px', alignItems: 'center', margin: '6px 0' });

  const l = document.createElement('label');
  l.textContent = label;
  Object.assign(l.style, { opacity: 0.9 });
  row.appendChild(l);

  const input = document.createElement('input');
  input.type = 'range';
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.value = String(value);
  input.addEventListener('input', () => onChange(Number(input.value)));
  row.appendChild(input);

  return row;
}

function button(text: string, onClick: () => void) {
  const b = document.createElement('button');
  b.textContent = text;
  Object.assign(b.style, {
    background: 'rgba(255,255,255,0.06)',
    color: '#e9ecff',
    border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: '999px',
    padding: '6px 12px',
    cursor: 'pointer'
  });
  b.addEventListener('click', onClick);
  b.addEventListener('pointerdown', (e) => e.stopPropagation());
  return b;
}