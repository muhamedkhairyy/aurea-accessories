"use client";

import type { ReactNode } from "react";

export const sectionTitle = "font-serif text-lg font-semibold text-[#111111]";
export const groupLabel = "mb-2 block text-xs font-semibold uppercase tracking-wider text-[#71717A]";

// A row of choice "chips" (one can be picked), styled like the site's variant pickers
export default function OptionGroup<K extends string | number>({
  label,
  options,
  value,
  onChange,
  columns = "grid-cols-2 sm:grid-cols-4",
  renderOption,
}: {
  label: string;
  options: { key: K; label: string; hint?: string }[];
  value: K;
  onChange: (key: K) => void;
  columns?: string;
  renderOption?: (option: { key: K; label: string; hint?: string }, selected: boolean) => ReactNode;
}) {
  return (
    <div>
      <span className={groupLabel}>{label}</span>
      <div role="radiogroup" aria-label={label} className={`grid gap-2 ${columns}`}>
        {options.map((o) => {
          const selected = o.key === value;
          return (
            <button
              key={String(o.key)}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(o.key)}
              className={`rounded-xl border px-3 py-2.5 text-start text-sm transition-all ${
                selected
                  ? "border-[#C9A227] bg-[#C9A227]/10 text-[#111111] ring-1 ring-[#C9A227]"
                  : "border-[#E4E4E7] bg-white text-[#3F3F46] hover:border-[#C9A227]/60"
              }`}
            >
              {renderOption ? (
                renderOption(o, selected)
              ) : (
                <>
                  <span className="block font-semibold">{o.label}</span>
                  {o.hint && <span className="mt-0.5 block text-[11px] leading-snug text-[#71717A]">{o.hint}</span>}
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
