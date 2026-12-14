import type { Fbq } from "@/lib/fpixel";
import type { Ttq } from "@/lib/tiktok";

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
    fbq?: Fbq;
    _fbq?: Fbq;
    ttq?: Ttq;
  }
}
