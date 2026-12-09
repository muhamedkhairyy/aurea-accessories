// Every choice the builder offers, with display labels, plus the rules a name must follow.
// The dashboard (aurea-dashboard/src/custom-rules.js) applies the same rules again when an order arrives.
import type {
  ChainLength,
  ChainStyle,
  CharmSpec,
  DecorativeCharm,
  FontStyle,
  MetalKey,
  PendantStyle,
  TextScript,
} from "./types";

type Label = { en: string; ar: string };

export const METALS: { key: MetalKey; label: Label; hex: string; swatch: string }[] = [
  { key: "gold", label: { en: "Gold", ar: "ذهبي" }, hex: "#E3BF6A", swatch: "linear-gradient(135deg,#F6E2A6,#C9A227 55%,#9C7A14)" },
  { key: "silver", label: { en: "Silver", ar: "فضي" }, hex: "#D9DCE1", swatch: "linear-gradient(135deg,#FFFFFF,#C9CDD3 55%,#8E949C)" },
  { key: "rose-gold", label: { en: "Rose gold", ar: "ذهبي وردي" }, hex: "#E7A98F", swatch: "linear-gradient(135deg,#F9D9CB,#D9967A 55%,#A9654C)" },
];

export const CHAIN_STYLES: { key: ChainStyle; label: Label; hint: Label }[] = [
  { key: "cable", label: { en: "Cable", ar: "كلاسيك" }, hint: { en: "Classic round links", ar: "حلقات دائرية كلاسيكية" } },
  { key: "box", label: { en: "Box", ar: "بوكس" }, hint: { en: "Square, structured links", ar: "حلقات مربعة" } },
  { key: "rope", label: { en: "Rope", ar: "مبرومة" }, hint: { en: "Twisted, extra shine", ar: "مجدولة ولامعة" } },
  { key: "snake", label: { en: "Snake", ar: "سنيك" }, hint: { en: "Smooth and fluid", ar: "ناعمة وانسيابية" } },
];

export const CHAIN_LENGTHS: { key: ChainLength; label: Label }[] = [
  { key: 40, label: { en: "Choker", ar: "قصيرة" } },
  { key: 45, label: { en: "Classic", ar: "كلاسيك" } },
  { key: 50, label: { en: "Princess", ar: "متوسطة" } },
  { key: 55, label: { en: "Long", ar: "طويلة" } },
];

export const FONT_STYLES: { key: FontStyle; label: Label }[] = [
  { key: "script", label: { en: "Script", ar: "رقعة" } },
  { key: "classic", label: { en: "Classic", ar: "نسخ" } },
  { key: "bold", label: { en: "Bold", ar: "عريض" } },
];

export const PENDANT_STYLES: { key: PendantStyle; label: Label; hint: Label }[] = [
  { key: "classic", label: { en: "Cut-out", ar: "مفرغ" }, hint: { en: "Just your name", ar: "الاسم فقط" } },
  { key: "underline", label: { en: "Underline bar", ar: "بخط سفلي" }, hint: { en: "A bar joins every letter", ar: "خط يربط كل الحروف" } },
  { key: "plate", label: { en: "Name plate", ar: "لوحة" }, hint: { en: "Raised on a polished bar", ar: "بارز على لوحة لامعة" } },
  { key: "heart", label: { en: "With heart", ar: "مع قلب" }, hint: { en: "A tiny heart accent", ar: "قلب صغير مع الاسم" } },
];

// Font files (public/fonts/necklace, all SIL Open Font License). Each style has a Latin and an Arabic face.
export interface FontFile {
  file: string;
  family: string; // CSS family name used for the style previews
  weight?: number; // for variable fonts
  size: number; // em size in cm, tuned so the styles look about equally tall
}

export const FONTS: Record<FontStyle, Record<TextScript, FontFile>> = {
  script: {
    latin: { file: "GreatVibes-Regular.ttf", family: "AureaGreatVibes", size: 2.0 },
    arabic: { file: "ArefRuqaa-Bold.ttf", family: "AureaArefRuqaa", size: 1.95 },
  },
  classic: {
    latin: { file: "PlayfairDisplay-Variable.ttf", family: "AureaPlayfair", weight: 700, size: 1.35 },
    arabic: { file: "Amiri-Bold.ttf", family: "AureaAmiri", size: 1.8 },
  },
  bold: {
    latin: { file: "Pacifico-Regular.ttf", family: "AureaPacifico", size: 1.25 },
    arabic: { file: "Lalezar-Regular.ttf", family: "AureaLalezar", size: 1.75 },
  },
};

// Letter charms use the classic faces
export const CHARM_FONTS: Record<TextScript, FontFile> = {
  latin: { ...FONTS.classic.latin, size: 1.15 },
  arabic: { ...FONTS.classic.arabic, size: 1.2 },
};

export const fontUrl = (f: FontFile) => `/fonts/necklace/${f.file}`;

// ---------- name rules ----------

export const MAX_NAME_LETTERS = 12;
export const MAX_NAME_WORDS = 2;

const ARABIC_LETTER = /[\u0621-\u063A\u0641-\u064A]/;
const LATIN_LETTER = /[A-Za-z]/;
// Short vowels, shadda, sukun, superscript alef and tatweel — they'd be tiny loose pieces of metal
const ARABIC_MARKS = /[\u064B-\u065F\u0670\u0640]/g;

// What the shopper typed, tidied: marks removed, runs of spaces collapsed, no leading space
export const tidyName = (raw: string) => raw.replace(ARABIC_MARKS, "").replace(/\s+/g, " ").replace(/^ /, "").slice(0, 40);
// The text that's actually made (no trailing space)
export const finalName = (raw: string) => tidyName(raw).trim();

export function textScript(text: string): TextScript | null {
  if (ARABIC_LETTER.test(text)) return "arabic";
  if (LATIN_LETTER.test(text)) return "latin";
  return null;
}

export type NameProblem = "empty" | "invalid" | "mixed" | "too_long" | "too_many_words";

export function nameProblem(raw: string): NameProblem | null {
  const text = finalName(raw);
  if (!text) return "empty";
  const letters = text.replace(/ /g, "");
  if (![...letters].every((c) => ARABIC_LETTER.test(c) || LATIN_LETTER.test(c))) return "invalid";
  if (ARABIC_LETTER.test(letters) && LATIN_LETTER.test(letters)) return "mixed";
  if ([...letters].length > MAX_NAME_LETTERS) return "too_long";
  if (text.split(" ").length > MAX_NAME_WORDS) return "too_many_words";
  return null;
}

export const nameLetterCount = (raw: string) => [...finalName(raw).replace(/ /g, "")].length;

// ---------- charms ----------

export const MAX_CHARMS = 7;

export const DECORATIVE_CHARMS: { key: DecorativeCharm; label: Label }[] = [
  { key: "heart", label: { en: "Heart", ar: "قلب" } },
  { key: "star", label: { en: "Star", ar: "نجمة" } },
  { key: "moon", label: { en: "Moon", ar: "هلال" } },
  { key: "evil-eye", label: { en: "Evil eye", ar: "عين" } },
  { key: "clover", label: { en: "Clover", ar: "برسيم" } },
  { key: "flower", label: { en: "Flower", ar: "وردة" } },
];

export const LATIN_CHARM_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
export const ARABIC_CHARM_LETTERS = "ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي".split(" ");

export const isCharmLetter = (letter: string) => LATIN_CHARM_LETTERS.includes(letter) || ARABIC_CHARM_LETTERS.includes(letter);

export function charmLabel(charm: CharmSpec, lang: "en" | "ar"): string {
  if (charm.type === "letter") return charm.letter;
  return DECORATIVE_CHARMS.find((c) => c.key === charm.type)?.label[lang] ?? charm.type;
}

export const labelOf = <K extends string | number>(list: { key: K; label: Label }[], key: K, lang: "en" | "ar") =>
  list.find((o) => o.key === key)?.label[lang] ?? String(key);
