// Value cleaners shared by the ad pixels and the GTM dataLayer. Ad platforms reject or misread
// formatted values, so prices go out as plain numbers and phone numbers in E.164.

export const CURRENCY = "EGP";

// Arabic-Indic (٠-٩) and Persian (۰-۹) digits as ASCII, so numbers typed on an Arabic keyboard still parse
const latinDigits = (s: string) =>
  s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0));

// A price as a plain number: 1295 for 1295, "1,295", "EGP 1,295" or "١٬٢٩٥ ج.م". Undefined when there is none.
export function toPrice(raw: unknown): number | undefined {
  let n: number;
  if (typeof raw === "number") {
    n = raw;
  } else if (typeof raw === "string") {
    const s = latinDigits(raw)
      .replace(/٫/g, ".") // Arabic decimal separator
      .replace(/(\d)[,٬](?=\d)/g, "$1"); // thousands separators
    const match = s.match(/-?\d+(?:\.\d+)?/);
    if (!match) return undefined;
    n = Number(match[0]);
  } else {
    return undefined;
  }
  // Rounded to piastres, so price × quantity never sends float noise like 1295.0000000002
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : undefined;
}

// An Egyptian phone number in E.164 (+201012345678): "01012345678", "010 1234 5678", "201012345678",
// "00201012345678" and "+20 10-1234-5678" all give the same. Undefined for anything that isn't a phone number.
export function toE164Phone(raw: unknown): string | undefined {
  if (typeof raw !== "string" && typeof raw !== "number") return undefined;
  let s = latinDigits(String(raw)).trim();
  if (!s || /^(null|undefined|nan)$/i.test(s)) return undefined;

  s = s.replace(/[\s\-().]/g, "");
  if (s.startsWith("00")) s = `+${s.slice(2)}`;
  else if (s.startsWith("20")) s = `+${s}`;
  else if (s.startsWith("01")) s = `+20${s.slice(1)}`;
  else if (/^1[0125]\d{8}$/.test(s)) s = `+20${s}`; // mobile typed without the leading 0
  s = s.replace(/^\+200(?=\d)/, "+20"); // "+20 010…": the trunk 0 doesn't belong after the country code

  if (!/^\+[1-9]\d{7,14}$/.test(s)) return undefined;
  if (s.startsWith("+20") && !/^\+20\d{9,10}$/.test(s)) return undefined;
  return s;
}

// Lowercase hex SHA-256, the form ad platforms match hashed customer data on. Undefined where Web Crypto
// isn't available (server, or a page not served over HTTPS).
export async function sha256(value: string): Promise<string | undefined> {
  if (typeof crypto === "undefined" || !crypto.subtle) return undefined;
  try {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return undefined;
  }
}

export interface DataLayerItem {
  item_id: string;
  item_name: string;
  price: number;
  quantity: number;
}

// GA4 ecommerce event for Google Tag Manager, with value and item prices as plain numbers
export function pushEcommerce(event: string, ecommerce: { value: unknown; items: DataLayerItem[] }): void {
  if (typeof window === "undefined") return;
  const value = toPrice(ecommerce.value);
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ ecommerce: null }); // clears the previous event's ecommerce object
  window.dataLayer.push({
    event,
    ecommerce: {
      currency: CURRENCY,
      ...(value !== undefined && { value }),
      items: ecommerce.items.map((item) => ({ ...item, price: toPrice(item.price) ?? 0 })),
    },
  });
}
