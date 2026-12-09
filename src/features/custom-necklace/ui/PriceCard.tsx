"use client";

import { AlertTriangle, Hammer, Loader2, ShoppingBag } from "lucide-react";
import { formatPrice } from "@/utils/catalog";
import type { BuilderText } from "../i18n";
import type { PriceBreakdown } from "../pricing";

export default function PriceCard({
  breakdown,
  approved,
  t,
  lang,
  actionLabel,
  busy,
  disabledReason,
  message,
  onAction,
}: {
  breakdown: PriceBreakdown;
  approved: boolean;
  t: BuilderText;
  lang: "en" | "ar";
  actionLabel: string;
  busy: boolean;
  disabledReason: string | null;
  message: { text: string; tone: "ok" | "error" } | null;
  onAction: () => void;
}) {
  return (
    <section className="space-y-4 rounded-2xl border border-[#E4E4E7] bg-white p-5 sm:p-6">
      <h2 className="font-serif text-lg font-semibold">{t.price_title}</h2>
      <dl className="space-y-1.5 text-sm text-[#71717A]">
        {breakdown.lines.map((line) => (
          <div key={line.key} className="flex justify-between gap-3">
            <dt>
              {t.price_lines[line.key]}
              {line.count ? ` × ${line.count}` : ""}
            </dt>
            <dd className="font-medium text-[#111111]">{line.key !== "base" && line.amount > 0 ? "+" : ""}{formatPrice(line.amount, lang)}</dd>
          </div>
        ))}
        <div className="flex justify-between border-t border-[#F5F5F5] pt-3 text-base font-bold text-[#111111]">
          <dt>{lang === "ar" ? "الإجمالي" : "Total"}</dt>
          <dd>{formatPrice(breakdown.total, lang)}</dd>
        </div>
      </dl>

      {!approved && (
        <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-800">
          <AlertTriangle className="mt-px h-3.5 w-3.5 flex-shrink-0" />
          {t.price_unapproved}
        </p>
      )}

      <button
        type="button"
        onClick={onAction}
        disabled={busy || !!disabledReason}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-[#111111] py-3.5 text-sm font-semibold tracking-wide text-white shadow-lg transition-all hover:bg-[#C9A227] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShoppingBag className="h-4 w-4" />}
        <span>{busy ? t.adding : actionLabel}</span>
      </button>
      {disabledReason && !busy && <p className="text-center text-xs font-medium text-[#71717A]">{disabledReason}</p>}
      {message && (
        <p role="status" className={`text-center text-xs font-semibold ${message.tone === "ok" ? "text-[#8a6d12]" : "text-red-600"}`}>
          {message.text}
        </p>
      )}
      <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#71717A]">
        <Hammer className="h-3.5 w-3.5 text-[#C9A227]" />
        {t.made_to_order}
      </p>
    </section>
  );
}
