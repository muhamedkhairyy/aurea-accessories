"use client";

import Image from "@/components/ui/SafeImage";
import { Gift, Minus, Plus } from "lucide-react";
import { formatPrice } from "@/utils/catalog";
import { boxCount, boxImageOptimizable, type BoxCounts, type GiftBoxConfig } from "./gift-boxes";

// Product page: "Add gift boxes" — any mix of the colors the dashboard offers, e.g. 1 pink + 2 black,
// up to one box per piece in all
export default function GiftBoxPicker({
  config,
  boxes,
  onChange,
  pieces,
  language,
}: {
  config: GiftBoxConfig;
  boxes: BoxCounts; // count per color; missing = none
  onChange: (boxes: BoxCounts) => void;
  pieces: number; // the product quantity: the most boxes allowed in all
  language: "en" | "ar";
}) {
  const ar = language === "ar";
  const price = config.price > 0 ? formatPrice(config.price, language) : ar ? "مجاناً" : "Free";
  const total = boxCount(boxes);
  const full = total >= pieces;

  const set = (key: string, n: number) => {
    const others = { ...boxes };
    delete others[key];
    if (n > (boxes[key] ?? 0) && full) return; // one box per piece at most
    onChange(n > 0 ? { ...boxes, [key]: n } : others);
  };

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#71717A]">
          <Gift className="h-3.5 w-3.5 text-[#C9A227]" />
          {ar ? "أضيفي علب هدايا" : "Add gift boxes"}
        </span>
        <span className="text-xs font-semibold text-[#111111]">
          {config.price > 0 ? (ar ? `+${price} للعلبة` : `+${price} per box`) : price}
        </span>
      </div>
      <p className="mt-1 text-[11px] text-[#71717A]">
        {ar
          ? "اضغطي على العلبة لإضافتها ثم اختاري العدد. يمكنك المزج بين الألوان"
          : "Tap a box to add it, then choose how many. You can mix colors"}
      </p>

      <div className="mt-2.5 grid grid-cols-4 gap-2">
        {config.boxes.map((box) => {
          const n = boxes[box.key] ?? 0;
          const name = box.name[language];
          return (
            <div key={box.key} className="text-center">
              {/* The counter sits on the card: shown on hover / keyboard focus, and on touch screens once the color is picked */}
              <div
                className={`group relative aspect-square w-full overflow-hidden rounded-xl border-2 bg-[#F5F5F5] transition-all ${
                  n > 0 ? "border-[#C9A227] ring-2 ring-[#C9A227]/20" : "border-transparent hover:border-[#E4E4E7]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => n === 0 && set(box.key, 1)}
                  disabled={n === 0 && full}
                  aria-pressed={n > 0}
                  aria-label={ar ? `علبة ${name}` : `${name} box`}
                  className="absolute inset-0 disabled:cursor-not-allowed"
                >
                  <Image src={box.image} alt="" fill sizes="120px" className="object-cover" unoptimized={!boxImageOptimizable(box.image)} />
                </button>
                {n > 0 && (
                  <span className="pointer-events-none absolute end-1 top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#C9A227] px-1 text-[11px] font-bold text-white transition-opacity group-hover:opacity-0 group-focus-within:opacity-0">
                    {n}
                  </span>
                )}
                <div
                  className={`absolute inset-x-1 bottom-1 flex items-center justify-between rounded-full bg-white/95 px-1 py-0.5 shadow-sm transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 ${
                    n > 0 ? "opacity-0 pointer-coarse:opacity-100" : "opacity-0"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => set(box.key, n - 1)}
                    disabled={n === 0}
                    className="p-1 text-[#71717A] hover:text-[#111111] disabled:opacity-30"
                    aria-label={ar ? `علبة ${name} أقل` : `Fewer ${name} boxes`}
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="text-xs font-semibold text-[#111111]">{n}</span>
                  <button
                    type="button"
                    onClick={() => set(box.key, n + 1)}
                    disabled={full}
                    className="p-1 text-[#71717A] hover:text-[#111111] disabled:opacity-30"
                    aria-label={ar ? `علبة ${name} أكثر` : `More ${name} boxes`}
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>
              <span className="mt-1 block text-[11px] font-medium">{name}</span>
            </div>
          );
        })}
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#71717A]">
        <span>
          {total === 0
            ? ar
              ? "بدون علب هدايا"
              : "No gift boxes"
            : config.price > 0
              ? `${ar ? `${total} علب` : `${total} box${total === 1 ? "" : "es"}`} × ${price} = ${formatPrice(config.price * total, language)}`
              : ar
                ? `${total} علب`
                : `${total} box${total === 1 ? "" : "es"}`}
          {full && total > 0 && (
            <span className="text-[#A1A1AA]">{ar ? ` · علبة لكل قطعة كحد أقصى (${pieces})` : ` · up to one per piece (${pieces})`}</span>
          )}
        </span>
        {total > 0 && (
          <button type="button" onClick={() => onChange({})} className="font-semibold text-[#8a6d12] underline underline-offset-2 hover:text-[#111111]">
            {ar ? "بدون علب" : "No boxes"}
          </button>
        )}
      </div>
    </div>
  );
}
