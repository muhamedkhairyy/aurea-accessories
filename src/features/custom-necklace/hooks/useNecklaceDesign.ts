"use client";

// The builder's state: both necklace types' choices at once (so switching type loses nothing), saved as a
// draft in localStorage so a design survives leaving the page and coming back.
import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { newId } from "../cart";
import {
  CHAIN_LENGTHS,
  CHAIN_STYLES,
  DECORATIVE_CHARMS,
  FONT_STYLES,
  MAX_CHARMS,
  METALS,
  PENDANT_STYLES,
  isCharmLetter,
  tidyName,
} from "../options";
import type { CharmItem, CharmSpec, NecklaceDesign, NecklaceKind } from "../types";

const DRAFT_KEY = "aurea_custom_draft";

export interface Draft {
  kind: NecklaceKind;
  text: string;
  font: (typeof FONT_STYLES)[number]["key"];
  pendant: (typeof PENDANT_STYLES)[number]["key"];
  charms: CharmItem[];
  metal: (typeof METALS)[number]["key"];
  chain: (typeof CHAIN_STYLES)[number]["key"];
  length: (typeof CHAIN_LENGTHS)[number]["key"];
}

const withId = (spec: CharmSpec): CharmItem => ({ ...spec, id: newId() });

const DEFAULT_DRAFT: Draft = {
  kind: "name",
  text: "",
  font: "script",
  pendant: "underline",
  charms: [{ type: "letter", letter: "S" }, { type: "heart" }, { type: "star" }].map((c) => withId(c as CharmSpec)),
  metal: "gold",
  chain: "cable",
  length: 45,
};

const oneOf = <T>(list: { key: T }[], v: unknown, fallback: T): T => (list.some((o) => o.key === v) ? (v as T) : fallback);

function validCharm(c: unknown): CharmSpec | null {
  if (!c || typeof c !== "object") return null;
  const { type, letter } = c as { type?: unknown; letter?: unknown };
  if (type === "letter") return typeof letter === "string" && isCharmLetter(letter) ? { type, letter } : null;
  return DECORATIVE_CHARMS.some((d) => d.key === type) ? ({ type } as CharmSpec) : null;
}

// Reads a stored draft or design, keeping only values the builder still offers
export function sanitizeDraft(raw: unknown, base: Draft = DEFAULT_DRAFT): Draft {
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Record<string, unknown>;
  const charms = Array.isArray(r.charms)
    ? r.charms.map(validCharm).filter((c): c is CharmSpec => !!c).slice(0, MAX_CHARMS).map(withId)
    : base.charms;
  return {
    kind: r.kind === "charm" ? "charm" : r.kind === "name" ? "name" : base.kind,
    text: typeof r.text === "string" ? tidyName(r.text) : base.text,
    font: oneOf(FONT_STYLES, r.font, base.font),
    pendant: oneOf(PENDANT_STYLES, r.pendant, base.pendant),
    charms,
    metal: oneOf(METALS, r.metal, base.metal),
    chain: oneOf(CHAIN_STYLES, r.chain, base.chain),
    length: oneOf(CHAIN_LENGTHS, r.length, base.length),
  };
}

export function designOf(d: Draft): NecklaceDesign {
  const common = { metal: d.metal, chain: d.chain, length: d.length };
  return d.kind === "name"
    ? { kind: "name", text: d.text, font: d.font, pendant: d.pendant, ...common }
    : { kind: "charm", charms: d.charms, ...common };
}

// The draft lives in a small store outside React, read with useSyncExternalStore: the server (and the first
// client render) see the default design, then the saved one appears — no hydration mismatch.
interface DraftStore {
  get: () => Draft;
  set: (change: (d: Draft) => Draft) => void;
  subscribe: (listener: () => void) => () => void;
}

function createDraftStore(persist: boolean): DraftStore {
  let value: Draft | null = null;
  const listeners = new Set<() => void>();
  const get = () => {
    if (value) return value;
    value = DEFAULT_DRAFT;
    if (persist) {
      try {
        const saved = localStorage.getItem(DRAFT_KEY);
        if (saved) value = sanitizeDraft(JSON.parse(saved));
      } catch (e) {
        console.warn("Ignoring an unreadable saved design", e);
      }
    }
    return value;
  };
  return {
    get,
    set: (change) => {
      const next = change(get());
      if (next === value) return;
      value = next;
      if (persist) {
        const { charms, ...rest } = next;
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...rest, charms: charms.map((c) => (c.type === "letter" ? { type: c.type, letter: c.letter } : { type: c.type })) }));
      }
      listeners.forEach((l) => l());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

// One saved draft for the whole visit (and across visits via localStorage)
let savedDraftStore: DraftStore | null = null;
const serverDraft = () => DEFAULT_DRAFT;

export function useNecklaceDesign({ persist = true }: { persist?: boolean } = {}) {
  // Editing a bag line uses a throwaway store, so the saved draft isn't overwritten
  const [ownStore] = useState(() => (persist ? null : createDraftStore(false)));
  const store = ownStore ?? (savedDraftStore ??= createDraftStore(true));
  const draft = useSyncExternalStore(store.subscribe, store.get, serverDraft);
  const set = store.set;

  const update = useCallback((patch: Partial<Draft>) => set((d) => ({ ...d, ...patch })), [set]);

  // Load a whole design (e.g. a bag line being edited), keeping the other type's choices
  const load = useCallback((design: NecklaceDesign) => set((d) => sanitizeDraft(design, d)), [set]);
  const reset = useCallback(() => set(() => ({ ...DEFAULT_DRAFT, charms: DEFAULT_DRAFT.charms.map((c) => ({ ...c, id: newId() })) })), [set]);

  // New charms go at the end in reading order: the right in English, the left in Arabic
  const addCharm = useCallback(
    (spec: CharmSpec, atStart = false) =>
      set((d) => (d.charms.length >= MAX_CHARMS ? d : { ...d, charms: atStart ? [withId(spec), ...d.charms] : [...d.charms, withId(spec)] })),
    [set],
  );
  const replaceCharm = useCallback((id: string, spec: CharmSpec) => set((d) => ({ ...d, charms: d.charms.map((c) => (c.id === id ? { ...spec, id } : c)) })), [set]);
  const removeCharm = useCallback((id: string) => set((d) => ({ ...d, charms: d.charms.filter((c) => c.id !== id) })), [set]);
  const moveCharm = useCallback(
    (id: string, delta: -1 | 1) =>
      set((d) => {
        const i = d.charms.findIndex((c) => c.id === id);
        const j = i + delta;
        if (i < 0 || j < 0 || j >= d.charms.length) return d;
        const charms = [...d.charms];
        [charms[i], charms[j]] = [charms[j], charms[i]];
        return { ...d, charms };
      }),
    [set],
  );
  const setCharmOrder = useCallback((charms: CharmItem[]) => set((d) => ({ ...d, charms })), [set]);

  const design = useMemo(() => designOf(draft), [draft]);

  return { draft, design, update, load, reset, addCharm, replaceCharm, removeCharm, moveCharm, setCharmOrder };
}
