// "Customer reviews" section content, managed from the Aurèa dashboard (GET /api/content/reviews)
import { DASHBOARD_API_URL, resolveImage } from "@/utils/catalog";

type Lang = "en" | "ar";

export interface ReviewItem {
  id: string;
  image: string; // absolute URL, ready for <Image>
  visible: boolean;
}

export interface ReviewsSection {
  showSection: boolean;
  heading: Record<Lang, { eyebrow: string; title: string; subtitle: string }>;
  items: ReviewItem[];
}

export async function fetchReviewsSection(): Promise<ReviewsSection> {
  const res = await fetch(`${DASHBOARD_API_URL}/api/content/reviews`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Reviews section request failed (${res.status})`);
  const section: ReviewsSection = (await res.json()).section;
  // Uploaded screenshots come back as /uploads/… paths on the dashboard
  return { ...section, items: section.items.map((it) => ({ ...it, image: resolveImage(it.image) })) };
}
