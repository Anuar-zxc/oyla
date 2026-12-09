import type { Access } from "@/lib/types";

export type NavKey =
  | "home"
  | "story"
  | "chat"
  | "profile"
  | "goals"
  | "strategies"
  | "docs"
  | "meetings"
  | "tasks"
  | "village"
  | "reports"
  | "settings";

export const NAV: { key: NavKey; href: string; need?: (a: Access) => boolean }[] = [
  { key: "home", href: "/app" },
  { key: "story", href: "/app/story", need: (a) => a.story || a.add },
  { key: "chat", href: "/app/chat", need: (a) => a.family },
  { key: "profile", href: "/app/profile" },
  { key: "strategies", href: "/app/strategies" },
  { key: "goals", href: "/app/goals" },
  { key: "tasks", href: "/app/tasks" },
  { key: "docs", href: "/app/docs", need: (a) => a.docs },
  { key: "meetings", href: "/app/meetings", need: (a) => a.family },
  { key: "reports", href: "/app/reports", need: (a) => a.family },
  { key: "village", href: "/app/village", need: (a) => a.family },
  { key: "settings", href: "/app/settings" },
];

export function navFor(a: Access, hasChild: boolean) {
  if (!hasChild) return NAV.filter((n) => n.key === "settings");
  return NAV.filter((n) => !n.need || n.need(a));
}
