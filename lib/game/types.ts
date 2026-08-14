// Core domain types for the LifeOS game engine

export type StatKey =
  | "builder"
  | "wealth"
  | "knowledge"
  | "creativity"
  | "social"
  | "health";

export interface StatDef {
  key: StatKey;
  label: string;
  emoji: string;
  color: string; // hex accent
}

export const STAT_DEFS: StatDef[] = [
  { key: "builder", label: "Builder", emoji: "💻", color: "#22D3EE" },
  { key: "wealth", label: "Wealth", emoji: "💰", color: "#4ADE80" },
  { key: "knowledge", label: "Knowledge", emoji: "🧠", color: "#A78BFA" },
  { key: "creativity", label: "Creativity", emoji: "🎨", color: "#FB7185" },
  { key: "social", label: "Social", emoji: "🤝", color: "#FBBF24" },
  { key: "health", label: "Health", emoji: "❤️", color: "#2DD4BF" },
];

export const STAT_BY_KEY: Record<StatKey, StatDef> = Object.fromEntries(
  STAT_DEFS.map((s) => [s.key, s]),
) as Record<StatKey, StatDef>;

export type MissionStatus = "available" | "completed" | "failed";

export interface Mission {
  id: string;
  title: string;
  xp: number;
  stat: StatKey;
  durationMin?: number;
  date: string; // YYYY-MM-DD
  status: MissionStatus;
  createdAt: number;
}

export type EventCategory =
  | "project"
  | "money"
  | "skill"
  | "place"
  | "decision"
  | "achievement"
  | "failure"
  | "people"
  | "media"
  | "journal";

export interface LifeEvent {
  id: string;
  category: EventCategory;
  title: string;
  note?: string;
  date: string; // YYYY-MM-DD
  stat?: StatKey;
  createdAt: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  rule:
    | { type: "firstMission" }
    | { type: "streak"; days: number }
    | { type: "level"; level: number }
    | { type: "missionCount"; count: number }
    | { type: "eventCount"; count: number };
  unlockedAt?: number;
}

export interface JournalEntry {
  id: string;
  role: "user" | "director";

  content: string;
  createdAt: number;
}

export interface Profile {
  name: string;
  className: string; // character class
  avatar: string; // emoji
  createdAt: number;
}

export interface GameState {
  profile: Profile;
  xp: number;
  missions: Mission[];
  events: LifeEvent[];
  achievements: Achievement[];
  journal: JournalEntry[];
}

/** XP required to reach level n+1 from level n. */
export function xpForNextLevel(level: number): number {
  // Quadratic-ish curve: level 1->2 = 300 XP, grows steadily.
  return Math.round(300 + level * level * 45);
}

export function levelFromXp(xp: number): number {
  if (xp <= 0) return 1;
  let total = 0;
  let level = 1;
  while (true) {
    const need = xpForNextLevel(level);
    if (total + need > xp) return level;
    total += need;
    level += 1;
  }
}

export function xpToNextLevel(xp: number): { current: number; next: number; progress: number } {
  const level = levelFromXp(xp);
  // cumulative xp at the start of this level
  let total = 0;
  for (let n = 1; n < level; n++) total += xpForNextLevel(n);
  const intoLevel = xp - total;
  const need = xpForNextLevel(level);
  return { current: intoLevel, next: need, progress: Math.min(1, intoLevel / need) };
}

export interface XpResult {
  xpBefore: number;
  xpAfter: number;
  levelBefore: number;
  levelAfter: number;
  leveledUp: boolean;
}

export function applyXp(stateXp: number, amount: number): XpResult {
  const before = stateXp;
  const after = Math.max(0, stateXp + amount);
  return {
    xpBefore: before,
    xpAfter: after,
    levelBefore: levelFromXp(before),
    levelAfter: levelFromXp(after),
    leveledUp: levelFromXp(after) > levelFromXp(before),
  };
}
