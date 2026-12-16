// Gift boxes a shopper can add to a product: any mix of colors, up to one box per piece in all. The dashboard decides which colors are
// offered, their photos and their price (aurea-dashboard/src/gift-boxes.js) and re-prices every box when an order is placed.
// The four original photos ship with the storefront in public/box; boxes added later are uploaded from the dashboard.
import type { CartItem } from "@/context/ShopContext";
import { DASHBOARD_API_URL, isOptimizable, resolveImage } from "@/utils/catalog";

export interface GiftBox {
  key: string;
  name: { en: string; ar: string };
  image: string; // storefront path (e.g. /box/pinkBox.jpeg) or a full URL of a photo uploaded from the dashboard
}

export interface GiftBoxConfig {
  enabled: boolean;
  price: number; // per box
  boxes: GiftBox[];
}

export async function fetchGiftBoxes(): Promise<GiftBoxConfig> {
  const res = await fetch(`${DASHBOARD_API_URL}/api/gift-boxes/config`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Gift box request failed (${res.status})`);
  const data: GiftBoxConfig = await res.json();
  // Uploaded photos come back as /uploads/… paths on the dashboard (or Blob storage URLs)
  const boxes = Array.isArray(data.boxes) ? data.boxes.map((b) => ({ ...b, image: resolveImage(b.image) })) : [];
  return { enabled: data.enabled === true, price: Number(data.price) || 0, boxes };
}

// next/image only resizes the storefront's own photos; uploaded ones are shown as they are
export const boxImageOptimizable = (src: string) => src.startsWith("/") || isOptimizable(src);

export const findGiftBox = (config: GiftBoxConfig | null, key: string | undefined) =>
  key ? config?.boxes.find((b) => b.key === key) ?? null : null;

// How many boxes of each color, e.g. { pink: 1, black: 2 }
export type BoxCounts = Record<string, number>;

// A bag line's boxes. Lines saved before colors could be mixed carry one color (giftBox + giftBoxQuantity).
export function boxesOf(item: CartItem): BoxCounts {
  if (item.giftBoxes) return item.giftBoxes;
  if (item.giftBox) return { [item.giftBox]: item.giftBoxQuantity ?? item.quantity };
  return {};
}

export const boxCount = (boxes: BoxCounts) => Object.values(boxes).reduce((n, c) => n + c, 0);

// Keeps whole counts above 0 and at most `pieces` boxes in all (later colors give way first)
export function capBoxes(boxes: BoxCounts, pieces: number): BoxCounts {
  const out: BoxCounts = {};
  let room = pieces;
  for (const [key, n] of Object.entries(boxes)) {
    const take = Math.min(Math.floor(n), room);
    if (take > 0) {
      out[key] = take;
      room -= take;
    }
  }
  return out;
}

// What the boxes on a bag line add to it (0 when it has none, or the price isn't known yet)
export const giftBoxTotal = (item: CartItem, config: GiftBoxConfig | null) => (config ? config.price * boxCount(boxesOf(item)) : 0);

// A line with its boxes set (older single-color fields dropped); no boxes = no field
export function withBoxes(item: CartItem, boxes: BoxCounts): CartItem {
  const rest = { ...item };
  delete rest.giftBox;
  delete rest.giftBoxQuantity;
  delete rest.giftBoxes;
  const capped = capBoxes(boxes, item.quantity);
  return Object.keys(capped).length ? { ...rest, giftBoxes: capped } : rest;
}

// Adds two lines' boxes together, color by color
export function addBoxes(a: BoxCounts, b: BoxCounts): BoxCounts {
  const out = { ...a };
  for (const [key, n] of Object.entries(b)) out[key] = (out[key] ?? 0) + n;
  return out;
}

// Drops colors the dashboard no longer offers (the product stays in the bag). Returns the same cart when nothing changed.
export function syncGiftBoxes(cart: CartItem[], config: GiftBoxConfig): CartItem[] {
  const offered = (key: string) => !!findGiftBox(config, key);
  if (!cart.some((item) => Object.keys(boxesOf(item)).some((key) => !offered(key)))) return cart;
  return cart.map((item) => {
    const boxes = boxesOf(item);
    return Object.keys(boxes).every(offered) ? item : withBoxes(item, Object.fromEntries(Object.entries(boxes).filter(([key]) => offered(key))));
  });
}
