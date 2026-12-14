// TikTok Pixel helpers. The base code (app/layout.tsx) loads the pixel and sends page views; the shop
// events come from here so their values are clean: value is a plain number, phone_number is E.164 and hashed.
// Every function is a no-op on the server.

import { CURRENCY, sha256, toE164Phone, toPrice } from "@/lib/tracking";

// https://business-api.tiktok.com/portal/docs?id=1739585700402178
export type TtqEvent = "ViewContent" | "AddToCart" | "InitiateCheckout" | "AddPaymentInfo" | "PlaceAnOrder" | "CompletePayment";

export interface TtqContent {
  content_id: string;
  content_name?: string;
  content_category?: string;
  quantity?: number;
  price?: number;
}

export interface TtqParams {
  value?: number;
  currency?: string;
  content_type?: "product" | "product_group";
  contents?: TtqContent[];
}

export interface TtqUser {
  phone_number?: string;
  email?: string;
  external_id?: string;
}

// The pixel's command queue: TikTok's base code turns this array into the ttq object and replays what it holds
export interface Ttq extends Array<unknown> {
  track?: (event: TtqEvent, params?: TtqParams, options?: { event_id?: string }) => void;
  identify?: (user: TtqUser) => void;
  page?: () => void;
}

// What callers pass: prices may come in any shape, they leave here as numbers
export interface EventInput {
  value?: unknown;
  contents?: (Omit<TtqContent, "price"> & { price?: unknown })[];
}

// Calls a pixel method, or queues it when the base code hasn't run yet (an effect on first render can beat it)
function call(method: "track" | "identify", ...args: unknown[]): void {
  if (typeof window === "undefined") return;
  const ttq = (window.ttq ??= [] as unknown as Ttq);
  const fn = ttq[method] as ((...a: unknown[]) => void) | undefined;
  if (typeof fn === "function") fn.apply(ttq, args);
  else ttq.push([method, ...args]);
}

export function track(name: TtqEvent, input: EventInput = {}, eventId?: string): void {
  const value = toPrice(input.value);
  const params: TtqParams = {
    currency: CURRENCY,
    content_type: "product",
    ...(value !== undefined && { value }),
    ...(input.contents && {
      contents: input.contents.map(({ price, ...content }) => {
        const p = toPrice(price);
        return p === undefined ? content : { ...content, price: p };
      }),
    }),
  };
  call("track", name, params, eventId ? { event_id: eventId } : undefined);
}

// Tells TikTok who the shopper is, so it can match the events to their account. The number is sent only as
// the SHA-256 of its E.164 form; nothing is sent when there isn't a valid number.
export async function identify(phone: unknown): Promise<void> {
  const e164 = toE164Phone(phone);
  if (!e164) return;
  const hashed = await sha256(e164);
  if (hashed) call("identify", { phone_number: hashed });
}

// Orders already reported in this tab, so a repeated call for one order never counts twice
const ORDERED_KEY = "aurea_tt_ordered";

function alreadyOrdered(orderId: string): boolean {
  try {
    const ids: string[] = JSON.parse(sessionStorage.getItem(ORDERED_KEY) ?? "[]");
    if (ids.includes(orderId)) return true;
    sessionStorage.setItem(ORDERED_KEY, JSON.stringify([...ids.slice(-19), orderId]));
  } catch {
    // Storage blocked (private mode): fall through and track — the event_id still lets TikTok dedupe
  }
  return false;
}

// Identifies the shopper, then sends PlaceAnOrder and CompletePayment once per order. The event ids are the
// order id, which also matches a future server-side Events API event.
export async function completeOrder(orderId: string, input: EventInput, phone: unknown): Promise<void> {
  if (typeof window === "undefined" || alreadyOrdered(orderId)) return;
  await identify(phone);
  track("PlaceAnOrder", input, `order-${orderId}`);
  track("CompletePayment", input, `payment-${orderId}`);
}
