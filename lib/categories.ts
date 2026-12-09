import type { Category } from "./types";

export const CATEGORIES: Category[] = [
  "school",
  "home",
  "regulation",
  "communication",
  "social",
  "sensory",
  "sleep",
  "food",
  "win",
  "other",
];

type Tone = "sky" | "ochre" | "clay" | "primary" | "plum" | "olive" | "indigo" | "neutral" | "ok";

export const CATEGORY_TONE: Record<Category, Tone> = {
  school: "sky",
  home: "ochre",
  regulation: "clay",
  communication: "primary",
  social: "plum",
  sensory: "olive",
  sleep: "indigo",
  food: "ochre",
  win: "ok",
  other: "neutral",
};

/** Solid colour for the entry tab (uses tokens). */
export const CATEGORY_BAR: Record<Category, string> = {
  school: "bg-sky",
  home: "bg-ochre",
  regulation: "bg-clay",
  communication: "bg-primary",
  social: "bg-plum",
  sensory: "bg-olive",
  sleep: "bg-indigo",
  food: "bg-ochre",
  win: "bg-ok",
  other: "bg-line-strong",
};

export function isCategory(v: unknown): v is Category {
  return typeof v === "string" && (CATEGORIES as string[]).includes(v);
}
