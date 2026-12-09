// A simple 2D picture of the design for the bag, used only when the 3D preview can't give a snapshot
// (no WebGL, or the canvas isn't ready yet). The browser shapes Arabic text itself here.
import { charmLabel } from "./options";
import type { NecklaceSpec } from "./types";

const METAL_INK: Record<NecklaceSpec["metal"], string> = { gold: "#B8901C", silver: "#8E949C", "rose-gold": "#B9735A" };

export function fallbackPreview(spec: NecklaceSpec, size = 480): string {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, "#FBF8F4");
  bg.addColorStop(1, "#EFE7DC");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  const ink = METAL_INK[spec.metal];
  // The chain
  ctx.strokeStyle = ink;
  ctx.lineWidth = size * 0.008;
  ctx.beginPath();
  ctx.moveTo(size * 0.12, size * 0.05);
  ctx.quadraticCurveTo(size * 0.5, size * 0.95, size * 0.88, size * 0.05);
  ctx.stroke();

  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const text = spec.kind === "name" ? spec.text : spec.charms.map((c) => charmLabel(c, "en")).join(" ");
  const fontSize = Math.min(size * 0.16, (size * 0.8) / Math.max(text.length * 0.55, 1));
  ctx.font = `600 ${fontSize}px "Playfair Display", serif`;
  ctx.fillStyle = "#FBF8F4";
  ctx.fillRect(size * 0.08, size * 0.5 - fontSize * 0.75, size * 0.84, fontSize * 1.5);
  ctx.fillStyle = ink;
  ctx.fillText(text, size / 2, size * 0.5, size * 0.84);
  return canvas.toDataURL("image/jpeg", 0.85);
}
