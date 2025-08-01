// Marching Squares contour extraction for isovalue T
// Outputs a Path2D for the left-half blob.

import { sampleField } from '/public/js/ms-field.js';

// Edge interpolation between two points (x1,y1) and (x2,y2) with values v1,v2
function interp(x1, y1, x2, y2, v1, v2, T) {
  const t = (T - v1) / (v2 - v1 + 1e-8);
  return { x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t };
}

// Build a Path2D contour for the scalar field over [0..W/2, 0..H]
export function buildContourPath(balls, W, H, opts) {
  const halfW = Math.floor(W / 2);
  const grid = opts.grid || 6; // cell size in pixels
  const T = opts.threshold || 200; // isovalue threshold

  const cols = Math.floor(halfW / grid);
  const rows = Math.floor(H / grid);

  const values = new Array((cols + 1) * (rows + 1));

  // Pre-sample grid corners
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const x = i * grid + grid * 0.5; // center bias to avoid edges too sharp
      const y = j * grid + grid * 0.5;
      values[j * (cols + 1) + i] = sampleField(balls, x, y, 1.0);
    }
  }

  const path = new Path2D();

  // March each cell
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      // corners: bl, br, tr, tl (counter-clockwise)
      const x = i * grid;
      const y = j * grid;

      const vTL = values[j * (cols + 1) + i];
      const vTR = values[j * (cols + 1) + (i + 1)];
      const vBR = values[(j + 1) * (cols + 1) + (i + 1)];
      const vBL = values[(j + 1) * (cols + 1) + i];

      const idx =
        (vTL > T ? 8 : 0) |
        (vTR > T ? 4 : 0) |
        (vBR > T ? 2 : 0) |
        (vBL > T ? 1 : 0);

      if (idx === 0 || idx === 15) continue;

      // cell edges centers
      const xL = x; const xR = x + grid;
      const yT = y; const yB = y + grid;

      // Intersections per MS case table (simplified)
      const edges = [];

      // Left edge between TL(vTL) and BL(vBL)
      const eL = interp(xL, yT, xL, yB, vTL, vBL, T);
      // Right edge between TR(vTR) and BR(vBR)
      const eR = interp(xR, yT, xR, yB, vTR, vBR, T);
      // Top edge between TL(vTL) and TR(vTR)
      const eT = interp(xL, yT, xR, yT, vTL, vTR, T);
      // Bottom edge between BL(vBL) and BR(vBR)
      const eB = interp(xL, yB, xR, yB, vBL, vBR, T);

      // Handle cases (basic set covers most):
      switch (idx) {
        case 1: case 14: edges.push(eB, eL); break;
        case 2: case 13: edges.push(eR, eB); break;
        case 3: case 12: edges.push(eR, eL); break;
        case 4: case 11: edges.push(eT, eR); break;
        case 6: case 9:  edges.push(eT, eB); break;
        case 7: case 8:  edges.push(eT, eL); break;
        case 5:
          // saddle: draw two segments (T-junction); choose consistent diagonal
          edges.push(eT, eL, eR, eB);
          break;
        case 10:
          edges.push(eT, eR, eL, eB);
          break;
        default:
          // fallback: connect top->left
          edges.push(eT, eL);
      }

      for (let k = 0; k < edges.length; k += 2) {
        const a = edges[k];
        const b = edges[k + 1];
        if (!a || !b) continue;
        path.moveTo(a.x, a.y);
        path.lineTo(b.x, b.y);
      }
    }
  }

  return path;
}