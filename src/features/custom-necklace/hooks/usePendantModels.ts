"use client";

// Builds pendant/charm models off the render path (font loading + shaping are async) and keeps showing
// the last finished model while the next one is being made, so typing never makes the preview flicker.
import { useEffect, useState } from "react";
import { buildCharm, buildNamePendant, type NamePendantInput, type PendantModel } from "../geometry/pendant";
import type { CharmSpec } from "../types";

export function useNamePendant(input: NamePendantInput | null) {
  const key = input ? JSON.stringify([input.text, input.font, input.pendant]) : "";
  const [result, setResult] = useState<{ key: string; model: PendantModel | null; error: boolean } | null>(null);

  useEffect(() => {
    if (!key) return;
    const [text, font, pendant] = JSON.parse(key) as [string, NamePendantInput["font"], NamePendantInput["pendant"]];
    let cancelled = false;
    // A short pause while typing, so we shape the name once rather than on every keystroke
    const timer = setTimeout(() => {
      buildNamePendant({ text, font, pendant })
        .then((model) => !cancelled && setResult({ key, model, error: false }))
        .catch((err) => {
          console.error("Could not build the name pendant", err);
          if (!cancelled) setResult((prev) => ({ key, model: prev?.model ?? null, error: true }));
        });
    }, 140);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [key]);

  return { model: key ? result?.model ?? null : null, pending: !!key && result?.key !== key, error: result?.key === key && result.error };
}

const charmCache = new Map<string, Promise<PendantModel>>();
const charmKey = (c: CharmSpec) => (c.type === "letter" ? `letter:${c.letter}` : c.type);

function loadCharm(spec: CharmSpec) {
  const key = charmKey(spec);
  let p = charmCache.get(key);
  if (!p) {
    p = buildCharm(spec);
    p.catch(() => charmCache.delete(key));
    charmCache.set(key, p);
  }
  return p;
}

// Models for every charm in the list (shared between repeats of the same charm)
export function useCharmModels(charms: CharmSpec[]) {
  const keys = charms.map(charmKey);
  const joined = keys.join("|");
  const [models, setModels] = useState<Record<string, PendantModel>>({});

  useEffect(() => {
    if (!joined) return;
    let cancelled = false;
    const specs: CharmSpec[] = joined.split("|").map((k) => (k.startsWith("letter:") ? { type: "letter", letter: k.slice(7) } : ({ type: k } as CharmSpec)));
    Promise.all(specs.map((s) => loadCharm(s).then((m) => [charmKey(s), m] as const)))
      .then((entries) => !cancelled && setModels((prev) => ({ ...prev, ...Object.fromEntries(entries) })))
      .catch((err) => console.error("Could not build a charm", err));
    return () => {
      cancelled = true;
    };
  }, [joined]);

  return { models: keys.map((k) => models[k] ?? null), pending: keys.some((k) => !models[k]) };
}
