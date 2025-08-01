export type ColorStop = string;
export type Palette = {
  name: string;
  stops: ColorStop[];
  background?: string;
};

export const PALETTES: Record<string, Palette> = {
  cosmic: {
    name: 'Cosmic',
    stops: ['#7c9cff', '#ff80bf', '#7dffa7'],
    background: '#0f1226',
  },
  dusk: {
    name: 'Dusk',
    stops: ['#5D3FD3', '#FF6B6B', '#FFD93D'],
    background: '#0e0a1f',
  },
  lagoon: {
    name: 'Lagoon',
    stops: ['#2EE6D6', '#2E86AB', '#D64550'],
    background: '#06151a',
  },
  candy: {
    name: 'Candy',
    stops: ['#ff7eb6', '#ffe29a', '#a1ffb8'],
    background: '#1a0f1f',
  },
};

export function lerpColor(a: string, b: string, t: number): string {
  const ah = a.replace('#', '');
  const bh = b.replace('#', '');
  const ar = parseInt(ah.substring(0, 2), 16);
  const ag = parseInt(ah.substring(2, 4), 16);
  const ab = parseInt(ah.substring(4, 6), 16);
  const br = parseInt(bh.substring(0, 2), 16);
  const bg = parseInt(bh.substring(2, 4), 16);
  const bb = parseInt(bh.substring(4, 6), 16);
  const rr = Math.round(ar + (br - ar) * t);
  const rg = Math.round(ag + (bg - ag) * t);
  const rb = Math.round(ab + (bb - ab) * t);
  return `rgb(${rr}, ${rg}, ${rb})`;
}

export function gradient(stops: string[], t: number): string {
  if (stops.length === 0) return '#fff';
  if (stops.length === 1) return stops[0];
  const x = Math.max(0, Math.min(0.999999, t)) * (stops.length - 1);
  const i = Math.floor(x);
  const f = x - i;
  return lerpColor(stops[i], stops[i + 1], f);
}