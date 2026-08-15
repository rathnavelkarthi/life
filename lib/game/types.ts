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

export type DebuffId = "fatigue" | "isolation";

export interface Debuff {
  id: DebuffId;
  label: string;
  emoji: string;
  description: string;
  /** Percentage cut to XP gains, e.g. 0.2 = -20%. */
  xpPenaltyPct: number;
  /** Stat that was dormant and triggered this debuff. */
  stat: StatKey;
  /** Epoch ms when the debuff began. */
  startedAt: number;
}

/** Reward the player can buy with gold in the Loot Store. */
export interface Reward {
  id: string;
  title: string;
  description: string;
  emoji: string;
  kind: "real" | "cosmetic";
  cost: number; // gold
  claimedAt?: number;
}

export interface GameState {
  profile: Profile;
  xp: number;
  gold: number;
  missions: Mission[];
  events: LifeEvent[];
  achievements: Achievement[];
  journal: JournalEntry[];
  habits: Habit[];
  goals: Goal[];
  rewards: Reward[];
  /** Stat key → epoch ms of its most recent XP/mission/habit activity (decay tracking). */
  lastActive: Record<StatKey, number>;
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

// ── Habits & Goals (V2) ──────────────────────────────────────────────

export interface Habit {
  id: string;
  title: string;
  stat: StatKey;
  xp: number; // XP granted each check-in
  checkIns: string[]; // YYYY-MM-DD dates checked in (deduplicated)
  createdAt: number;
}

export type GoalStatus = "active" | "completed";

export interface Goal {
  id: string;
  title: string;
  note?: string;
  stat: StatKey;
  xp: number; // XP granted when completed
  createdAt: number;
  status: GoalStatus;
  completedAt?: number;
}

export interface HabitCheckInResult {
  xp: number;
  leveledUp: boolean;
  levelAfter: number;
  newStreak: number;
  alreadyChecked: boolean;
}

/** Consecutive check-in days ending at (or reaching) the given date. */
export function habitStreak(checkIns: string[], asOf = new Date()): number {
  const dates = Array.from(new Set(checkIns)).sort().reverse();
  if (dates.length === 0) return 0;
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const today = fmt(asOf);
  const yesterday = (() => {
    const d = new Date(asOf);
    d.setDate(d.getDate() - 1);
    return fmt(d);
  })();
  if (dates[0] !== today && dates[0] !== yesterday) return 0;
  let count = 1;
  for (let i = 1; i < dates.length; i++) {
    const prev = new Date(dates[i - 1] + "T00:00:00");
    const curr = new Date(dates[i] + "T00:00:00");
    if (Math.round((prev.getTime() - curr.getTime()) / 86400000) === 1) count++;
    else break;
  }
  return count;
}

const DORMANT_THRESHOLD_MS = 72 * 60 * 60 * 1000;

/** Derive active debuffs from the state. Health/Social dormant 72h → debuffs. */
export function evaluateDebuffs(state: GameState, now = Date.now()): Debuff[] {
  const debuffs: Debuff[] = [];
  for (const def of STAT_DEFS) {
    const last = state.lastActive[def.key] ?? state.profile.createdAt;
    if (def.key !== "health" && def.key !== "social") continue;
    if (now - last > DORMANT_THRESHOLD_MS) {
      if (def.key === "health") {
        debuffs.push({
          id: "fatigue",
          label: "Fatigue",
          emoji: "😴",
          description: "Health stat dormant 72h+ — XP multiplier cut by 20%.",
          xpPenaltyPct: 0.2,
          stat: "health",
          startedAt: last + DORMANT_THRESHOLD_MS,
        });
      } else {
        debuffs.push({
          id: "isolation",
          label: "Isolation",
          emoji: "🕸️",
          description: "Social stat dormant 72h+ — XP multiplier cut by 20%.",
          xpPenaltyPct: 0.2,
          stat: "social",
          startedAt: last + DORMANT_THRESHOLD_MS,
        });
      }
    }
  }
  return debuffs;
}

/** Effective XP multiplier after debuffs (never below 0.5). */
export function xpMultiplier(state: GameState, now = Date.now()): number {
  const debuffs = evaluateDebuffs(state, now);
  const penalty = debuffs.reduce((sum, d) => sum + d.xpPenaltyPct, 0);
  return Math.max(0.5, 1 - penalty);
}

export function checkInHabit(habit: Habit, stateXp: number, today: string): HabitCheckInResult {
  const alreadyChecked = habit.checkIns.includes(today);
  if (alreadyChecked) {
    return { xp: 0, leveledUp: false, levelAfter: levelFromXp(stateXp), newStreak: habitStreak(habit.checkIns), alreadyChecked: true };
  }
  const xp = habit.xp;
  const xpResult = applyXp(stateXp, xp);
  const checkIns = [...habit.checkIns, today];
  return {
    xp,
    leveledUp: xpResult.leveledUp,
    levelAfter: xpResult.levelAfter,
    newStreak: habitStreak(checkIns),
    alreadyChecked: false,
  };
}
