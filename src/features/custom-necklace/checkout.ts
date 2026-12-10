// Checkout support for custom necklace lines: their photos are uploaded to the dashboard's image storage
// first, and the order then carries only the photo's URL with the exact design spec.
import type { CartItem } from "@/context/ShopContext";
import { DASHBOARD_API_URL } from "@/utils/catalog";
import { boxCount, boxesOf } from "@/features/gift-box/gift-boxes";

async function uploadPreview(dataUrl: string): Promise<string> {
  const res = await fetch(`${DASHBOARD_API_URL}/api/custom/previews`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dataUrl }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || typeof data.url !== "string") throw new Error(data.error || `Could not upload the design photo (${res.status})`);
  return data.url;
}

// Uploads the photo of every custom line that doesn't have one yet; `remember` stores each URL on its line
// so a retried checkout doesn't upload it again. Returns lineId → URL for this order.
export async function uploadCustomPreviews(cart: CartItem[], remember: (lineId: string, url: string) => void): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  for (const item of cart) {
    const custom = item.custom;
    if (!custom) continue;
    let url = custom.previewUrl;
    if (!url && custom.preview.startsWith("data:image/")) {
      url = await uploadPreview(custom.preview);
      remember(custom.lineId, url);
    }
    if (url) urls.set(custom.lineId, url);
  }
  return urls;
}

// The order item the dashboard expects for a bag line
export function orderItem(item: CartItem, previewUrls: Map<string, string>) {
  if (item.custom) {
    return { custom: item.custom.spec, quantity: item.quantity, previewUrl: previewUrls.get(item.custom.lineId) };
  }
  return {
    productId: item.product.id,
    variant: item.selectedVariant,
    color: item.selectedColor || undefined, // omitted for products without colors
    quantity: item.quantity,
    // Gift boxes by color, e.g. { pink: 1, black: 2 }; re-priced by the dashboard
    giftBoxes: boxCount(boxesOf(item)) > 0 ? boxesOf(item) : undefined,
  };
}
