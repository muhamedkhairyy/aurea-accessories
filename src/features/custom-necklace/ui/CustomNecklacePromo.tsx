"use client";

import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { useShop } from "@/context/ShopContext";
import { builderText } from "../i18n";

// Home-page invitation to the builder. Plain HTML/CSS only: the 3D code loads on /custom, not here.
export default function CustomNecklacePromo() {
  const { language } = useShop();
  const t = builderText[language];
  return (
    <section className="px-4 py-10 md:px-8 md:py-14">
      <div className="relative mx-auto flex max-w-7xl flex-col items-start gap-6 overflow-hidden rounded-3xl bg-[#111111] px-6 py-10 text-[#F8F5F2] md:flex-row md:items-center md:justify-between md:px-12">
        <div aria-hidden className="pointer-events-none absolute -top-24 end-[-60px] h-64 w-64 rounded-full border border-[#C9A227]/30" />
        <div aria-hidden className="pointer-events-none absolute -bottom-28 end-24 h-56 w-56 rounded-full border border-[#C9A227]/20" />
        <div className="relative max-w-xl">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#C9A227]">
            <Sparkles className="h-3.5 w-3.5" />
            {t.promo_kicker}
          </p>
          <h2 className="mt-3 font-serif text-3xl font-bold md:text-4xl">{t.promo_title}</h2>
          <p className="mt-3 text-sm text-[#F8F5F2]/75 md:text-base">{t.promo_desc}</p>
        </div>
        <Link
          href="/custom"
          className="relative inline-flex items-center gap-2 rounded-full bg-[#C9A227] px-7 py-3.5 text-sm font-semibold text-[#111111] shadow-lg transition-colors hover:bg-[#F8F5F2]"
        >
          {t.promo_cta}
          <ArrowRight className="h-4 w-4 rtl:rotate-180" />
        </Link>
      </div>
    </section>
  );
}
