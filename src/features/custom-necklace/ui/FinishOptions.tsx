"use client";

import { CHAIN_LENGTHS, CHAIN_STYLES, METALS } from "../options";
import type { BuilderText } from "../i18n";
import type { Draft } from "../hooks/useNecklaceDesign";
import OptionGroup, { sectionTitle } from "./OptionGroup";

export default function FinishOptions({
  draft,
  update,
  t,
  lang,
}: {
  draft: Draft;
  update: (patch: Partial<Draft>) => void;
  t: BuilderText;
  lang: "en" | "ar";
}) {
  return (
    <section className="space-y-5 rounded-2xl border border-[#E4E4E7] bg-white p-5 sm:p-6">
      <h2 className={sectionTitle}>{t.finish_title}</h2>

      <OptionGroup
        label={t.metal_title}
        options={METALS.map((m) => ({ key: m.key, label: m.label[lang] }))}
        value={draft.metal}
        onChange={(metal) => update({ metal })}
        columns="grid-cols-3"
        renderOption={(o) => (
          <span className="flex items-center gap-2">
            <span
              className="h-6 w-6 flex-shrink-0 rounded-full border border-black/10 shadow-inner"
              style={{ background: METALS.find((m) => m.key === o.key)?.swatch }}
            />
            <span className="text-xs font-semibold sm:text-sm">{o.label}</span>
          </span>
        )}
      />

      <OptionGroup
        label={t.chain_title}
        options={CHAIN_STYLES.map((c) => ({ key: c.key, label: c.label[lang], hint: c.hint[lang] }))}
        value={draft.chain}
        onChange={(chain) => update({ chain })}
      />

      <OptionGroup
        label={t.length_title}
        options={CHAIN_LENGTHS.map((l) => ({ key: l.key, label: `${l.key} ${t.cm}`, hint: l.label[lang] }))}
        value={draft.length}
        onChange={(length) => update({ length })}
      />
    </section>
  );
}
