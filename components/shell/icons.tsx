import {
  BookOpen,
  CalendarDays,
  FileText,
  House,
  Lightbulb,
  ListChecks,
  MessagesSquare,
  ScrollText,
  Settings,
  Smile,
  Target,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { NavKey } from "./nav";

export const NAV_ICONS: Record<NavKey, LucideIcon> = {
  home: House,
  story: BookOpen,
  chat: MessagesSquare,
  profile: Smile,
  goals: Target,
  strategies: Lightbulb,
  docs: FileText,
  meetings: CalendarDays,
  tasks: ListChecks,
  village: Users,
  reports: ScrollText,
  settings: Settings,
};
