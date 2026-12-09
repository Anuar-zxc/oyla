export type Role =
  | "owner"
  | "parent"
  | "teacher"
  | "tutor"
  | "special_educator"
  | "psychologist"
  | "resource_specialist"
  | "relative"
  | "nanny"
  | "other";

export const VILLAGE_ROLES: Role[] = [
  "parent",
  "teacher",
  "tutor",
  "special_educator",
  "psychologist",
  "resource_specialist",
  "relative",
  "nanny",
  "other",
];

export type ChildLite = {
  id: string;
  name: string;
  birth_year: number | null;
  owner_id: string;
  role: Role;
  can_view_story: boolean;
  can_add: boolean;
  can_view_docs: boolean;
};

export type Access = {
  family: boolean;
  story: boolean;
  add: boolean;
  docs: boolean;
};

export function accessOf(c: ChildLite | null): Access {
  if (!c) return { family: false, story: false, add: false, docs: false };
  const family = c.role === "owner" || c.role === "parent";
  return {
    family,
    story: family || c.can_view_story,
    add: family || c.can_add,
    docs: family || c.can_view_docs,
  };
}

export type Child = {
  id: string;
  owner_id: string;
  name: string;
  birth_year: number | null;
  languages: string | null;
  strengths: string | null;
  interests: string | null;
  what_helps: string | null;
  hard_things: string | null;
  communication: string | null;
  about: string | null;
};

export type Category =
  | "school"
  | "home"
  | "regulation"
  | "communication"
  | "social"
  | "sensory"
  | "sleep"
  | "food"
  | "win"
  | "other";

export type Entry = {
  id: string;
  child_id: string;
  author_id: string | null;
  body: string;
  summary: string | null;
  category: Category;
  tags: string[];
  helped: string | null;
  occurred_at: string;
  is_private: boolean;
  source: "web" | "telegram" | "voice";
  created_at: string;
};

export type Comment = { id: string; entry_id: string; author_id: string | null; body: string; created_at: string };

export type Doc = {
  id: string;
  child_id: string;
  title: string;
  doc_type: string;
  file_path: string;
  mime: string | null;
  issued_on: string | null;
  issuer: string | null;
  summary: string | null;
  key_points: string[];
  action_items: string[];
  next_review: string | null;
  status: "uploaded" | "processing" | "ready" | "failed";
  created_at: string;
};

export type Goal = {
  id: string;
  child_id: string;
  title: string;
  area: string;
  description: string | null;
  status: "active" | "achieved" | "paused";
  target_date: string | null;
  created_by: string | null;
  goal_steps: { id: string; title: string; done: boolean; position: number }[];
};

export type Strategy = {
  id: string;
  child_id: string;
  title: string;
  when_to_use: string | null;
  how: string | null;
  rating: number;
  source: string;
  created_by: string | null;
};

export type Meeting = {
  id: string;
  child_id: string;
  title: string;
  with_whom: string | null;
  role: string | null;
  starts_at: string;
  place: string | null;
  notes: string | null;
  brief: string | null;
};

export type Task = {
  id: string;
  child_id: string;
  title: string;
  description: string | null;
  due_on: string | null;
  status: "open" | "done";
  done_note: string | null;
  done_at: string | null;
  created_by: string | null;
};

export type Report = {
  id: string;
  audience: string;
  period_from: string | null;
  period_to: string | null;
  lang: string;
  content: string;
  created_at: string;
};
