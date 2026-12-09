// Builds the 2D model of a name pendant or a charm: metal outlines (to be extruded), enamel layers,
// and where the jump rings go. Every cut-out piece is joined into one solid piece (see connectivity.ts).
import type { Shape } from "three";
import { CHARM_FONTS, FONTS, finalName, textScript } from "../options";
import type { CharmSpec, FontStyle, PendantStyle } from "../types";
import { barShape, bridgePieces, countPieces, sideAnchors, topAnchor } from "./connectivity";
import { circle, clover, crescent, evilEye, flower, heart, roundedRect, star } from "./charm-shapes";
import { shapeText, shapesBounds, type Bounds } from "./text-shaping";

export const METAL_DEPTH = 0.1; // 1 mm sheet
export const PLATE_DEPTH = 0.07;
export const RING_RADIUS = 0.12; // jump ring, centre of the wire
export const RING_WIRE = 0.026;
export const MAX_NAME_WIDTH = 6.2; // cm — longer names are set smaller

export interface MetalPart {
  shapes: Shape[];
  depth: number;
  z: number; // back face
}

export interface EnamelPart {
  shapes: Shape[];
  color: string;
  depth: number;
  z: number;
}

// A jump ring: its centre, and which axis the wire loops around ("x": side ring of a name, "y": a charm's bail)
export interface RingSpot {
  x: number;
  y: number;
  axis: "x" | "y";
}

export interface PendantModel {
  parts: MetalPart[];
  enamel: EnamelPart[];
  rings: RingSpot[];
  bounds: Bounds;
  // Separate pieces in the cut outline before and after bridging (after must be 1)
  pieces: { before: number; after: number };
  bridges: number;
}

export interface NamePendantInput {
  text: string;
  font: FontStyle;
  pendant: PendantStyle;
}

export async function buildNamePendant({ text, font, pendant }: NamePendantInput): Promise<PendantModel> {
  const name = finalName(text);
  const script = textScript(name) ?? "latin";
  const face = FONTS[font][script];
  let shaped = await shapeText(name, face);
  let size = face.size;
  const width = shaped.bounds.maxX - shaped.bounds.minX;
  if (width > MAX_NAME_WIDTH) {
    size = (face.size * MAX_NAME_WIDTH) / width;
    shaped = await shapeText(name, face, size);
  }
  const b = shaped.bounds;
  const metal: Shape[] = [...shaped.shapes];
  // Rings attach near the line where Arabic letters join (the baseline), or mid-height for Latin
  let preferY = script === "arabic" ? size * 0.12 : (b.minY + b.maxY) / 2;

  if (pendant === "plate") {
    const pad = 0.2 + size * 0.05;
    const plate = roundedRect(b.minX - pad - 0.08, b.minY - pad, b.maxX + pad + 0.08, b.maxY + pad, 0.22);
    const plateBounds = shapesBounds([plate]);
    const midY = (plateBounds.minY + plateBounds.maxY) / 2;
    const anchors = { left: { x: plateBounds.minX, y: midY }, right: { x: plateBounds.maxX, y: midY } };
    return {
      // Letters sit raised on the plate, so they don't need to touch each other
      parts: [
        { shapes: [plate], depth: PLATE_DEPTH, z: 0 },
        { shapes: metal, depth: METAL_DEPTH * 0.8, z: PLATE_DEPTH },
      ],
      enamel: [],
      rings: sideRings(anchors),
      bounds: plateBounds,
      pieces: { before: 1, after: countPieces([plate]) },
      bridges: 0,
    };
  }

  if (pendant === "underline") {
    const bar = size * 0.1;
    metal.push(roundedRect(b.minX - 0.1, -bar * 0.7, b.maxX + 0.1, bar * 0.3, bar / 2));
    preferY = -bar * 0.2;
  } else if (pendant === "heart") {
    const h = Math.max(0.42, size * 0.36);
    // At the end of the name in reading order: right for English, left for Arabic
    const hx = script === "arabic" ? b.minX - h * 0.32 : b.maxX + h * 0.32;
    metal.push(heart(h, hx, b.maxY - h * 0.7));
  }

  const { bridges, piecesBefore, piecesAfter } = bridgePieces(metal, { width: Math.max(0.06, size * 0.05) });
  const all = [...metal, ...bridges];
  return {
    parts: [{ shapes: all, depth: METAL_DEPTH, z: 0 }],
    enamel: [],
    rings: sideRings(sideAnchors(all, preferY)),
    bounds: shapesBounds(all),
    pieces: { before: piecesBefore, after: piecesAfter },
    bridges: bridges.length,
  };
}

function sideRings({ left, right }: { left: { x: number; y: number }; right: { x: number; y: number } }): RingSpot[] {
  const inset = RING_RADIUS * 0.72; // the wire overlaps the edge of the metal
  return [
    { x: left.x - inset, y: left.y, axis: "x" },
    { x: right.x + inset, y: right.y, axis: "x" },
  ];
}

export async function buildCharm(spec: CharmSpec): Promise<PendantModel> {
  let metal: Shape[];
  const enamel: EnamelPart[] = [];
  switch (spec.type) {
    case "letter": {
      const face = CHARM_FONTS[textScript(spec.letter) ?? "latin"];
      metal = (await shapeText(spec.letter, face)).shapes;
      break;
    }
    case "heart":
      metal = [heart(0.95)];
      break;
    case "star":
      metal = [star(1.05)];
      break;
    case "moon":
      metal = [crescent(1.0)];
      break;
    case "clover":
      metal = clover(1.0);
      break;
    case "flower":
      metal = flower(1.0);
      break;
    case "evil-eye": {
      const eye = evilEye(0.95);
      metal = [...eye.metal, circle(0, 0, 0.42)]; // rim + backing disc
      eye.enamel.forEach((layer, i) =>
        enamel.push({ shapes: [layer.shape], color: layer.color, depth: 0.02, z: METAL_DEPTH + i * 0.012 }),
      );
      break;
    }
  }
  const { bridges, piecesBefore, piecesAfter } = bridgePieces(metal, { width: 0.07 });
  const all = [...metal, ...bridges];
  const top = topAnchor(all, { centerWeight: spec.type === "heart" ? 3 : 0.35 });
  const bounds = shapesBounds(all);
  // A short neck of metal up to the bail, so even a letter with a pointed top hangs from solid metal
  const neck = barShape(top.x, top.y - 0.04, top.x, top.y + 0.05, 0.09, 0);
  return {
    parts: [{ shapes: [...all, neck], depth: METAL_DEPTH, z: 0 }],
    enamel,
    rings: [{ x: top.x, y: top.y + 0.05 + RING_RADIUS * 0.75, axis: "y" }],
    bounds,
    pieces: { before: piecesBefore, after: piecesAfter },
    bridges: bridges.length,
  };
}
