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

export const DEFAULT_STATE: GameState = {
  profile: {
    name: "Player",
    className: "Nomad",
    avatar: "🧑‍💻",
    createdAt: Date.now(),
  },
  xp: 0,
  missions: [],
  events: [],
  achievements: SEED_ACHIEVEMENTS.map((a) => ({ ...a })),
  journal: [],
  habits: [],
  goals: [],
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
  level: number;
}

const GameContext = createContext<GameContextValue | null>(null);

function makeInitialState(): GameState {
  const s: GameState = { ...DEFAULT_STATE };
  const date = todayString();
  s.missions = generateMissions(date, []);
  return s;
}

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<GameState>(DEFAULT_STATE);
  const [loaded, setLoaded] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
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
          };
          const date = todayString();
          // ensure missions exist for today
          const todayCount = merged.missions.filter((m) => m.date === date).length;
          if (todayCount === 0) {
            merged.missions = [
              ...merged.missions.filter((m) => m.date === date),
              ...generateMissions(date, merged.missions.filter((m) => m.date === date)),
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
      }
    })();
  }, []);

  const persist = useCallback((next: GameState) => {
    setState(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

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
      const next: GameState = {
        ...s,
        missions: s.missions.map((m) => (m.id === id ? { ...m, status: "completed" as const } : m)),
      };
      const xpResult = applyXpFn(next.xp, mission.xp);
      next.xp = xpResult.xpAfter;
      const result = evaluateAchievements(next);
      next.achievements = result.all;
      persist(next);
      return { xp: mission.xp, leveledUp: xpResult.leveledUp, levelAfter: xpResult.levelAfter };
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
      const xpAmount = EVENT_CATEGORY_XP[e.category] ?? 25;
      const xpResult = applyXpFn(next.xp, xpAmount);
      next.xp = xpResult.xpAfter;
      const result = evaluateAchievements(next);
      next.achievements = result.all;
      persist(next);
      return { xp: xpAmount, leveledUp: xpResult.leveledUp, levelAfter: xpResult.levelAfter };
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
      const xpResult = applyXpFn(s.xp, goal.xp);
      const next: GameState = {
        ...s,
        xp: xpResult.xpAfter,
        goals: s.goals.map((g) =>
          g.id === id ? { ...g, status: "completed" as const, completedAt: Date.now() } : g,
        ),
      };
      const evalResult = evaluateAchievements(next);
      next.achievements = evalResult.all;
      persist(next);
      return { xp: goal.xp, leveledUp: xpResult.leveledUp, levelAfter: xpResult.levelAfter };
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
    persist({ ...DEFAULT_STATE, missions: generateMissions(todayString(), []) });
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
  }, [persist]);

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
