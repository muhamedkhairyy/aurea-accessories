"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "@/components/ui/SafeImage";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Expand, MessageCircleHeart, Quote, ShieldCheck, Star, X } from "lucide-react";
import { useShop } from "@/context/ShopContext";
import { translations } from "@/utils/translations";
import { REVIEW_IMAGES } from "@/utils/reviews";
import { isOptimizable } from "@/utils/catalog";

// Alternating tilts give the grid a pinned-photo look; cards straighten on hover
const TILTS = ["lg:-rotate-2", "lg:rotate-1", "lg:-rotate-1", "lg:rotate-2", "lg:-rotate-1"];

// Screenshots bundled with the store, shown only until the dashboard answers (or if it's down)
const FALLBACK_IMAGES = REVIEW_IMAGES;

// Local files and Unsplash go through Next's optimizer; dashboard uploads (Vercel Blob) and other hosts load as-is
const optimizable = (src: string) => src.startsWith("/") || isOptimizable(src);

// Grid of real customer chat screenshots, managed from the dashboard, with a full-screen viewer
export default function CustomerReviews() {
  const { language, reviewsSection } = useShop();
  const t = translations[language];
  const isRtl = language === "ar";

  // Dashboard content when it's loaded; empty dashboard fields fall back to the built-in text
  const heading = reviewsSection?.heading[language];
  const eyebrow = heading?.eyebrow || t.reviews_tag;
  const title = heading?.title || t.reviews_title;
  const subtitle = heading?.subtitle || t.reviews_subtitle;
  const images = reviewsSection ? reviewsSection.items.filter((it) => it.visible).map((it) => it.image) : FALLBACK_IMAGES;
  const hidden = (reviewsSection && !reviewsSection.showSection) || images.length === 0;

  const [pickedIndex, setOpenIndex] = useState<number | null>(null);
  const total = images.length;
  // Clamped, since the dashboard can remove reviews while the viewer is open
  const openIndex = pickedIndex === null || total === 0 ? null : Math.min(pickedIndex, total - 1);

  const close = useCallback(() => setOpenIndex(null), []);
  const showNext = useCallback(() => setOpenIndex((i) => (i === null ? i : (i + 1) % total)), [total]);
  const showPrev = useCallback(() => setOpenIndex((i) => (i === null ? i : (i - 1 + total) % total)), [total]);

  // Keyboard controls and scroll lock while the viewer is open
  useEffect(() => {
    if (openIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      // Arrow keys follow the screen direction: in RTL, ArrowLeft moves forward
      if (e.key === "ArrowRight") (isRtl ? showPrev : showNext)();
      if (e.key === "ArrowLeft") (isRtl ? showNext : showPrev)();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [openIndex, isRtl, close, showNext, showPrev]);

  const BackChevron = isRtl ? ChevronRight : ChevronLeft;
  const ForwardChevron = isRtl ? ChevronLeft : ChevronRight;

  if (hidden) return null;
  const openSrc = openIndex !== null ? images[openIndex] : "";

  return (
    <section id="reviews" className="relative py-20 bg-[#F8F5F2] overflow-hidden">
      {/* Soft gold glow behind the grid */}
      <div className="pointer-events-none absolute -top-32 left-1/2 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-[#C9A227]/10 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 md:px-8">
        {/* Header */}
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C9A227]/30 bg-white px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#C9A227]">
            <MessageCircleHeart className="h-4 w-4" />
            {eyebrow}
          </span>
          <h2 className="mt-4 font-serif text-3xl md:text-4xl font-extrabold tracking-tight text-[#111111]">
            {title}
          </h2>
          {subtitle && <p className="mt-3 text-sm text-[#71717A]">{subtitle}</p>}
          <div className="mt-4 flex items-center justify-center gap-2">
            <div className="flex text-[#C9A227]">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="h-4 w-4 fill-current" />
              ))}
            </div>
            <span className="text-sm font-black text-[#111111]" dir="ltr">5.0</span>
          </div>
        </div>

        {/* Review cards */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-5">
          {images.map((src, idx) => (
            <button
              key={`${idx}-${src}`}
              type="button"
              onClick={() => setOpenIndex(idx)}
              aria-label={`${t.reviews_open} ${idx + 1}`}
              className={`group relative flex flex-col rounded-2xl bg-white p-2 text-start shadow-[0_10px_30px_-12px_rgba(17,17,17,0.18)] ring-1 ring-[#E4E4E7]/70 transition-all duration-500 ease-out hover:z-10 hover:-translate-y-1.5 hover:rotate-0 hover:shadow-[0_20px_40px_-12px_rgba(201,162,39,0.35)] hover:ring-[#C9A227]/50 cursor-zoom-in ${TILTS[idx % TILTS.length]}`}
            >
              {/* Gold quote mark pinned to the corner */}
              <span className="absolute -top-3 end-3 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-[#C9A227] text-white shadow-md">
                <Quote className="h-3.5 w-3.5 fill-current" />
              </span>

              <div className="relative aspect-square overflow-hidden rounded-xl bg-[#F8F5F2]">
                <Image
                  src={src}
                  alt={`${title} ${idx + 1}`}
                  fill
                  sizes="(min-width: 1024px) 240px, (min-width: 640px) 33vw, 50vw"
                  unoptimized={!optimizable(src)}
                  className="object-cover object-top transition-transform duration-700 group-hover:scale-105"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-[#111111]/40 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-[#111111]">
                    <Expand className="h-3.5 w-3.5" />
                    {t.reviews_open}
                  </span>
                </span>
              </div>

              {/* Caption strip */}
              <div className="flex items-center justify-between gap-2 px-1.5 pb-1 pt-2.5">
                <div className="flex text-[#C9A227]">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-3 w-3 fill-current" />
                  ))}
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#71717A]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#C9A227]" />
                  <span>{t.social_verified}</span>
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Full-screen viewer */}
      <AnimatePresence>
        {openIndex !== null && openSrc && (
          <motion.div
            key="review-viewer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#111111]/90 backdrop-blur-sm p-4"
            onClick={close}
            role="dialog"
            aria-modal="true"
            aria-label={title}
          >
            <button
              onClick={close}
              className="absolute top-4 end-4 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20 transition-colors cursor-pointer"
              aria-label={t.reviews_close}
            >
              <X className="h-5 w-5" />
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                showPrev();
              }}
              className="absolute start-2 sm:start-6 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20 transition-colors cursor-pointer"
              aria-label={t.reviews_prev}
            >
              <BackChevron className="h-6 w-6" />
            </button>

            <motion.div
              key={openIndex}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.2 }}
              className="rounded-3xl bg-white p-3 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Same square, top-aligned crop as the card, so the opened picture matches what was clicked */}
              <div className="relative aspect-square w-[min(80vh,calc(100vw-8rem))] overflow-hidden rounded-2xl bg-[#F8F5F2]">
                <Image
                  src={openSrc}
                  alt={`${title} ${openIndex + 1}`}
                  fill
                  sizes="(min-width: 640px) 560px, 90vw"
                  unoptimized={!optimizable(openSrc)}
                  className="object-cover object-top"
                  priority
                />
              </div>
            </motion.div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                showNext();
              }}
              className="absolute end-2 sm:end-6 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20 transition-colors cursor-pointer"
              aria-label={t.reviews_next}
            >
              <ForwardChevron className="h-6 w-6" />
            </button>

            <span className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white" dir="ltr">
              {openIndex + 1} / {total}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
