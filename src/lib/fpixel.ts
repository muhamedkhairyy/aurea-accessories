// Meta (Facebook) Pixel helpers. Every function is a no-op on the server and when NEXT_PUBLIC_FACEBOOK_PIXEL_ID is unset.
// The fbq stub below is the one from Meta's base code: it queues calls until fbevents.js (loaded by
// components/analytics/MetaPixel.tsx) arrives and replays them.

export const FB_PIXEL_ID = process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID ?? "";

export const CURRENCY = "EGP";

// https://developers.facebook.com/docs/meta-pixel/reference#standard-events
export type StandardEvent =
  | "AddPaymentInfo"
  | "AddToCart"
  | "AddToWishlist"
  | "CompleteRegistration"
  | "Contact"
  | "CustomizeProduct"
  | "Donate"
  | "FindLocation"
  | "InitiateCheckout"
  | "Lead"
  | "PageView"
  | "Purchase"
  | "Schedule"
  | "Search"
  | "StartTrial"
  | "SubmitApplication"
  | "Subscribe"
  | "ViewContent";

export interface PixelContent {
  id: string;
  quantity: number;
  item_price?: number;
}

// Object properties Meta recognizes on standard events
export interface EventParams {
  value?: number;
  currency?: string;
  content_ids?: string[];
  content_name?: string;
  content_category?: string;
  content_type?: "product" | "product_group";
  contents?: PixelContent[];
  num_items?: number;
  search_string?: string;
  status?: boolean;
  predicted_ltv?: number;
}

// Lets Meta drop a browser event that is also sent by the Conversions API with the same id
export interface EventOptions {
  eventID?: string;
}

export interface Fbq {
  (command: "init", pixelId: string, userData?: Record<string, string>): void;
  (command: "track", event: StandardEvent, params?: EventParams, options?: EventOptions): void;
  (command: "trackCustom", event: string, params?: Record<string, unknown>, options?: EventOptions): void;
  (command: "consent", action: "grant" | "revoke"): void;
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: Fbq;
  loaded: boolean;
  version: string;
}

const enabled = () => typeof window !== "undefined" && FB_PIXEL_ID !== "";

// Installs the queueing stub and registers the pixel once per page load. Runs before fbevents.js loads.
export function init(): void {
  if (!enabled() || window.fbq) return;
  const stub = function (...args: unknown[]) {
    if (stub.callMethod) stub.callMethod(...args);
    else stub.queue.push(args);
  } as unknown as Fbq;
  stub.push = stub;
  stub.loaded = true;
  stub.version = "2.0";
  stub.queue = [];
  window.fbq = stub;
  window._fbq ??= stub;
  stub("init", FB_PIXEL_ID);
}

const fbq = (): Fbq | undefined => {
  if (!enabled()) return undefined;
  init();
  return window.fbq;
};

// The last URL a PageView went out for. A Strict Mode effect replay or a re-render with the same URL
// sends nothing; navigating away and back sends a new PageView.
let lastPageUrl: string | null = null;

export function pageview(url: string): void {
  if (url === lastPageUrl) return;
  const pixel = fbq();
  if (!pixel) return;
  lastPageUrl = url;
  pixel("track", "PageView");
}

export function event(name: StandardEvent, params?: EventParams, options?: EventOptions): void {
  fbq()?.("track", name, params, options);
}

// Orders already reported in this tab, so a repeated call for one order never counts twice
const PURCHASED_KEY = "aurea_fb_purchased";

function alreadyPurchased(orderId: string): boolean {
  try {
    const ids: string[] = JSON.parse(sessionStorage.getItem(PURCHASED_KEY) ?? "[]");
    if (ids.includes(orderId)) return true;
    sessionStorage.setItem(PURCHASED_KEY, JSON.stringify([...ids.slice(-19), orderId]));
  } catch {
    // Storage blocked (private mode): fall through and track — the eventID still lets Meta dedupe
  }
  return false;
}

// Sends Purchase once per order. The eventID is the order id, which also matches a future server-side Conversions API event.
export function purchase(orderId: string, params: EventParams & { value: number; currency: string }): void {
  if (!enabled() || alreadyPurchased(orderId)) return;
  event("Purchase", params, { eventID: `order-${orderId}` });
}
