import { describe, expect, it } from "vitest";

import {
  currentStreak,
  evaluateAchievements,
  SEED_ACHIEVEMENTS,
} from "../lib/game/achievements";
import {
  generateMissions,
  todayPotentialXp,
  todayString,
} from "../lib/game/missions";
import {
  applyXp,
  levelFromXp,
  xpForNextLevel,
  xpToNextLevel,
  type GameState,
  type Mission,
} from "../lib/game/types";
import { DEFAULT_STATE } from "../lib/game/store";

function makeState(overrides: Partial<GameState> = {}): GameState {
  return { ...DEFAULT_STATE, ...overrides };
}

function makeMission(overrides: Partial<Mission> = {}): Mission {
  const date = todayString();
  return {
    id: `${date}-0-test-mission`,
    title: "Test mission",
    xp: 100,
    stat: "builder",
    durationMin: 30,
    date,
    status: "available",
    createdAt: Date.now(),
    ...overrides,
  };
}

describe("XP and leveling", () => {
  it("level 1 at XP 0", () => {
    expect(levelFromXp(0)).toBe(1);
  });

  it("stays level 1 for partial first threshold", () => {
    expect(levelFromXp(xpForNextLevel(1) - 1)).toBe(1);
    expect(levelFromXp(99)).toBe(1);
  });

  it("levels up at each threshold cumulatively", () => {
    const first = xpForNextLevel(1);
    expect(levelFromXp(first)).toBe(2);
    const secondStart = first + xpForNextLevel(2);
    expect(levelFromXp(secondStart)).toBe(3);
    expect(levelFromXp(secondStart - 1)).toBe(2);
  });

  it("xpForNextLevel grows with level", () => {
    for (let l = 1; l <= 10; l++) {
      expect(xpForNextLevel(l + 1)).toBeGreaterThan(xpForNextLevel(l));
    }
  });

  it("xpToNextLevel reports bounds and progress", () => {
    const first = xpForNextLevel(1);
    const res = xpToNextLevel(Math.floor(first / 2));
    expect(res.current).toBe(Math.floor(first / 2));
    expect(res.next).toBe(first);
    expect(res.progress).toBeCloseTo(Math.floor(first / 2) / first, 5);
  });

  it("applyXp adds xp and detects level-up", () => {
    const first = xpForNextLevel(1);
    const result = applyXp(0, first);
    expect(result.xpAfter).toBe(first);
    expect(result.leveledUp).toBe(true);
    expect(result.levelAfter).toBe(2);
    expect(result.levelBefore).toBe(1);
  });

  it("applyXp no level-up for small xp and clamps negatives", () => {
    expect(applyXp(100, 50).xpAfter).toBe(150);
    expect(applyXp(100, 50).leveledUp).toBe(false);
    expect(applyXp(100, -500).xpAfter).toBe(0);
  });
});

describe("achievements", () => {
  it("has seeded achievements", () => {
    expect(SEED_ACHIEVEMENTS.length).toBeGreaterThan(0);
  });

  it("unlocks First Quest after one completed mission", () => {
    const state = makeState({
      missions: [makeMission({ status: "completed" })],
    });
    const result = evaluateAchievements(state);
    expect(result.newlyUnlocked.some((a) => a.id === "first-mission")).toBe(true);
  });

  it("firstMission stays locked with no completions", () => {
    const result = evaluateAchievements(makeState());
    expect(result.newlyUnlocked.some((a) => a.id === "first-mission")).toBe(false);
  });

  it("streak achievement requires consecutive completed days", () => {
    // three consecutive days: yesterday-2, yesterday-1, today
    const dates: string[] = [];
    for (let i = 2; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dates.push(d.toISOString().slice(0, 10));
    }
    const missions = dates.map((d, i) => makeMission({ id: `${d}-0`, date: d, status: "completed", xp: 100 * i }));
    const state = makeState({
      missions,
      xp: missions.reduce((s, m) => s + m.xp, 0),
    });
    expect(currentStreak(state)).toBe(3);
    const result = evaluateAchievements(state);
    expect(result.newlyUnlocked.some((a) => a.id === "streak-3")).toBe(true);
    expect(result.newlyUnlocked.some((a) => a.id === "streak-7")).toBe(false);
  });

  it("streak resets with a gap", () => {
    const twoAgo = new Date();
    twoAgo.setDate(twoAgo.getDate() - 2);
    const todayD = todayString();
    const state = makeState({
      missions: [
        makeMission({ id: `${twoAgo.toISOString().slice(0, 10)}-0`, date: twoAgo.toISOString().slice(0, 10), status: "completed" }),
        makeMission({ status: "completed" }),
      ],
    });
    expect(currentStreak(state)).toBe(1);
  });

  it("already unlocked achievements stay unlocked", () => {
    const locked = SEED_ACHIEVEMENTS[0];
    const already = { ...locked, unlockedAt: 1000 };
    const result = evaluateAchievements(makeState({ achievements: [already] }));
    expect(result.all[0].unlockedAt).toBe(1000);
  });
});

describe("mission generator", () => {
  it("generates 6 missions for today", () => {
    const missions = generateMissions(todayString(), []);
    expect(missions.length).toBe(6);
    missions.forEach((m) => {
      expect(m.title.length).toBeGreaterThan(0);
      expect(m.xp).toBeGreaterThan(0);
      expect(m.date).toBe(todayString());
      expect(m.status).toBe("available");
    });
  });

  it("is deterministic per day", () => {
    const a = generateMissions("2026-08-14", []);
    const b = generateMissions("2026-08-14", []);
    expect(a.map((m) => m.title)).toEqual(b.map((m) => m.title));
  });

  it("differs across days", () => {
    const a = generateMissions("2026-08-14", []);
    const c = generateMissions("2026-08-15", []);
    expect(a.map((m) => m.title)).not.toEqual(c.map((m) => m.title));
  });

  it("excludes missions completed today from the pool", () => {
    const done = makeMission({ status: "completed" });
    const next = generateMissions(todayString(), [done]);
    expect(next.every((m) => m.title !== done.title)).toBe(true);
  });

  it("todayPotentialXp sums available missions", () => {
    const missions = [
      makeMission({ xp: 50, status: "available" }),
      makeMission({ xp: 75, status: "completed" }),
    ];
    expect(todayPotentialXp(missions)).toBe(50);
  });

  it("todayString is ISO date format", () => {
    expect(todayString()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
