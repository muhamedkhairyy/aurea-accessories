"use client";

import { useState } from "react";
import { Reorder } from "framer-motion";
import { ChevronLeft, ChevronRight, Replace, X } from "lucide-react";
import { ARABIC_CHARM_LETTERS, DECORATIVE_CHARMS, LATIN_CHARM_LETTERS, MAX_CHARMS, charmLabel } from "../options";
import type { BuilderText } from "../i18n";
import type { Draft } from "../hooks/useNecklaceDesign";
import type { CharmItem, CharmSpec } from "../types";
import CharmIcon from "./CharmIcon";
import { groupLabel, sectionTitle } from "./OptionGroup";

const tabClass = (active: boolean) =>
  `rounded-full px-3 py-1 text-xs font-semibold transition-colors ${active ? "bg-[#111111] text-white" : "text-[#71717A] hover:text-[#111111]"}`;

export default function CharmOptions({
  draft,
  t,
  lang,
  addCharm,
  replaceCharm,
  removeCharm,
  moveCharm,
  setCharmOrder,
}: {
  draft: Draft;
  t: BuilderText;
  lang: "en" | "ar";
  addCharm: (spec: CharmSpec, atStart?: boolean) => void;
  replaceCharm: (id: string, spec: CharmSpec) => void;
  removeCharm: (id: string) => void;
  moveCharm: (id: string, delta: -1 | 1) => void;
  setCharmOrder: (charms: CharmItem[]) => void;
}) {
  const [palette, setPalette] = useState<"symbols" | "latin" | "arabic">("symbols");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = draft.charms.find((c) => c.id === selectedId) ?? null;
  const full = draft.charms.length >= MAX_CHARMS;

  const pick = (spec: CharmSpec) => {
    if (selected) {
      replaceCharm(selected.id, spec);
      setSelectedId(null);
    } else {
      // The newest charm goes at the end in reading order: right in English, left in Arabic
      addCharm(spec, lang === "ar");
    }
  };

  const letters = palette === "arabic" ? ARABIC_CHARM_LETTERS : LATIN_CHARM_LETTERS;

  return (
    <section className="space-y-5 rounded-2xl border border-[#E4E4E7] bg-white p-5 sm:p-6">
      <h2 className={sectionTitle}>{t.charms_title}</h2>

      {/* The list reads left to right exactly as the charms hang on the chain, in either language */}
      <div>
        <span className={groupLabel}>{t.charms_selected(draft.charms.length)}</span>
        {draft.charms.length === 0 ? (
          <p className="rounded-xl border border-dashed border-red-200 bg-red-50/40 px-4 py-5 text-center text-xs font-medium text-red-600" role="alert">
            {t.charms_empty}
          </p>
        ) : (
          <Reorder.Group axis="x" values={draft.charms} onReorder={setCharmOrder} dir="ltr" className="flex flex-wrap gap-2">
            {draft.charms.map((charm, i) => {
              const isSelected = charm.id === selectedId;
              return (
                <Reorder.Item
                  key={charm.id}
                  value={charm}
                  className={`group relative flex cursor-grab items-center gap-1 rounded-xl border bg-[#F8F5F2] py-1.5 ps-1 pe-1 active:cursor-grabbing ${
                    isSelected ? "border-[#C9A227] ring-2 ring-[#C9A227]/40" : "border-[#E9E1D6]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => moveCharm(charm.id, -1)}
                    disabled={i === 0}
                    aria-label={`${t.charm_move_left}: ${charmLabel(charm, lang)}`}
                    className="rounded-md p-0.5 text-[#A1A1AA] hover:text-[#111111] disabled:opacity-30"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedId(isSelected ? null : charm.id)}
                    aria-pressed={isSelected}
                    aria-label={`${t.charm_select}: ${charmLabel(charm, lang)}`}
                    title={charmLabel(charm, lang)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#B48A1A] shadow-sm"
                  >
                    <CharmIcon charm={charm} className="h-6 w-6" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveCharm(charm.id, 1)}
                    disabled={i === draft.charms.length - 1}
                    aria-label={`${t.charm_move_right}: ${charmLabel(charm, lang)}`}
                    className="rounded-md p-0.5 text-[#A1A1AA] hover:text-[#111111] disabled:opacity-30"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      removeCharm(charm.id);
                      if (isSelected) setSelectedId(null);
                    }}
                    aria-label={`${t.charm_remove}: ${charmLabel(charm, lang)}`}
                    className="absolute -top-2 -right-2 rounded-full border border-[#E4E4E7] bg-white p-0.5 text-[#71717A] shadow-sm hover:text-red-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Reorder.Item>
              );
            })}
          </Reorder.Group>
        )}
        <p className={`mt-2 flex items-center gap-1.5 text-[11px] ${selected ? "font-semibold text-[#8a6d12]" : "text-[#71717A]"}`} aria-live="polite">
          <Replace className="h-3.5 w-3.5 flex-shrink-0 text-[#C9A227]" />
          {selected ? t.charms_replacing : t.charms_replace_hint}
        </p>
      </div>

      <div>
        <div className="mb-3 flex items-center gap-1" role="tablist">
          <button type="button" role="tab" aria-selected={palette === "symbols"} onClick={() => setPalette("symbols")} className={tabClass(palette === "symbols")}>
            {t.charms_add_symbols}
          </button>
          <button type="button" role="tab" aria-selected={palette === "latin"} onClick={() => setPalette("latin")} className={tabClass(palette === "latin")}>
            {t.charms_add_letters} {t.charms_latin}
          </button>
          <button type="button" role="tab" aria-selected={palette === "arabic"} onClick={() => setPalette("arabic")} className={tabClass(palette === "arabic")}>
            {t.charms_add_letters} {t.charms_arabic}
          </button>
        </div>

        {palette === "symbols" ? (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {DECORATIVE_CHARMS.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => pick({ type: c.key })}
                disabled={full && !selected}
                className="flex flex-col items-center gap-1 rounded-xl border border-[#E4E4E7] bg-white px-2 py-2.5 text-[#B48A1A] transition-colors hover:border-[#C9A227] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <CharmIcon charm={{ type: c.key }} className="h-7 w-7" />
                <span className="text-[11px] font-medium text-[#3F3F46]">{c.label[lang]}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-9" dir={palette === "arabic" ? "rtl" : "ltr"}>
            {letters.map((letter) => (
              <button
                key={letter}
                type="button"
                onClick={() => pick({ type: "letter", letter })}
                disabled={full && !selected}
                className="flex h-10 items-center justify-center rounded-lg border border-[#E4E4E7] bg-white font-serif text-lg font-semibold text-[#111111] transition-colors hover:border-[#C9A227] hover:text-[#8a6d12] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {letter}
              </button>
            ))}
          </div>
        )}
        {full && !selected && <p className="mt-2 text-[11px] font-medium text-[#8a6d12]">{t.charms_max}</p>}
      </div>
    </section>
  );
}
