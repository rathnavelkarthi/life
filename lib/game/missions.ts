import type { Mission, StatKey } from "./types";


export interface MissionTemplate {
  title: string;
  xp: number;
  stat: StatKey;
  durationMin: number;
}

const POOL: MissionTemplate[] = [
  { title: "Deep work on your main project", xp: 250, stat: "builder", durationMin: 90 },
  { title: "Review and reply to client messages", xp: 100, stat: "builder", durationMin: 30 },
  { title: "Ship one feature or fix one bug", xp: 150, stat: "builder", durationMin: 60 },
  { title: "Prepare a client proposal", xp: 100, stat: "wealth", durationMin: 45 },
  { title: "Track today's income and expenses", xp: 50, stat: "wealth", durationMin: 10 },
  { title: "Follow up on an invoice or payment", xp: 75, stat: "wealth", durationMin: 15 },
  { title: "Research a new monetization idea", xp: 100, stat: "wealth", durationMin: 45 },
  { title: "30 minutes of focused learning", xp: 75, stat: "knowledge", durationMin: 30 },
  { title: "Read 20 pages of a nonfiction book", xp: 60, stat: "knowledge", durationMin: 40 },
  { title: "Write a summary of what you learned today", xp: 50, stat: "knowledge", durationMin: 15 },
  { title: "Watch a tutorial on a new skill", xp: 75, stat: "knowledge", durationMin: 45 },
  { title: "Design something for fun", xp: 125, stat: "creativity", durationMin: 60 },
  { title: "Brainstorm 10 new ideas", xp: 75, stat: "creativity", durationMin: 30 },
  { title: "Work on your personal creative project", xp: 150, stat: "creativity", durationMin: 60 },
  { title: "Sketch a UI concept", xp: 100, stat: "creativity", durationMin: 45 },
  { title: "Call or message a friend you haven't spoken to in a while", xp: 75, stat: "social", durationMin: 20 },
  { title: "Attend a networking or community event", xp: 100, stat: "social", durationMin: 90 },
  { title: "Share your work publicly (post, thread, video)", xp: 100, stat: "social", durationMin: 30 },
  { title: "Give feedback to a collaborator", xp: 50, stat: "social", durationMin: 15 },
  { title: "30 minute workout or run", xp: 75, stat: "health", durationMin: 30 },
  { title: "7+ hours of sleep last night", xp: 50, stat: "health", durationMin: 0 },
  { title: "No junk food today", xp: 50, stat: "health", durationMin: 0 },
  { title: "10 minutes of stretching or mobility", xp: 40, stat: "health", durationMin: 10 },
  { title: "Drink water consistently all day", xp: 40, stat: "health", durationMin: 0 },
  { title: "Journal 3 wins from today", xp: 50, stat: "knowledge", durationMin: 10 },
  { title: "Plan tomorrow's top 3 missions", xp: 50, stat: "builder", durationMin: 10 },
  { title: "Declutter your workspace", xp: 60, stat: "builder", durationMin: 20 },
];

let seed = 0;

function seededShuffle<T>(arr: T[], daySeed: number): T[] {
  const a = [...arr];
  // simple mulberry-style RNG from day seed
  let s = daySeed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function daySeed(date: string): number {
  // numeric value from YYYY-MM-DD, stable per day
  const n = Number(date.replace(/-/g, ""));
  return (n * 2654435761) % 4294967296;
}

/** Stat ↔ onboarding focus theme mapping. */
export const THEME_STAT: Record<string, StatKey> = {
  coding: "builder",
  work: "builder",
  money: "wealth",
  learning: "knowledge",
  life: "knowledge",
  fitness: "health",
  social: "social",
  creative: "creativity",
};

/**
 * Generate today's mission list. Deterministic per day so refreshing the app
 * doesn't reshuffle, but different each day. Avoids duplicating missions already
 * completed today. When the player has chosen onboarding focus themes, the
 * pool is weighted toward matching stats so the board feels personal.
 */
export function generateMissions(
  date: string,
  existingToday: Mission[],
  themes: string[] = [],
): Mission[] {
  const doneToday = new Set(
    existingToday.filter((m) => m.status === "completed").map((m) => m.title),
  );
  const stats = new Set(statsFromThemes(themes));
  let pool = POOL.filter((t) => !doneToday.has(t.title));
  if (stats.size > 0) {
    // Keep preferred-stat missions first (deterministic order inside each
    // group), then the rest — shuffle the whole result with the day seed.
    const preferred = pool.filter((t) => stats.has(t.stat));
    const rest = pool.filter((t) => !stats.has(t.stat));
    pool = [...preferred, ...rest];
  }
  const shuffled = seededShuffle(pool, daySeed(date));
  return shuffled.slice(0, 6).map((t, i) => ({
    id: `${date}-${i}-${t.title.replace(/[^a-z0-9]+/gi, "-").slice(0, 20)}`,
    title: t.title,
    xp: t.xp,
    stat: t.stat,
    durationMin: t.durationMin,
    date,
    status: "available" as const,
    createdAt: Date.now() + i,
  }));
}

export function statsFromThemes(themes: string[]): StatKey[] {
  return Array.from(new Set(themes.map((t) => THEME_STAT[t]).filter(Boolean)));
}

export function todayPotentialXp(missions: Mission[]): number {
  return missions
    .filter((m) => m.date === todayString() && m.status === "available")
    .reduce((sum, m) => sum + m.xp, 0);
}

export function todayString(): string {
  return new Date().toISOString().slice(0, 10);
}

export const EVENT_CATEGORY_XP: Record<string, number> = {
  project: 100,
  money: 75,
  skill: 100,
  place: 50,
  decision: 75,
  achievement: 150,
  failure: 40, // XP for owning it
  people: 50,
  media: 25,
  journal: 25,
};

export { POOL };

/**
 * Pick a recommended mission: the highest-XP available mission whose stat is
 * currently the player's weakest (least category XP earned). Falls back to
 * the highest available mission.
 */
export function recommendedMission(missions: Mission[], completedAll: Mission[]): Mission | null {
  const available = missions.filter((m) => m.date === todayString() && m.status === "available");
  if (available.length === 0) return null;
  const statXp: Record<string, number> = {};
  for (const m of completedAll) {
    if (m.status === "completed") statXp[m.stat] = (statXp[m.stat] ?? 0) + m.xp;
  }
  const weakest = [...available].sort(
    (a, b) => (statXp[a.stat] ?? 0) - (statXp[b.stat] ?? 0) || b.xp - a.xp,
  )[0];
  return weakest ?? available.sort((a, b) => b.xp - a.xp)[0];
}
