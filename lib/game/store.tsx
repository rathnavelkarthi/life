import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { evaluateAchievements, SEED_ACHIEVEMENTS } from "./achievements";
import {
  canUnlockNode,
  evaluateDebuffs,
  gatingStatLevelForNode,
  nodeDefById,
  perkMultipliers,
  SKILL_TREE_STORAGE_KEY,
  statXpFor,
  type Reward,
  type SkillNodeDef,
  type SkillTreeState,
  xpMultiplier,
} from "./types";
import {
  applyXp as applyXpFn,
  checkInHabit,
  levelFromXp,
  type Achievement,
  type EventCategory,
  type Goal,
  type GameState,
  type Habit,
  type HabitCheckInResult,
  type JournalEntry,
  type LifeEvent,
  type Mission,
  type StatKey,
} from "./types";
import { generateMissions, EVENT_CATEGORY_XP, todayString } from "./missions";

const STORAGE_KEY = "lifeos-state-v1";
const GUEST_KEY = "manus-lifeos-guest";

export function storageKeyForUser(userId: number | null): string {
  return userId ? `${STORAGE_KEY}-${userId}` : `${STORAGE_KEY}-guest`;
}

/** One-time import of the legacy shared save into the guest key, if present. */
export async function migrateLegacySave() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const already = await AsyncStorage.getItem(storageKeyForUser(null));
    if (already) return;
    await AsyncStorage.setItem(storageKeyForUser(null), raw);
    // Wipe the legacy key so guest always gets the migrated copy once.
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore migration failures — the user just starts fresh.
  }
}

export const DEFAULT_STATE: GameState = {
  profile: {
    name: "Player",
    className: "Nomad",
    avatar: "rathnavel",
    createdAt: Date.now(),
  },
  xp: 0,
  gold: 0,
  missions: [],
  events: [],
  achievements: SEED_ACHIEVEMENTS.map((a) => ({ ...a })),
  journal: [],
  habits: [],
  goals: [],
  rewards: [],
  skills: {},
  lastActive: {
    builder: Date.now(),
    wealth: Date.now(),
    knowledge: Date.now(),
    creativity: Date.now(),
    social: Date.now(),
    health: Date.now(),
  },
};

export interface XpGainEvent {
  xp: number;
  leveledUp: boolean;
  levelAfter: number;
}

interface GameContextValue {
  state: GameState;
  loaded: boolean;
  updateProfile: (patch: Partial<GameState["profile"]>) => void;
  completeMission: (id: string) => XpGainEvent | null;
  addMission: (m: Omit<Mission, "id" | "status" | "date" | "createdAt">) => void;
  resetMission: (id: string) => void;
  missionsForDate: (date: string) => Mission[];
  todayMissions: () => Mission[];
  potentialToday: () => number;
  addEvent: (e: Omit<LifeEvent, "id" | "createdAt">) => XpGainEvent | null;
  /** Deduct XP as a penalty (never below 0, never levels down). */
  fineXp: (amount: number) => void;
  /** Buy a reward with gold; returns false if unaffordable/already claimed. */
  claimReward: (rewardId: string) => boolean;
  deleteEvent: (id: string) => void;
  completedDays: () => Set<string>;
  streak: () => number;
  completedCount: () => number;
  addJournalEntry: (entry: Omit<JournalEntry, "id" | "createdAt">) => void;
  addHabit: (h: Omit<Habit, "id" | "checkIns" | "createdAt">) => void;
  deleteHabit: (id: string) => void;
  checkInHabit: (id: string) => HabitCheckInResult | null;
  addGoal: (g: Omit<Goal, "id" | "status" | "createdAt">) => void;
  completeGoal: (id: string) => XpGainEvent | null;
  deleteGoal: (id: string) => void;
  clearAll: () => void;
  unlockSkillNode: (nodeId: string) => boolean;
  unlockedSkills: () => SkillTreeState;
  level: number;
}

const GameContext = createContext<GameContextValue | null>(null);

function makeInitialState(themes: string[] = []): GameState {
  const s: GameState = { ...DEFAULT_STATE };
  const date = todayString();
  s.missions = generateMissions(date, [], themes);
  return s;
}

interface GameProviderProps {
  children: React.ReactNode;
  /** Signed-in user id (null = guest). Drives per-user storage + cloud sync. */
  userId?: number | null;
}

export function GameProvider({ children, userId = null }: GameProviderProps) {
  const [state, setState] = useState<GameState>(DEFAULT_STATE);
  const [loaded, setLoaded] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    (async () => {
      try {
        // First run ever: migrate the legacy shared save once.
        await migrateLegacySave();
        const key = storageKeyForUser(userId);
        const raw = await AsyncStorage.getItem(key);
        if (raw) {
          const parsed = JSON.parse(raw) as GameState;
          // merge missing seeds
          const seeds = SEED_ACHIEVEMENTS.filter(
            (s) => !parsed.achievements.some((a) => a.id === s.id),
          );
          const merged: GameState = {
            ...DEFAULT_STATE,
            ...parsed,
            achievements: [...parsed.achievements, ...seeds],
            gold: typeof parsed.gold === "number" ? parsed.gold : 0,
            rewards: parsed.rewards ?? [],
            lastActive: { ...DEFAULT_STATE.lastActive, ...parsed.lastActive },
            skills: parsed.skills ?? {},
          };
            const date = todayString();
          // ensure missions exist for today — weighted by the player's focus themes
          const todayCount = merged.missions.filter((m) => m.date === date).length;
          if (todayCount === 0) {
            merged.missions = [
              ...merged.missions.filter((m) => m.date === date),
              ...generateMissions(date, merged.missions.filter((m) => m.date === date), merged.profile.themes ?? []),
            ];
          }
          setState(merged);
        } else {
          setState(makeInitialState());
        }
      } catch {
        setState(makeInitialState());
      } finally {
        setLoaded(true);
        // V13 privacy pivot: saves stay on this device. No cloud transfer.
      }
    })();
  }, []);

  const persist = useCallback((next: GameState) => {
    setState(next);
    AsyncStorage.setItem(storageKeyForUser(userId), JSON.stringify(next)).catch(() => {});
  }, [userId]);

  // NOTE (V13 privacy pivot): all progress stays on this device. The cloud
  // save sync functions were removed on purpose so no data ever leaves the phone.

  const updateProfile = useCallback(
    (patch: Partial<GameState["profile"]>) => {
      persist({ ...stateRef.current, profile: { ...stateRef.current.profile, ...patch } });
    },
    [persist],
  );

  const completeMission = useCallback(
    (id: string): XpGainEvent | null => {
      const s = stateRef.current;
      const mission = s.missions.find((m) => m.id === id && m.status === "available");
      if (!mission) return null;
      const debuffedXp = Math.round(mission.xp * xpMultiplier(s));
      const next: GameState = {
        ...s,
        missions: s.missions.map((m) => (m.id === id ? { ...m, status: "completed" as const } : m)),
        lastActive: { ...s.lastActive, [mission.stat]: Date.now() },
        gold: s.gold,
      };
      const mult = perkMultipliers(s.skills ?? {});
      const perkedXp = Math.round(debuffedXp * (1 + mult.missionPct + (mission.stat === "builder" ? mult.builderPct : 0) + (mission.durationMin !== undefined && mission.durationMin >= 60 ? mult.sprintPct : 0)));
      const goldEarned = mult.bonusGoldPer25 > 0 ? Math.max(1, Math.floor(perkedXp / 25)) : Math.floor(perkedXp / 25);
      next.gold = s.gold + goldEarned;
      const xpResult = applyXpFn(next.xp, perkedXp);
      next.xp = xpResult.xpAfter;
      const result = evaluateAchievements(next);
      next.achievements = result.all;
      persist(next);
      return { xp: perkedXp, leveledUp: xpResult.leveledUp, levelAfter: xpResult.levelAfter };
    },
    [persist],
  );

  const addMission = useCallback(
    (m: Omit<Mission, "id" | "status" | "date" | "createdAt">) => {
      const date = todayString();
      const mission: Mission = {
        ...m,
        id: `${date}-custom-${Date.now()}`,
        date,
        status: "available",
        createdAt: Date.now(),
      };
      persist({ ...stateRef.current, missions: [...stateRef.current.missions, mission] });
    },
    [persist],
  );

  const resetMission = useCallback(
    (id: string) => {
      persist({
        ...stateRef.current,
        missions: stateRef.current.missions.map((m) =>
          m.id === id ? { ...m, status: "available" as const } : m,
        ),
      });
    },
    [persist],
  );

  const missionsForDate = useCallback(
    (date: string) => stateRef.current.missions.filter((m) => m.date === date),
    [],
  );

  const todayMissions = useCallback(() => missionsForDate(todayString()), [missionsForDate]);

  const potentialToday = useCallback(() => {
    return todayMissions()
      .filter((m) => m.status === "available")
      .reduce((sum, m) => sum + m.xp, 0);
  }, [todayMissions]);

  const addEvent = useCallback(
    (e: Omit<LifeEvent, "id" | "createdAt">): XpGainEvent | null => {
      const event: LifeEvent = { ...e, id: `ev-${Date.now()}`, createdAt: Date.now() };
      const next: GameState = {
        ...stateRef.current,
        events: [...stateRef.current.events, event],
      };
      const debuffedXp = Math.round((EVENT_CATEGORY_XP[e.category] ?? 25) * xpMultiplier(stateRef.current));
      const { bonusGoldPer25 } = perkMultipliers(stateRef.current.skills ?? {});
      const nextWithActive = e.stat
        ? { ...next, lastActive: { ...next.lastActive, [e.stat]: Date.now() } }
        : next;
      const xpResult = applyXpFn(nextWithActive.xp, debuffedXp);
      nextWithActive.xp = xpResult.xpAfter;
      nextWithActive.gold = nextWithActive.gold + bonusGoldPer25;
      const result = evaluateAchievements(nextWithActive);
      nextWithActive.achievements = result.all;
      persist(nextWithActive);
      return { xp: debuffedXp, leveledUp: xpResult.leveledUp, levelAfter: xpResult.levelAfter };
    },
    [persist],
  );

  const deleteEvent = useCallback(
    (id: string) => {
      persist({
        ...stateRef.current,
        events: stateRef.current.events.filter((e) => e.id !== id),
      });
    },
    [persist],
  );

  const claimReward = useCallback((rewardId: string) => {
    const s = stateRef.current;
    const reward = s.rewards.find((r) => r.id === rewardId);
    if (!reward || reward.claimedAt || s.gold < reward.cost) return false;
    persist({
      ...s,
      gold: s.gold - reward.cost,
      rewards: s.rewards.map((r) =>
        r.id === rewardId ? { ...r, claimedAt: Date.now() } : r,
      ),
    });
    return true;
  }, [persist]);

  const unlockedSkills = useCallback(() => stateRef.current.skills ?? {}, []);

  const unlockSkillNode = useCallback(
    (nodeId: string): boolean => {
      const s = stateRef.current;
      const def = nodeDefById(nodeId);
      if (!def) return false;
      const unlocked = s.skills ?? {};
      const statOffsets: Record<string, number> = { builder: 40, wealth: 60, knowledge: 80, creativity: 100, social: 120, health: 140 };
      const statLevels: Record<StatKey, number> = {
        builder: Math.floor(statXpFor(s, "builder", statOffsets.builder) / 100) + 1,
        wealth: Math.floor(statXpFor(s, "wealth", statOffsets.wealth) / 100) + 1,
        knowledge: Math.floor(statXpFor(s, "knowledge", statOffsets.knowledge) / 100) + 1,
        creativity: Math.floor(statXpFor(s, "creativity", statOffsets.creativity) / 100) + 1,
        social: Math.floor(statXpFor(s, "social", statOffsets.social) / 100) + 1,
        health: Math.floor(statXpFor(s, "health", statOffsets.health) / 100) + 1,
      };
      if (!canUnlockNode(def, unlocked, gatingStatLevelForNode(def, unlocked, statLevels), s.gold)) return false;
      persist({
        ...s,
        gold: s.gold - def.goldCost,
        skills: { ...unlocked, [def.id]: { unlockedAt: Date.now() } },
      });
      return true;
    },
    [persist],
  );

  const fineXp = useCallback((amount: number) => {
    if (amount <= 0) return;
    const s = stateRef.current;
    const next = Math.max(0, s.xp - amount);
    if (next === s.xp) return;
    persist({ ...s, xp: next });
  }, [persist]);

  const completedDays = useCallback(() => {
    const days = new Set<string>();
    for (const m of stateRef.current.missions) {
      if (m.status === "completed") days.add(m.date);
    }
    return days;
  }, []);

  const streak = useCallback(() => {
    const completed = Array.from(completedDays()).sort().reverse();
    if (completed.length === 0) return 0;
    const today = todayString();
    const yesterday = (() => {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      return d.toISOString().slice(0, 10);
    })();
    if (completed[0] !== today && completed[0] !== yesterday) return 0;
    let count = 1;
    for (let i = 1; i < completed.length; i++) {
      const prev = new Date(completed[i - 1] + "T00:00:00");
      const curr = new Date(completed[i] + "T00:00:00");
      if (Math.round((prev.getTime() - curr.getTime()) / 86400000) === 1) count++;
      else break;
    }
    return count;
  }, [completedDays]);

  const completedCount = useCallback(
    () => stateRef.current.missions.filter((m) => m.status === "completed").length,
    [],
  );

  const addJournalEntry = useCallback(
    (entry: Omit<JournalEntry, "id" | "createdAt">) => {
      persist({
        ...stateRef.current,
        journal: [
          ...stateRef.current.journal,
          { ...entry, id: `j-${Date.now()}`, createdAt: Date.now() },
        ],
      });
    },
    [persist],
  );

  const addHabit = useCallback(
    (h: Omit<Habit, "id" | "checkIns" | "createdAt">) => {
      const habit: Habit = { ...h, id: `hb-${Date.now()}`, checkIns: [], createdAt: Date.now() };
      persist({ ...stateRef.current, habits: [...stateRef.current.habits, habit] });
    },
    [persist],
  );

  const deleteHabit = useCallback(
    (id: string) => {
      persist({
        ...stateRef.current,
        habits: stateRef.current.habits.filter((h) => h.id !== id),
      });
    },
    [persist],
  );

  const checkInHabitAction = useCallback(
    (id: string): HabitCheckInResult | null => {
      const s = stateRef.current;
      const habit = s.habits.find((h) => h.id === id);
      if (!habit) return null;
      const today = todayString();
      const result = checkInHabit(habit, s.xp, today);
      if (result.alreadyChecked) return result;
      const next: GameState = {
        ...s,
        xp: s.xp + result.xp,
        habits: s.habits.map((h) => (h.id === id ? { ...h, checkIns: [...h.checkIns, today] } : h)),
      };
      const evalResult = evaluateAchievements(next);
      next.achievements = evalResult.all;
      persist(next);
      return result;
    },
    [persist],
  );

  const addGoal = useCallback(
    (g: Omit<Goal, "id" | "status" | "createdAt">) => {
      const goal: Goal = { ...g, id: `gl-${Date.now()}`, status: "active", createdAt: Date.now() };
      persist({ ...stateRef.current, goals: [...stateRef.current.goals, goal] });
    },
    [persist],
  );

  const completeGoal = useCallback(
    (id: string): XpGainEvent | null => {
      const s = stateRef.current;
      const goal = s.goals.find((g) => g.id === id && g.status === "active");
      if (!goal) return null;
      const debuffedXp = Math.round(goal.xp * xpMultiplier(s));
      const xpResult = applyXpFn(s.xp, debuffedXp);
      const next: GameState = {
        ...s,
        xp: xpResult.xpAfter,
        gold: s.gold + Math.floor(debuffedXp / 25),
        goals: s.goals.map((g) =>
          g.id === id ? { ...g, status: "completed" as const, completedAt: Date.now() } : g,
        ),
        lastActive: { ...s.lastActive, [goal.stat]: Date.now() },
      };
      const evalResult = evaluateAchievements(next);
      next.achievements = evalResult.all;
      persist(next);
      return { xp: debuffedXp, leveledUp: xpResult.leveledUp, levelAfter: xpResult.levelAfter };
    },
    [persist],
  );

  const deleteGoal = useCallback(
    (id: string) => {
      persist({
        ...stateRef.current,
        goals: stateRef.current.goals.filter((g) => g.id !== id),
      });
    },
    [persist],
  );

  const clearAll = useCallback(() => {
    const themes = stateRef.current.profile.themes ?? [];
    persist({ ...DEFAULT_STATE, missions: generateMissions(todayString(), [], themes) });
    AsyncStorage.removeItem(storageKeyForUser(userId)).catch(() => {});
  }, [persist, userId]);

  const level = useMemo(() => levelFromXp(state.xp), [state.xp]);

  const value = useMemo(
    () => ({
      state,
      loaded,
      updateProfile,
      completeMission,
      addMission,
      resetMission,
      missionsForDate,
      todayMissions,
      potentialToday,
      addEvent,
      fineXp,
      claimReward,
      deleteEvent,
      completedDays,
      streak,
      completedCount,
      addJournalEntry,
      addHabit,
      deleteHabit,
      checkInHabit: checkInHabitAction,
      addGoal,
      completeGoal,
      deleteGoal,
      clearAll,
      unlockSkillNode,
      unlockedSkills,
      level,
    }),
    [
      state,
      loaded,
      updateProfile,
      completeMission,
      addMission,
      resetMission,
      missionsForDate,
      todayMissions,
      potentialToday,
      addEvent,
      fineXp,
      claimReward,
      deleteEvent,
      completedDays,
      streak,
      completedCount,
      addJournalEntry,
      addHabit,
      deleteHabit,
      checkInHabitAction,
      addGoal,
      completeGoal,
      deleteGoal,
      clearAll,
      unlockSkillNode,
      unlockedSkills,
      level,
    ],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used within GameProvider");
  return ctx;
}

export type { EventCategory };
export { STAT_BY_KEY, STAT_DEFS } from "./types";
export { todayString } from "./missions";
