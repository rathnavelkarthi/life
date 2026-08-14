import type { Achievement, GameState } from "./types";
import { levelFromXp } from "./types";

export const SEED_ACHIEVEMENTS: Achievement[] = [
  {
    id: "first-mission",
    title: "First Quest",
    description: "Complete your very first mission.",
    icon: "⚔️",
    rule: { type: "firstMission" },
  },
  {
    id: "streak-3",
    title: "On a Roll",
    description: "Complete missions on 3 days in a row.",
    icon: "🔥",
    rule: { type: "streak", days: 3 },
  },
  {
    id: "streak-7",
    title: "Week Warrior",
    description: "Keep a 7-day mission streak.",
    icon: "🗓️",
    rule: { type: "streak", days: 7 },
  },
  {
    id: "streak-30",
    title: "Unstoppable",
    description: "Keep a 30-day mission streak.",
    icon: "💎",
    rule: { type: "streak", days: 30 },
  },
  {
    id: "level-5",
    title: "Rising Star",
    description: "Reach Level 5.",
    icon: "⭐",
    rule: { type: "level", level: 5 },
  },
  {
    id: "level-10",
    title: "Double Digits",
    description: "Reach Level 10.",
    icon: "🏅",
    rule: { type: "level", level: 10 },
  },
  {
    id: "level-25",
    title: "Veteran",
    description: "Reach Level 25.",
    icon: "🛡️",
    rule: { type: "level", level: 25 },
  },
  {
    id: "level-50",
    title: "Legend",
    description: "Reach Level 50.",
    icon: "👑",
    rule: { type: "level", level: 50 },
  },
  {
    id: "missions-10",
    title: "Grinder",
    description: "Complete 10 missions.",
    icon: "⛏️",
    rule: { type: "missionCount", count: 10 },
  },
  {
    id: "missions-50",
    title: "Mission Machine",
    description: "Complete 50 missions.",
    icon: "🤖",
    rule: { type: "missionCount", count: 50 },
  },
  {
    id: "events-10",
    title: "Storyteller",
    description: "Log 10 life events on your timeline.",
    icon: "📖",
    rule: { type: "eventCount", count: 10 },
  },
  {
    id: "events-100",
    title: "Chronicler",
    description: "Log 100 life events on your timeline.",
    icon: "📚",
    rule: { type: "eventCount", count: 100 },
  },
];

export function getCompletedDays(state: GameState): Set<string> {
  const days = new Set<string>();
  for (const m of state.missions) {
    if (m.status === "completed") days.add(m.date);
  }
  return days;
}

export function currentStreak(state: GameState): number {
  const completed = Array.from(getCompletedDays(state)).sort().reverse();
  if (completed.length === 0) return 0;
  const today = new Date();
  const ymd = (d: Date) => d.toISOString().slice(0, 10);
  const todayStr = ymd(today);
  const yesterdayStr = ymd(new Date(today.getTime() - 86400000));
  if (completed[0] !== todayStr && completed[0] !== yesterdayStr) return 0;
  let streak = 1;
  for (let i = 1; i < completed.length; i++) {
    const prev = new Date(completed[i - 1] + "T00:00:00");
    const curr = new Date(completed[i] + "T00:00:00");
    const diffDays = Math.round((prev.getTime() - curr.getTime()) / 86400000);
    if (diffDays === 1) streak++;
    else break;
  }
  return streak;
}

export function completedCount(state: GameState): number {
  return state.missions.filter((m) => m.status === "completed").length;
}

export function evaluateAchievements(state: GameState): { newlyUnlocked: Achievement[]; all: Achievement[] } {
  const level = levelFromXp(state.xp);

  const newlyUnlocked: Achievement[] = [];
  const all = state.achievements.map((a) => {
    if (a.unlockedAt) return a;
    let earned = false;
    const r = a.rule;
    if (r.type === "firstMission") earned = completedCount(state) >= 1;
    else if (r.type === "streak") earned = currentStreak(state) >= r.days;
    else if (r.type === "level") earned = level >= r.level;
    else if (r.type === "missionCount") earned = completedCount(state) >= r.count;
    else if (r.type === "eventCount") earned = state.events.length >= r.count;
    if (earned) {
      newlyUnlocked.push({ ...a, unlockedAt: Date.now() });
      return { ...a, unlockedAt: Date.now() };
    }
    return a;
  });
  return { newlyUnlocked, all };
}
