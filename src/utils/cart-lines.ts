// Bag line rules, kept free of React so they can be checked on their own.
// Catalog lines are identified by product + variant + color. Custom necklace lines are identified only by
// their own `custom.lineId`: catalog operations never match them, and custom operations never touch catalog lines.
import type { CartItem, Product } from "@/context/ShopContext";
import { customProduct, newId, type CustomLine } from "@/features/custom-necklace/cart";
import { MAX_CUSTOM_LINES, MAX_CUSTOM_QUANTITY } from "@/features/custom-necklace/pricing";
import type { NecklaceSpec } from "@/features/custom-necklace/types";
import { addBoxes, boxesOf, withBoxes } from "@/features/gift-box/gift-boxes";

// One bag line per product + variant + color (catalog lines only); its gift boxes ride along on the line
export const isLine = (item: CartItem, productId: string, variant: string, color = "") =>
  !item.custom && item.product.id === productId && item.selectedVariant === variant && (item.selectedColor ?? "") === color;

// Bags saved when a gift box color made its own line can hold the same product twice: merge those lines
// (pieces and boxes add up)
export function mergeDuplicateLines(cart: CartItem[]): CartItem[] {
  const out: CartItem[] = [];
  for (const item of cart) {
    const i = item.custom ? -1 : out.findIndex((o) => isLine(o, item.product.id, item.selectedVariant, item.selectedColor ?? ""));
    if (i < 0) {
      out.push(item);
      continue;
    }
    const merged = { ...out[i], quantity: out[i].quantity + item.quantity };
    out[i] = withBoxes(merged, addBoxes(boxesOf(out[i]), boxesOf(item)));
  }
  return out.length === cart.length ? cart : out;
}

// Keep saved cart lines in step with the live catalog: fresh price/details, capped to stock, removed if gone.
// Custom lines aren't catalog products, so they pass through untouched.
export function syncCart(cart: CartItem[], products: Product[]): CartItem[] {
  const next = cart.flatMap((item) => {
    if (item.custom) return [item];
    const live = products.find((p) => p.id === item.product.id);
    if (!live || live.stock <= 0) return [];
    // The picked color was removed from the product (or the line predates colors): drop it rather than guess
    // Matched case-insensitively like the API; a renamed-case color takes the live spelling
    const liveColor = live.colors.find((c) => c.name.toLowerCase() === (item.selectedColor ?? "").toLowerCase());
    if (live.colors.length > 0 && !liveColor) return [];
    const selectedColor = liveColor?.name ?? item.selectedColor;
    const quantity = Math.min(item.quantity, live.stock);
    return [live === item.product && quantity === item.quantity && selectedColor === item.selectedColor ? item : { ...item, product: live, quantity, selectedColor }];
  });
  return next.length === cart.length && next.every((item, i) => item === cart[i]) ? cart : next;
}

// ---------- custom necklace lines ----------

export const isCustomLine = (item: CartItem, lineId: string) => item.custom?.lineId === lineId;
export const customLineCount = (cart: CartItem[]) => cart.filter((item) => item.custom).length;

export interface CustomLineInput {
  spec: NecklaceSpec;
  price: number;
  preview: string;
}

function customItem(input: CustomLineInput, lineId: string, quantity: number): CartItem {
  const custom: CustomLine = { lineId, spec: input.spec, preview: input.preview };
  return { product: customProduct(input.spec, input.price, input.preview), quantity, selectedVariant: "", selectedColor: "", custom };
}

// Adds a new design as its own line; returns the same cart if the bag already holds the most custom designs allowed
export function addCustomLine(cart: CartItem[], input: CustomLineInput, lineId = newId()): CartItem[] {
  if (customLineCount(cart) >= MAX_CUSTOM_LINES) return cart;
  return [...cart, customItem(input, lineId, 1)];
}

// Replaces an edited design in place (same line, same quantity)
export function replaceCustomLine(cart: CartItem[], lineId: string, input: CustomLineInput): CartItem[] {
  return cart.map((item) => (isCustomLine(item, lineId) ? customItem(input, lineId, item.quantity) : item));
}

export function removeCustomLine(cart: CartItem[], lineId: string): CartItem[] {
  return cart.filter((item) => !isCustomLine(item, lineId));
}

export function setCustomQuantity(cart: CartItem[], lineId: string, quantity: number): CartItem[] {
  if (quantity <= 0) return removeCustomLine(cart, lineId);
  const capped = Math.min(Math.floor(quantity), MAX_CUSTOM_QUANTITY);
  return cart.map((item) => (isCustomLine(item, lineId) && item.quantity !== capped ? { ...item, quantity: capped } : item));
}

// Remembers the uploaded photo's URL on the line
export function setCustomPreviewUrl(cart: CartItem[], lineId: string, previewUrl: string): CartItem[] {
  return cart.map((item) => (isCustomLine(item, lineId) && item.custom ? { ...item, custom: { ...item.custom, previewUrl } } : item));
}

// Applies the dashboard's live prices to every custom line (unchanged lines keep their identity)
export function repriceCustomLines(cart: CartItem[], priceOf: (spec: NecklaceSpec) => number): CartItem[] {
  let changed = false;
  const next = cart.map((item) => {
    if (!item.custom) return item;
    const price = priceOf(item.custom.spec);
    if (price === item.product.price) return item;
    changed = true;
    return { ...item, product: { ...item.product, price } };
  });
  return changed ? next : cart;
}
