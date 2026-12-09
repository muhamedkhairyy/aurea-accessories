"use client";

import { useEffect, useState } from "react";
import { Link2 } from "lucide-react";
import { FONTS, FONT_STYLES, MAX_NAME_LETTERS, PENDANT_STYLES, fontUrl, nameLetterCount, nameProblem, textScript, tidyName } from "../options";
import type { BuilderText } from "../i18n";
import type { Draft } from "../hooks/useNecklaceDesign";
import type { TextScript } from "../types";
import OptionGroup, { sectionTitle } from "./OptionGroup";

const loadedFaces = new Set<string>();

// Registers the pendant fonts with the browser so the lettering choices preview in the real typeface
function useFontPreviews(script: TextScript) {
  const [, setReady] = useState(0);
  useEffect(() => {
    let cancelled = false;
    for (const style of FONT_STYLES) {
      const f = FONTS[style.key][script];
      if (loadedFaces.has(f.family)) continue;
      loadedFaces.add(f.family);
      const face = new FontFace(f.family, `url(${fontUrl(f)})`, f.weight ? { weight: String(f.weight) } : {});
      face
        .load()
        .then((loaded) => {
          document.fonts.add(loaded);
          if (!cancelled) setReady((n) => n + 1);
        })
        .catch(() => loadedFaces.delete(f.family));
    }
    return () => {
      cancelled = true;
    };
  }, [script]);
}

export default function NameOptions({
  draft,
  update,
  previewText,
  t,
  lang,
}: {
  draft: Draft;
  update: (patch: Partial<Draft>) => void;
  previewText: string;
  t: BuilderText;
  lang: "en" | "ar";
}) {
  const problem = nameProblem(draft.text);
  const script = textScript(previewText) ?? "latin";
  useFontPreviews(script);
  const count = nameLetterCount(draft.text);
  const showProblem = problem && (problem !== "empty" || draft.text.length > 0);

  return (
    <section className="space-y-5 rounded-2xl border border-[#E4E4E7] bg-white p-5 sm:p-6">
      <h2 className={sectionTitle}>{t.name_title}</h2>

      <div>
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <label htmlFor="custom-name" className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            {t.name_label}
          </label>
          <span className={`text-[11px] ${count > MAX_NAME_LETTERS ? "text-red-600" : "text-[#A1A1AA]"}`}>{t.name_counter(count)}</span>
        </div>
        <input
          id="custom-name"
          type="text"
          dir="auto"
          autoComplete="off"
          spellCheck={false}
          maxLength={40}
          value={draft.text}
          placeholder={t.name_placeholder}
          onChange={(e) => update({ text: tidyName(e.target.value) })}
          aria-invalid={!!showProblem}
          aria-describedby="custom-name-help"
          className={`w-full rounded-xl border bg-white px-4 py-3 text-lg outline-none transition-all focus:border-[#C9A227] focus:ring-1 focus:ring-[#C9A227] ${
            showProblem ? "border-red-300" : "border-[#E4E4E7]"
          }`}
        />
        <p id="custom-name-help" role={showProblem ? "alert" : undefined} className={`mt-1.5 text-xs ${showProblem ? "font-medium text-red-600" : "text-[#71717A]"}`}>
          {showProblem ? t.name_problem[problem] : problem === "empty" ? t.name_problem.empty : "\u00a0"}
        </p>
      </div>

      <OptionGroup
        label={t.font_title}
        options={FONT_STYLES.map((f) => ({ key: f.key, label: f.label[lang] }))}
        value={draft.font}
        onChange={(font) => update({ font })}
        columns="grid-cols-3"
        renderOption={(o, selected) => {
          const f = FONTS[o.key][script];
          return (
            <span className="flex flex-col items-center gap-1 py-1 text-center">
              <span
                dir="auto"
                className={`block w-full truncate text-xl leading-tight sm:text-2xl ${selected ? "text-[#8a6d12]" : "text-[#111111]"}`}
                style={{ fontFamily: `${f.family}, var(--font-playfair), serif`, fontWeight: f.weight }}
              >
                {previewText}
              </span>
              <span className="text-[11px] font-semibold text-[#71717A]">{o.label}</span>
            </span>
          );
        }}
      />

      <div>
        <OptionGroup
          label={t.pendant_title}
          options={PENDANT_STYLES.map((p) => ({ key: p.key, label: p.label[lang], hint: p.hint[lang] }))}
          value={draft.pendant}
          onChange={(pendant) => update({ pendant })}
        />
        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[#71717A]">
          <Link2 className="h-3.5 w-3.5 text-[#C9A227]" />
          {t.joined_note}
        </p>
      </div>
    </section>
  );
}
