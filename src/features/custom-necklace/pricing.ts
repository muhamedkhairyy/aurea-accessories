// Custom necklace prices. The dashboard is the source of truth (aurea-dashboard/src/custom-rules.js):
// it re-prices every custom line when an order arrives, and serves its live prices at /api/custom/config,
// which the builder and the cart load. The table below is only the fallback while that loads.
//
// ⚠️ PLACEHOLDER PRICES — NOT APPROVED. These numbers are temporary until the owner sets the final prices
// (in the dashboard's pricing config). While `approved` is false the builder shows a "prices not final" notice.
import { DASHBOARD_API_URL } from "@/utils/catalog";
import { nameLetterCount } from "./options";
import type { ChainLength, ChainStyle, MetalKey, NecklaceDesign, NecklaceSpec, PendantStyle } from "./types";

export interface CustomPricing {
  approved: boolean;
  name: { base: number; includedLetters: number; extraLetter: number; pendant: Record<PendantStyle, number> };
  charm: { base: number; letter: number; decorative: number };
  length: Record<`${ChainLength}`, number>;
  metal: Record<MetalKey, number>;
  chain: Record<ChainStyle, number>;
}

export const MAX_CUSTOM_QUANTITY = 10;
export const MAX_CUSTOM_LINES = 5;

// Same values as the dashboard's built-in defaults (EGP) — placeholders, see above
export const PLACEHOLDER_PRICING: CustomPricing = {
  approved: false,
  name: { base: 350, includedLetters: 6, extraLetter: 25, pendant: { classic: 0, underline: 25, plate: 40, heart: 25 } },
  charm: { base: 200, letter: 60, decorative: 75 },
  length: { "40": 0, "45": 0, "50": 20, "55": 20 },
  metal: { gold: 0, silver: 0, "rose-gold": 0 },
  chain: { cable: 0, box: 0, rope: 0, snake: 0 },
};

export type PriceLineKey = "base" | "extra_letters" | "pendant" | "letter_charms" | "decorative_charms" | "length" | "metal" | "chain";

export interface PriceBreakdown {
  lines: { key: PriceLineKey; amount: number; count?: number }[];
  total: number;
}

const round = (n: number) => Math.round(n * 100) / 100;

export function priceDesign(design: NecklaceDesign | NecklaceSpec, pricing: CustomPricing): PriceBreakdown {
  const lines: PriceBreakdown["lines"] = [];
  if (design.kind === "name") {
    const letters = nameLetterCount(design.text);
    const extra = Math.max(letters - pricing.name.includedLetters, 0);
    lines.push({ key: "base", amount: pricing.name.base });
    if (extra) lines.push({ key: "extra_letters", amount: extra * pricing.name.extraLetter, count: extra });
    lines.push({ key: "pendant", amount: pricing.name.pendant[design.pendant] ?? 0 });
  } else {
    const letters = design.charms.filter((c) => c.type === "letter").length;
    const decorative = design.charms.length - letters;
    lines.push({ key: "base", amount: pricing.charm.base });
    if (letters) lines.push({ key: "letter_charms", amount: letters * pricing.charm.letter, count: letters });
    if (decorative) lines.push({ key: "decorative_charms", amount: decorative * pricing.charm.decorative, count: decorative });
  }
  lines.push({ key: "length", amount: pricing.length[`${design.length}`] ?? 0 });
  lines.push({ key: "metal", amount: pricing.metal[design.metal] ?? 0 });
  lines.push({ key: "chain", amount: pricing.chain[design.chain] ?? 0 });
  const shown = lines.filter((l) => l.key === "base" || l.amount !== 0);
  return { lines: shown, total: round(shown.reduce((sum, l) => sum + l.amount, 0)) };
}

export async function fetchCustomPricing(): Promise<CustomPricing> {
  const res = await fetch(`${DASHBOARD_API_URL}/api/custom/config`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Custom pricing request failed (${res.status})`);
  const data: { pricing?: CustomPricing } = await res.json();
  if (!data.pricing?.name || !data.pricing.charm) throw new Error("Custom pricing response is incomplete");
  return data.pricing;
}
