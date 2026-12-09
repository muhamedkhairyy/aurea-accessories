// Data model of a custom necklace design. This is what the builder edits, what a cart line stores and
// (without the UI-only charm ids) what an order sends to the dashboard, which re-validates and re-prices it.

export type NecklaceKind = "name" | "charm";
export type MetalKey = "gold" | "silver" | "rose-gold";
export type ChainStyle = "cable" | "box" | "rope" | "snake";
export type ChainLength = 40 | 45 | 50 | 55;
export type FontStyle = "script" | "classic" | "bold";
export type PendantStyle = "classic" | "underline" | "plate" | "heart";
export type DecorativeCharm = "heart" | "star" | "moon" | "evil-eye" | "clover" | "flower";
export type TextScript = "latin" | "arabic";

export type CharmSpec = { type: "letter"; letter: string } | { type: DecorativeCharm };
// A charm as the builder holds it: `id` keeps React keys stable while charms are reordered
export type CharmItem = CharmSpec & { id: string };

interface DesignBase {
  metal: MetalKey;
  chain: ChainStyle;
  length: ChainLength;
}

export interface NameDesign extends DesignBase {
  kind: "name";
  text: string;
  font: FontStyle;
  pendant: PendantStyle;
}

export interface CharmDesign extends DesignBase {
  kind: "charm";
  charms: CharmItem[];
}

export type NecklaceDesign = NameDesign | CharmDesign;

// The exact spec sent with an order (charm ids stripped)
export type NecklaceSpec =
  | (Omit<NameDesign, "kind"> & { kind: "name" })
  | (Omit<CharmDesign, "charms"> & { charms: CharmSpec[] });
