// Makes a cut-metal pendant one solid piece. A name cut from a metal sheet falls apart wherever letters
// don't touch (Arabic ا د ذ ر ز و never join the next letter, and dots float above or below their letter).
// We rasterize the 2D outline, find the separate pieces, and join each one to the rest with a thin bar
// across the shortest gap, the way a jeweller would. Pure geometry: runs in the browser and in Node.
import { Shape } from "three";
import { emptyBounds, growBounds, type Bounds } from "./text-shaping";

export const RASTER_PX_PER_CM = 100; // 0.1 mm per pixel

interface Grid {
  data: Uint8Array; // 1 = metal
  w: number;
  h: number;
  x0: number; // cm at pixel column 0
  y0: number; // cm at pixel row 0
  res: number; // px per cm
}

type Ring = { x: number; y: number }[];

function shapeRings(shape: Shape, divisions = 8): Ring[] {
  const { shape: outer, holes } = shape.extractPoints(divisions);
  return [outer, ...holes];
}

function ringsBounds(rings: Ring[][], pad: number): Bounds {
  const b = emptyBounds();
  for (const shape of rings) for (const ring of shape) for (const p of ring) growBounds(b, p.x, p.y);
  return { minX: b.minX - pad, maxX: b.maxX + pad, minY: b.minY - pad, maxY: b.maxY + pad };
}

// Even-odd scanline fill of each shape (outer contour + its holes), OR-ed together so overlapping letters merge
function rasterize(shapes: Shape[], res = RASTER_PX_PER_CM): Grid {
  const rings = shapes.map((s) => shapeRings(s));
  const b = ringsBounds(rings, 3 / res);
  const w = Math.max(1, Math.ceil((b.maxX - b.minX) * res));
  const h = Math.max(1, Math.ceil((b.maxY - b.minY) * res));
  const grid: Grid = { data: new Uint8Array(w * h), w, h, x0: b.minX, y0: b.minY, res };
  for (const shape of rings) fillRings(grid, shape);
  return grid;
}

function fillRings(grid: Grid, rings: Ring[]) {
  const { w, h, x0, y0, res, data } = grid;
  const xs: number[] = [];
  for (let row = 0; row < h; row++) {
    const y = y0 + (row + 0.5) / res;
    xs.length = 0;
    for (const ring of rings) {
      for (let i = 0, n = ring.length; i < n; i++) {
        const a = ring[i];
        const c = ring[(i + 1) % n];
        if (a.y <= y !== c.y <= y) xs.push(a.x + ((y - a.y) / (c.y - a.y)) * (c.x - a.x));
      }
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const from = Math.max(0, Math.ceil((xs[k] - x0) * res - 0.5));
      const to = Math.min(w - 1, Math.floor((xs[k + 1] - x0) * res - 0.5));
      for (let col = from; col <= to; col++) data[row * w + col] = 1;
    }
  }
}

const NEIGHBORS = [-1, 0, 1, 0, 0, -1, 0, 1, -1, -1, 1, 1, -1, 1, 1, -1];

// Connected pieces (8-connectivity). Returns a label per pixel (0 = empty) and each piece's pixel count.
function labelPieces(grid: Grid): { labels: Int32Array; sizes: number[] } {
  const { data, w, h } = grid;
  const labels = new Int32Array(w * h);
  const sizes = [0];
  const stack: number[] = [];
  for (let start = 0; start < data.length; start++) {
    if (!data[start] || labels[start]) continue;
    const id = sizes.length;
    let size = 0;
    labels[start] = id;
    stack.push(start);
    while (stack.length) {
      const i = stack.pop()!;
      size++;
      const x = i % w;
      const y = (i / w) | 0;
      for (let k = 0; k < 16; k += 2) {
        const nx = x + NEIGHBORS[k];
        const ny = y + NEIGHBORS[k + 1];
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (data[j] && !labels[j]) {
          labels[j] = id;
          stack.push(j);
        }
      }
    }
    sizes.push(size);
  }
  return { labels, sizes };
}

export function countPieces(shapes: Shape[], res = RASTER_PX_PER_CM): number {
  return labelPieces(rasterize(shapes, res)).sizes.length - 1;
}

// A bar of `width` cm from a to b (both ends pushed `overlap` cm into the metal so it fuses with it)
export function barShape(ax: number, ay: number, bx: number, by: number, width: number, overlap = width): Shape {
  const len = Math.hypot(bx - ax, by - ay) || 1e-6;
  const ux = (bx - ax) / len;
  const uy = (by - ay) / len;
  const sx = ax - ux * overlap;
  const sy = ay - uy * overlap;
  const ex = bx + ux * overlap;
  const ey = by + uy * overlap;
  const nx = (-uy * width) / 2;
  const ny = (ux * width) / 2;
  const s = new Shape();
  s.moveTo(sx + nx, sy + ny);
  s.lineTo(ex + nx, ey + ny);
  s.lineTo(ex - nx, ey - ny);
  s.lineTo(sx - nx, sy - ny);
  s.closePath();
  return s;
}

export interface BridgeResult {
  bridges: Shape[];
  piecesBefore: number;
  piecesAfter: number;
}

// Joins every separate piece to the largest one, nearest gap first. `width` is the bridge thickness in cm.
export function bridgePieces(shapes: Shape[], { width = 0.07, res = RASTER_PX_PER_CM } = {}): BridgeResult {
  const grid = rasterize(shapes, res);
  const { labels, sizes } = labelPieces(grid);
  const piecesBefore = sizes.length - 1;
  if (piecesBefore <= 1) return { bridges: [], piecesBefore, piecesAfter: piecesBefore };

  const { w, h } = grid;
  // Pieces already joined to the main body
  let main = 1;
  for (let id = 2; id < sizes.length; id++) if (sizes[id] > sizes[main]) main = id;
  const joined = new Uint8Array(sizes.length);
  joined[main] = 1;
  const bridges: Shape[] = [];
  const toCm = (i: number) => ({ x: grid.x0 + ((i % w) + 0.5) / res, y: grid.y0 + (((i / w) | 0) + 0.5) / res });

  const origin = new Int32Array(w * h);
  const queue = new Int32Array(w * h);
  for (let joinedCount = 1; joinedCount < piecesBefore; joinedCount++) {
    // Breadth-first search outward from the joined metal through empty space; the first other piece reached is the nearest
    origin.fill(-1);
    let head = 0;
    let tail = 0;
    for (let i = 0; i < labels.length; i++) {
      if (labels[i] && joined[labels[i]]) {
        origin[i] = i;
        queue[tail++] = i;
      }
    }
    let hit = -1;
    let from = -1;
    search: while (head < tail) {
      const i = queue[head++];
      const x = i % w;
      const y = (i / w) | 0;
      for (let k = 0; k < 16; k += 2) {
        const nx = x + NEIGHBORS[k];
        const ny = y + NEIGHBORS[k + 1];
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (origin[j] !== -1) continue;
        if (labels[j] && !joined[labels[j]]) {
          hit = j;
          from = origin[i];
          break search;
        }
        if (!labels[j]) {
          origin[j] = origin[i];
          queue[tail++] = j;
        }
      }
    }
    if (hit < 0) break; // can't happen on one grid, but never loop forever
    const a = toCm(from);
    const b = toCm(hit);
    bridges.push(barShape(a.x, a.y, b.x, b.y, width, width * 0.8));
    joined[labels[hit]] = 1;
  }

  return { bridges, piecesBefore, piecesAfter: countPieces([...shapes, ...bridges], res) };
}

// Outermost metal on the left and right, at the row nearest `preferY` among the outermost few columns
// — where the chain's jump rings attach
export function sideAnchors(shapes: Shape[], preferY: number, res = RASTER_PX_PER_CM) {
  const grid = rasterize(shapes, res);
  const { data, w, h } = grid;
  const pick = (cols: number[]) => {
    let best: { x: number; y: number } | null = null;
    let bestScore = Infinity;
    for (const [rank, col] of cols.entries()) {
      for (let row = 0; row < h; row++) {
        if (!data[row * w + col]) continue;
        const y = grid.y0 + (row + 0.5) / res;
        // Stay at the very edge, but prefer the row nearest the middle of the name
        const score = Math.abs(y - preferY) + rank * (2 / res);
        if (score < bestScore) [best, bestScore] = [{ x: grid.x0 + (col + 0.5) / res, y }, score];
      }
    }
    return best!;
  };
  const filledCols: number[] = [];
  for (let col = 0; col < w; col++) {
    for (let row = 0; row < h; row++) {
      if (data[row * w + col]) {
        filledCols.push(col);
        break;
      }
    }
  }
  const edge = Math.round(0.08 * res); // look up to 0.8 mm in from each edge
  const left = pick(filledCols.filter((c) => c <= filledCols[0] + edge));
  const right = pick(filledCols.filter((c) => c >= filledCols[filledCols.length - 1] - edge).reverse());
  return { left, right };
}

// Highest metal point near the horizontal centre — where a charm's bail goes.
// A larger `centerWeight` keeps it nearer the middle (a heart hangs from its dip, not a lobe).
export function topAnchor(shapes: Shape[], { centerWeight = 0.35, res = RASTER_PX_PER_CM } = {}) {
  const grid = rasterize(shapes, res);
  const { data, w, h } = grid;
  const mid = w / 2;
  let best = { x: 0, y: 0 };
  let bestScore = -Infinity;
  for (let row = h - 1; row >= 0; row--) {
    for (let col = 0; col < w; col++) {
      if (!data[row * w + col]) continue;
      const score = row - Math.abs(col - mid) * centerWeight; // high up, and not far off-centre
      if (score > bestScore) [best, bestScore] = [{ x: grid.x0 + (col + 0.5) / res, y: grid.y0 + (row + 0.5) / res }, score];
    }
  }
  return best;
}
