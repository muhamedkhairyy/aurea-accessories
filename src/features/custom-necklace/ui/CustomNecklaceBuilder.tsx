"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Gem, PenLine, Sparkles } from "lucide-react";
import { useShop } from "@/context/ShopContext";
import { formatPrice } from "@/utils/catalog";
import { fromSpec, toSpec } from "../cart";
import { useCustomPricing } from "../hooks/useCustomPricing";
import { useNecklaceDesign } from "../hooks/useNecklaceDesign";
import { builderText } from "../i18n";
import { MAX_NAME_LETTERS, MAX_NAME_WORDS, finalName, nameProblem, textScript } from "../options";
import { fallbackPreview } from "../preview-fallback";
import { MAX_CUSTOM_LINES, priceDesign } from "../pricing";
import type { NecklaceCanvasApi } from "../three/NecklaceCanvas";
import type { NecklaceDesign, NecklaceKind } from "../types";
import CharmOptions from "./CharmOptions";
import FinishOptions from "./FinishOptions";
import NameOptions from "./NameOptions";
import NecklacePreview from "./NecklacePreview";
import PriceCard from "./PriceCard";
import { sectionTitle } from "./OptionGroup";

const SAMPLE_NAME = { en: "Sara", ar: "سارة" };

// What the 3D preview shows while the typed name isn't valid yet: the usable part of it, or a sample name
function previewName(raw: string, lang: "en" | "ar") {
  const text = finalName(raw);
  const script = textScript(text);
  if (!script) return SAMPLE_NAME[lang];
  const keep = script === "arabic" ? /[\u0621-\u063A\u0641-\u064A ]/ : /[A-Za-z ]/;
  const words = [...text].filter((c) => keep.test(c)).join("").trim().split(/ +/).slice(0, MAX_NAME_WORDS);
  let left = MAX_NAME_LETTERS;
  const clipped = words.map((w) => {
    const part = [...w].slice(0, Math.max(left, 0)).join("");
    left -= part.length;
    return part;
  });
  return clipped.filter(Boolean).join(" ") || SAMPLE_NAME[lang];
}

export default function CustomNecklaceBuilder({ editLineId = "" }: { editLineId?: string }) {
  const { language, cart, addCustomToCart, updateCustomLine } = useShop();
  const lang = language;
  const t = builderText[lang];
  const router = useRouter();

  const editing = editLineId ? cart.find((item) => item.custom?.lineId === editLineId) : undefined;
  // A bag line being edited isn't written over the saved draft
  const builder = useNecklaceDesign({ persist: !editLineId });
  const { draft, design, update, load } = builder;
  const { pricing } = useCustomPricing();
  const apiRef = useRef<NecklaceCanvasApi | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; tone: "ok" | "error" } | null>(null);

  // Open the bag line's design once the bag has loaded from storage
  const loadedLine = useRef("");
  const editingSpec = editing?.custom?.spec;
  useEffect(() => {
    if (!editingSpec || loadedLine.current === editLineId) return;
    loadedLine.current = editLineId;
    load(fromSpec(editingSpec));
  }, [editingSpec, editLineId, load]);

  const previewDesign: NecklaceDesign = useMemo(
    () => (design.kind === "name" ? { ...design, text: previewName(design.text, lang) } : design),
    [design, lang],
  );
  const breakdown = useMemo(() => priceDesign(design, pricing), [design, pricing]);

  const problem =
    design.kind === "name"
      ? (() => {
          const p = nameProblem(design.text);
          return p ? t.name_problem[p] : null;
        })()
      : design.charms.length === 0
        ? t.charms_empty
        : null;

  const customLines = cart.filter((item) => item.custom).length;
  const atLimit = !editing && customLines >= MAX_CUSTOM_LINES;
  const disabledReason = problem ?? (atLimit ? t.max_lines : null);

  const submit = async () => {
    if (disabledReason || busy) return;
    setBusy(true);
    setMessage(null);
    const spec = toSpec(design);
    const preview = (await apiRef.current?.capture().catch(() => null)) || fallbackPreview(spec);
    const input = { spec, price: breakdown.total, preview };
    if (editing?.custom) {
      updateCustomLine(editing.custom.lineId, input);
      setBusy(false);
      router.push("/cart");
      return;
    }
    const added = addCustomToCart(input);
    setBusy(false);
    setMessage(added ? { text: t.added, tone: "ok" } : { text: t.max_lines, tone: "error" });
  };

  const actionLabel = editing ? t.update_bag : t.add_to_bag;
  const setKind = (kind: NecklaceKind) => update({ kind });

  return (
    <div className="mx-auto max-w-7xl px-4 pb-28 pt-6 md:px-8 md:pt-10 lg:pb-16">
      <header className="mb-6 max-w-2xl md:mb-8">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#C9A227]">
          <Sparkles className="h-3.5 w-3.5" />
          {t.page_kicker}
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight md:text-4xl">{t.page_title}</h1>
        <p className="mt-2 text-sm text-[#71717A]">{t.page_desc}</p>
      </header>

      {editLineId && editing && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C9A227]/30 bg-[#C9A227]/10 px-4 py-3 text-xs font-semibold text-[#8a6d12]">
          <span className="flex items-center gap-2">
            <PenLine className="h-4 w-4" />
            {t.edit_banner}
          </span>
          <Link href="/custom" className="underline underline-offset-2 hover:text-[#111111]">
            {t.start_new}
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-10">
        {/* Preview: pinned under the header on phones so changes are visible while scrolling the options */}
        <div className="sticky top-[68px] z-10 -mx-4 bg-[#F8F5F2] px-4 pb-2 sm:mx-0 sm:px-0 lg:top-28 lg:self-start lg:bg-transparent lg:pb-0">
          <NecklacePreview design={previewDesign} apiRef={apiRef} t={t} className="h-[42vh] min-h-[260px] w-full sm:h-auto sm:aspect-square" />
        </div>

        <div className="space-y-5">
          <section className="space-y-3">
            <h2 className={sectionTitle}>{t.type_title}</h2>
            <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label={t.type_title}>
              {(
                [
                  ["name", t.type_name, t.type_name_desc, PenLine],
                  ["charm", t.type_charm, t.type_charm_desc, Gem],
                ] as const
              ).map(([kind, title, desc, Icon]) => {
                const selected = draft.kind === kind;
                return (
                  <button
                    key={kind}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setKind(kind)}
                    className={`rounded-2xl border p-4 text-start transition-all ${
                      selected ? "border-[#C9A227] bg-white ring-2 ring-[#C9A227]/40 shadow-sm" : "border-[#E4E4E7] bg-white/60 hover:border-[#C9A227]/60"
                    }`}
                  >
                    <Icon className={`h-5 w-5 ${selected ? "text-[#C9A227]" : "text-[#A1A1AA]"}`} />
                    <span className="mt-2 block font-serif text-base font-semibold">{title}</span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-[#71717A]">{desc}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {draft.kind === "name" ? (
            <NameOptions draft={draft} update={update} previewText={previewDesign.kind === "name" ? previewDesign.text : ""} t={t} lang={lang} />
          ) : (
            <CharmOptions
              draft={draft}
              t={t}
              lang={lang}
              addCharm={builder.addCharm}
              replaceCharm={builder.replaceCharm}
              removeCharm={builder.removeCharm}
              moveCharm={builder.moveCharm}
              setCharmOrder={builder.setCharmOrder}
            />
          )}

          <FinishOptions draft={draft} update={update} t={t} lang={lang} />

          <PriceCard
            breakdown={breakdown}
            approved={pricing.approved}
            t={t}
            lang={lang}
            actionLabel={actionLabel}
            busy={busy}
            disabledReason={disabledReason}
            message={message}
            onAction={submit}
          />
        </div>
      </div>

      {/* Phones: price and add button always in reach */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E4E4E7] bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-[#71717A]">{t.price_title}</p>
            <p className="font-serif text-lg font-bold leading-tight">{formatPrice(breakdown.total, lang)}</p>
          </div>
          <button
            type="button"
            onClick={submit}
            disabled={busy || !!disabledReason}
            title={disabledReason ?? undefined}
            className="rounded-full bg-[#111111] px-6 py-3 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-[#C9A227] disabled:opacity-50"
          >
            {busy ? t.adding : disabledReason ? t.fix_first : actionLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
