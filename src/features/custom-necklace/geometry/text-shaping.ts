// Text → 2D outlines, shaped by HarfBuzz (the same engine browsers use), so Arabic gets its connected
// letter forms, ligatures (e.g. lam-alef) and right-to-left order. Units: cm, baseline at y = 0, y up.
import { ShapePath, type Shape } from "three";
import type { FontFile } from "../options";

type HarfBuzz = typeof import("harfbuzzjs");
type HbFont = InstanceType<HarfBuzz["Font"]>;

let harfbuzz: Promise<HarfBuzz> | null = null;
// Loaded on first use only (≈450 KB of WebAssembly), so it never weighs on other pages
export const loadHarfBuzz = () => (harfbuzz ??= import("harfbuzzjs"));

export type FontBytesLoader = (file: string) => Promise<ArrayBuffer>;

let loadBytes: FontBytesLoader = async (file) => {
  const res = await fetch(`/fonts/necklace/${file}`);
  if (!res.ok) throw new Error(`Could not load font ${file} (${res.status})`);
  return res.arrayBuffer();
};

// Lets scripts (e.g. the Node geometry checks) read fonts from disk instead of over HTTP
export function setFontBytesLoader(loader: FontBytesLoader) {
  loadBytes = loader;
  fonts.clear();
}

const fonts = new Map<string, Promise<{ hb: HarfBuzz; font: HbFont; upem: number }>>();

function loadFont(f: FontFile) {
  const key = `${f.file}@${f.weight ?? ""}`;
  let entry = fonts.get(key);
  if (!entry) {
    entry = (async () => {
      const [hb, bytes] = await Promise.all([loadHarfBuzz(), loadBytes(f.file)]);
      const face = new hb.Face(new hb.Blob(bytes));
      const font = new hb.Font(face);
      if (f.weight) font.setVariations([new hb.Variation("wght", f.weight)]);
      return { hb, font, upem: face.upem };
    })();
    entry.catch(() => fonts.delete(key)); // let a failed download be retried
    fonts.set(key, entry);
  }
  return entry;
}

export interface Bounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface ShapedText {
  shapes: Shape[];
  bounds: Bounds;
  advance: number; // pen advance (cm)
  glyphCount: number;
}

export const emptyBounds = (): Bounds => ({ minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity });

export function growBounds(b: Bounds, x: number, y: number) {
  if (x < b.minX) b.minX = x;
  if (x > b.maxX) b.maxX = x;
  if (y < b.minY) b.minY = y;
  if (y > b.maxY) b.maxY = y;
}

export function shapesBounds(shapes: Shape[], b = emptyBounds()): Bounds {
  for (const s of shapes) for (const p of s.getPoints(4)) growBounds(b, p.x, p.y);
  return b;
}

// Shapes `text` in `font` at `size` cm per em. Glyphs come out in visual order (left to right on the page).
export async function shapeText(text: string, f: FontFile, size = f.size): Promise<ShapedText> {
  const { hb, font, upem } = await loadFont(f);
  const buffer = new hb.Buffer();
  buffer.addText(text);
  buffer.guessSegmentProperties(); // script + direction from the text: Arabic → RTL
  hb.shape(font, buffer);
  const glyphs = buffer.getGlyphInfosAndPositions();

  const scale = size / upem;
  const shapes: Shape[] = [];
  let penX = 0;
  for (const g of glyphs) {
    const ox = (penX + (g.xOffset ?? 0)) * scale;
    const oy = (g.yOffset ?? 0) * scale;
    shapes.push(...glyphShapes(font.glyphToJson(g.codepoint), ox, oy, scale));
    penX += g.xAdvance ?? 0;
  }
  return { shapes, bounds: shapesBounds(shapes), advance: penX * scale, glyphCount: glyphs.length };
}

// One glyph's outline commands (font units, y up) → filled THREE shapes with their holes
function glyphShapes(commands: { type: string; values: number[] }[], ox: number, oy: number, scale: number): Shape[] {
  const path = new ShapePath();
  const X = (v: number) => ox + v * scale;
  const Y = (v: number) => oy + v * scale;
  for (const { type, values: v } of commands) {
    if (type === "M") path.moveTo(X(v[0]), Y(v[1]));
    else if (type === "L") path.lineTo(X(v[0]), Y(v[1]));
    else if (type === "Q") path.quadraticCurveTo(X(v[0]), Y(v[1]), X(v[2]), Y(v[3]));
    else if (type === "C") path.bezierCurveTo(X(v[0]), Y(v[1]), X(v[2]), Y(v[3]), X(v[4]), Y(v[5]));
  }
  // three resolves holes by the nonzero winding rule, so TrueType and CFF contour directions both work
  return path.toShapes();
}
