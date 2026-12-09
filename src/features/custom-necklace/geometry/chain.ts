// How the necklace hangs: a loop around a neck whose front drops lower the longer the chain is,
// plus the transforms of each chain link along it. Units: cm; y up, z towards the viewer.
import { CatmullRomCurve3, Matrix4, Quaternion, Vector3, type Curve } from "three";
import type { ChainLength, ChainStyle } from "../types";

// How far the front of the chain hangs below the back, per length
const FRONT_DROP: Record<ChainLength, number> = { 40: 6.5, 45: 8.5, 50: 10.5, 55: 12.5 };
const DEPTH_RATIO = 0.72; // neck is narrower front-to-back than side-to-side

export interface Loop {
  rx: number;
  drop: number;
  point: (t: number) => Vector3; // t = 0 at the front centre, increasing towards the wearer's left (viewer's right)
}

function makeLoop(rx: number, drop: number): Loop {
  return {
    rx,
    drop,
    point: (t) => new Vector3(rx * Math.sin(t), -drop * ((1 + Math.cos(t)) / 2) ** 2, rx * DEPTH_RATIO * Math.cos(t)),
  };
}

function loopLength(loop: Loop, steps = 256) {
  let len = 0;
  let prev = loop.point(0);
  for (let i = 1; i <= steps; i++) {
    const p = loop.point((i / steps) * Math.PI * 2);
    len += p.distanceTo(prev);
    prev = p;
  }
  return len;
}

// The loop whose length equals the chain length (bisection on the radius)
export function necklaceLoop(length: ChainLength): Loop {
  const drop = FRONT_DROP[length];
  let lo = 2;
  let hi = 15;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (loopLength(makeLoop(mid, drop)) > length) hi = mid;
    else lo = mid;
  }
  return makeLoop((lo + hi) / 2, drop);
}

export const loopTAtX = (loop: Loop, x: number) => Math.asin(Math.min(0.97, Math.max(-0.97, x / loop.rx)));

// Chain of a name necklace: from the pendant's right ring, round the back of the neck, to its left ring
export function openChainCurve(loop: Loop, right: Vector3, left: Vector3, tRight: number): Curve<Vector3> {
  const pts: Vector3[] = [right.clone()];
  const steps = 72;
  const t0 = tRight + 0.04;
  const t1 = Math.PI * 2 - tRight - 0.04;
  for (let i = 0; i <= steps; i++) pts.push(loop.point(t0 + ((t1 - t0) * i) / steps));
  pts.push(left.clone());
  return new CatmullRomCurve3(pts, false, "centripetal");
}

export function closedChainCurve(loop: Loop): CatmullRomCurve3 {
  const pts: Vector3[] = [];
  const steps = 96;
  for (let i = 0; i < steps; i++) pts.push(loop.point((i / steps) * Math.PI * 2));
  return new CatmullRomCurve3(pts, true, "centripetal");
}

// ---------- links ----------

export interface LinkStyle {
  pitch: number; // distance between link centres (cm)
  twist: number; // rotation added about the chain from one link to the next
}

export const LINK_STYLES: Record<Exclude<ChainStyle, "rope" | "snake">, LinkStyle> = {
  cable: { pitch: 0.15, twist: Math.PI / 2 },
  box: { pitch: 0.105, twist: 0 },
};

// One matrix per link, spaced evenly along the curve, link's local x along the chain
export function linkMatrices(curve: Curve<Vector3>, style: LinkStyle, closed = false): Matrix4[] {
  const length = curve.getLength();
  const count = Math.max(2, Math.floor(length / style.pitch));
  const frames = curve.computeFrenetFrames(count, closed);
  const out: Matrix4[] = [];
  const basis = new Matrix4();
  const twist = new Quaternion();
  const q = new Quaternion();
  const xAxis = new Vector3(1, 0, 0);
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / count;
    const p = curve.getPointAt(u);
    const fi = Math.min(count, Math.round(u * count));
    // Frenet frames along a smooth curve: tangent, normal, binormal
    basis.makeBasis(frames.tangents[fi], frames.normals[fi], frames.binormals[fi]);
    q.setFromRotationMatrix(basis);
    twist.setFromAxisAngle(xAxis, i * style.twist);
    q.multiply(twist);
    out.push(new Matrix4().compose(p, q, new Vector3(1, 1, 1)));
  }
  return out;
}

// Rope chain: two strands wound round the centre line
export function ropeStrand(curve: Curve<Vector3>, phase: number, closed = false, radius = 0.045, turnsPerCm = 3.2): CatmullRomCurve3 {
  const length = curve.getLength();
  const count = Math.max(8, Math.round(length * 24));
  const frames = curve.computeFrenetFrames(count, closed);
  const pts: Vector3[] = [];
  for (let i = 0; i <= count; i++) {
    const u = i / count;
    const a = phase + u * length * turnsPerCm * Math.PI * 2;
    const p = curve.getPointAt(u);
    p.addScaledVector(frames.normals[i], Math.cos(a) * radius).addScaledVector(frames.binormals[i], Math.sin(a) * radius);
    pts.push(p);
  }
  if (closed) pts.pop(); // the last point repeats the first
  return new CatmullRomCurve3(pts, closed);
}
