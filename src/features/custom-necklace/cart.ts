// A custom necklace as a bag line: the exact spec, a preview photo and the price shown.
// It travels with the order as { custom: spec, quantity, previewUrl } (see CartPage), and the
// dashboard re-validates the spec and re-prices it.
import type { Product } from "@/context/ShopContext";
import { CHAIN_STYLES, DECORATIVE_CHARMS, FONT_STYLES, METALS, PENDANT_STYLES, finalName, labelOf } from "./options";
import { MAX_CUSTOM_QUANTITY } from "./pricing";
import type { CharmItem, NecklaceDesign, NecklaceSpec } from "./types";

export interface CustomLine {
  lineId: string; // identifies the line in the bag (custom lines never match by product id)
  spec: NecklaceSpec;
  preview: string; // small JPEG data URL, shown in the bag
  previewUrl?: string; // set once the photo is uploaded at checkout, so retries don't upload it again
}

export const CUSTOM_PRODUCT_IDS = { name: "custom-name-necklace", charm: "custom-charm-necklace" } as const;

export const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function toSpec(design: NecklaceDesign): NecklaceSpec {
  if (design.kind === "name") {
    const { kind, text, font, pendant, metal, chain, length } = design;
    return { kind, text: finalName(text), font, pendant, metal, chain, length };
  }
  const { kind, charms, metal, chain, length } = design;
  return { kind, metal, chain, length, charms: charms.map((c) => (c.type === "letter" ? { type: "letter", letter: c.letter } : { type: c.type })) };
}

export function fromSpec(spec: NecklaceSpec): NecklaceDesign {
  if (spec.kind === "name") return { ...spec };
  return { ...spec, charms: spec.charms.map((c) => ({ ...c, id: newId() }) as CharmItem) };
}

export function customTitle(spec: NecklaceSpec, lang: "en" | "ar"): string {
  if (spec.kind === "name") return lang === "ar" ? `قلادة اسم «${spec.text}»` : `Name necklace “${spec.text}”`;
  return lang === "ar" ? "قلادة تشارمز" : "Charm necklace";
}

// The details shown under the line in the bag, in the shopper's language
export function customDetails(spec: NecklaceSpec, lang: "en" | "ar"): string[] {
  const common = [
    labelOf(METALS, spec.metal, lang),
    `${labelOf(CHAIN_STYLES, spec.chain, lang)} · ${spec.length} ${lang === "ar" ? "سم" : "cm"}`,
  ];
  if (spec.kind === "name") {
    return [`${labelOf(FONT_STYLES, spec.font, lang)} · ${labelOf(PENDANT_STYLES, spec.pendant, lang)}`, ...common];
  }
  return common; // the charms themselves come from customCharmLabels
}

// A charm necklace's charms, left to right as worn. Show them laid out left to right (dir="ltr", one element
// each) even in Arabic: joined into one right-to-left sentence they would read in the opposite order.
export function customCharmLabels(spec: NecklaceSpec, lang: "en" | "ar"): string[] {
  if (spec.kind !== "charm") return [];
  return spec.charms.map((c) => (c.type === "letter" ? c.letter : labelOf(DECORATIVE_CHARMS, c.type, lang)));
}

// The `product` a custom line carries, so bag totals and the existing line UI keep working
export function customProduct(spec: NecklaceSpec, price: number, preview: string): Product {
  return {
    id: CUSTOM_PRODUCT_IDS[spec.kind],
    name: customTitle(spec, "en"),
    category: "custom",
    price,
    oldPrice: 0,
    rating: 0,
    reviewsCount: 0,
    image: preview,
    description: "",
    stock: MAX_CUSTOM_QUANTITY, // made to order: no stock, just a sensible cap
    variants: [],
    colors: [],
  };
}
