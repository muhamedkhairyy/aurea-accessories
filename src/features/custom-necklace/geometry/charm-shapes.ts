// 2D outlines of the decorative charms and accents, in cm, centred on the origin, y up.
import { Shape, Path } from "three";

const TAU = Math.PI * 2;

function polygon(points: [number, number][]): Shape {
  const s = new Shape();
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
}

export function circle(cx: number, cy: number, r: number, hole?: number): Shape {
  const s = new Shape();
  s.absarc(cx, cy, r, 0, TAU, false);
  if (hole) {
    const h = new Path();
    h.absarc(cx, cy, hole, 0, TAU, true);
    s.holes.push(h);
  }
  return s;
}

// Classic heart curve, `size` cm tall
export function heart(size: number, cx = 0, cy = 0): Shape {
  const pts: [number, number][] = [];
  for (let i = 0; i < 72; i++) {
    const t = (i / 72) * TAU;
    const x = 16 * Math.sin(t) ** 3;
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    pts.push([x, y]);
  }
  // The curve spans y ≈ -17…12 and x ≈ -16…16
  const k = size / 29;
  return polygon(pts.map(([x, y]) => [cx + x * k, cy + (y + 2.5) * k]));
}

export function star(size: number, points = 5): Shape {
  const outer = size / 2;
  const inner = outer * 0.47;
  const pts: [number, number][] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = Math.PI / 2 + (i * Math.PI) / points;
    pts.push([Math.cos(a) * r, Math.sin(a) * r - outer * 0.05]);
  }
  return polygon(pts);
}

// Crescent: a disc with an offset disc taken out of it, tilted like a hanging moon
export function crescent(size: number): Shape {
  const R = size / 2;
  const r = R * 0.8;
  const d = R * 0.45;
  const ix = (d * d + R * R - r * r) / (2 * d);
  const iy = Math.sqrt(Math.max(R * R - ix * ix, 0));
  const theta = Math.atan2(iy, ix);
  const pts: [number, number][] = [];
  const steps = 48;
  for (let i = 0; i <= steps; i++) {
    const a = theta + (i / steps) * (TAU - 2 * theta);
    pts.push([Math.cos(a) * R, Math.sin(a) * R]);
  }
  const b1 = Math.atan2(-iy, ix - d);
  const sweep = TAU + 2 * b1;
  for (let i = 1; i < steps; i++) {
    const a = b1 - (i / steps) * sweep;
    pts.push([d + Math.cos(a) * r, Math.sin(a) * r]);
  }
  const tilt = -0.45;
  const c = Math.cos(tilt);
  const s = Math.sin(tilt);
  return polygon(pts.map(([x, y]) => [x * c - y * s, x * s + y * c]));
}

export function clover(size: number): Shape[] {
  const a = size * 0.21;
  const r = size * 0.225;
  const stem = new Shape();
  stem.moveTo(-0.03, -a);
  stem.quadraticCurveTo(0.02, -size * 0.42, 0.12, -size * 0.5);
  stem.lineTo(0.16, -size * 0.46);
  stem.quadraticCurveTo(0.06, -size * 0.4, 0.04, -a);
  stem.closePath();
  return [circle(a, 0, r), circle(-a, 0, r), circle(0, a, r), circle(0, -a, r), stem];
}

export function flower(size: number): Shape[] {
  const petals = 5;
  const ring = size * 0.25;
  const r = size * 0.19;
  const shapes: Shape[] = [];
  for (let i = 0; i < petals; i++) {
    const a = Math.PI / 2 + (i * TAU) / petals;
    shapes.push(circle(Math.cos(a) * ring, Math.sin(a) * ring, r));
  }
  shapes.push(circle(0, 0, size * 0.16));
  return shapes;
}

// Evil eye: a metal rim (with a hole for the enamel) plus enamel layers, outermost first
export function evilEye(size: number) {
  const R = size / 2;
  return {
    metal: [circle(0, 0, R, R * 0.8)],
    enamel: [
      { shape: circle(0, 0, R * 0.84), color: "#1F4FA8" },
      { shape: circle(0, 0, R * 0.56), color: "#F7F7F2" },
      { shape: circle(0, 0, R * 0.38), color: "#4EA3E0" },
      { shape: circle(0, 0, R * 0.19), color: "#14161A" },
    ],
  };
}

// Rounded bar (used for the underline and the name plate)
export function roundedRect(x0: number, y0: number, x1: number, y1: number, radius: number): Shape {
  const r = Math.min(radius, (x1 - x0) / 2, (y1 - y0) / 2);
  const s = new Shape();
  s.moveTo(x0 + r, y0);
  s.lineTo(x1 - r, y0);
  s.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x1, y1 - r);
  s.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2, false);
  s.lineTo(x0 + r, y1);
  s.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x0, y0 + r);
  s.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}
