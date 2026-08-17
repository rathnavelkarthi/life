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
  /** Companion archetype ids selected in onboarding (e.g. "gym-freak"). */
  companions?: string[];
  /** Focus theme ids selected in onboarding (e.g. "coding", "fitness"). */
  themes?: string[];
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
  /** Skill tree node id → unlock record. */
  skills: SkillTreeState;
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

// ── Skill Trees (V8) — Builder branches with unlockable perks ────────

export type SkillTreeId =
  | "fullstack"
  | "ai-engineer"
  | "systems-architect"
  | "investor"
  | "entrepreneur"
  | "scholar"
  | "creator";

export interface SkillTreeDef {
  id: SkillTreeId;
  label: string;
  emoji: string;
  tagline: string;
  color: string; // hex accent
}

export type PerkKind =
  | "xp-boost" // +% XP on the tree's stat missions
  | "gold-boost" // +N gold per 25 XP earned
  | "sprint-bonus" // +% XP during deep-work sprints (missions >= 60 min)
  | "stat-boost" // flat +N to the tree's stat level display
  | "mission-xp" // +% XP on ALL missions
  | "event-bonus" // +% XP on timeline events of matching categories
  | "journal-bonus" // +% XP on journal entries
  | "interest"; // +% gold earned per level per day (investor)

export interface SkillNodeDef {
  id: string;
  label: string;
  description: string;
  tree: SkillTreeId;
  /** Prerequisite node ids (within the same tree) that must be unlocked first. */
  requires: string[];
  /** Level required on the tree's base stat to unlock. */
  statLevelReq: number;
  /** The stat whose level is checked for unlocking (Builder trees gate on builder, Wealth on wealth, Knowledge on knowledge). */
  gatingStat: StatKey;
  /** Gold cost to unlock. */
  goldCost: number;
  kind: PerkKind;
  value: number; // pct or flat amount
}

/** Which stat a tree specializes in. */
export function treeStat(tree: SkillTreeId): StatKey {
  if (tree === "fullstack" || tree === "ai-engineer" || tree === "systems-architect") return "builder";
  if (tree === "investor" || tree === "entrepreneur") return "wealth";
  return "knowledge";
}

export const SKILL_TREES: SkillTreeDef[] = [
  {
    id: "fullstack",
    label: "Full-Stack Engineer",
    emoji: "🧱",
    tagline: "Ship products end to end — faster, cleaner, pricier.",
    color: "#22D3EE",
  },
  {
    id: "ai-engineer",
    label: "AI Engineer",
    emoji: "🤖",
    tagline: "Wield AI as your weapon — agents, pipelines, leverage.",
    color: "#A78BFA",
  },
  {
    id: "systems-architect",
    label: "Systems Architect",
    emoji: "🏛️",
    tagline: "Design systems that outlive trends and scale quietly.",
    color: "#4ADE80",
  },
  {
    id: "investor",
    label: "Investor",
    emoji: "📈",
    tagline: "Let money work for you — compounding is your cheat code.",
    color: "#4ADE80",
  },
  {
    id: "entrepreneur",
    label: "Entrepreneur",
    emoji: "🚀",
    tagline: "Build income streams — the founder who ships sells.",
    color: "#FBBF24",
  },
  {
    id: "scholar",
    label: "Scholar",
    emoji: "📚",
    tagline: "Read, research, absorb — knowledge compounds in silence.",
    color: "#A78BFA",
  },
  {
    id: "creator",
    label: "Creator",
    emoji: "🎬",
    tagline: "Turn what you know into content, reach, and audience.",
    color: "#FB7185",
  },
];

/** Builder branches: 4 nodes per tree, chained linearly with a fork feel. */
export const SKILL_NODES: SkillNodeDef[] = [
  // Full-Stack Engineer
  { id: "fs-rapid-prototyping", label: "Rapid Prototyping", description: "+10% XP on Builder missions — ship the first version, learn from it.", tree: "fullstack", requires: [], statLevelReq: 2, gatingStat: "builder", goldCost: 2, kind: "xp-boost", value: 0.1 },
  { id: "fs-client-work", label: "Client Shipper", description: "+10% XP on Builder missions — real clients sharpen real skills.", tree: "fullstack", requires: ["fs-rapid-prototyping"], statLevelReq: 4, gatingStat: "builder", goldCost: 4, kind: "xp-boost", value: 0.1 },
  { id: "fs-deep-sprints", label: "Deep Work Sprints", description: "+25% XP on missions 60+ min — reward the marathon sessions.", tree: "fullstack", requires: ["fs-client-work"], statLevelReq: 6, gatingStat: "builder", goldCost: 6, kind: "sprint-bonus", value: 0.25 },
  { id: "fs-mastery", label: "Full-Stack Mastery", description: "+15% XP on ALL missions — you build everything.", tree: "fullstack", requires: ["fs-deep-sprints"], statLevelReq: 8, gatingStat: "builder", goldCost: 10, kind: "mission-xp", value: 0.15 },
  // AI Engineer
  { id: "ai-agent-workflows", label: "Agent Workflows", description: "+5 gold per 25 XP earned — let agents multiply your output.", tree: "ai-engineer", requires: [], statLevelReq: 2, gatingStat: "builder", goldCost: 2, kind: "gold-boost", value: 5 },
  { id: "ai-prompt-engineering", label: "Prompt Engineering", description: "+5 gold per 25 XP earned — the right prompt is worth XP.", tree: "ai-engineer", requires: ["ai-agent-workflows"], statLevelReq: 4, gatingStat: "builder", goldCost: 4, kind: "gold-boost", value: 5 },
  { id: "ai-twin-override", label: "Twin Override", description: "+3 gold per 25 XP earned — your Digital Twin works overtime.", tree: "ai-engineer", requires: ["ai-prompt-engineering"], statLevelReq: 6, gatingStat: "builder", goldCost: 6, kind: "gold-boost", value: 3 },
  { id: "ai-mastery", label: "AI Mastery", description: "+2 to displayed Builder level — the machine bows to you.", tree: "ai-engineer", requires: ["ai-twin-override"], statLevelReq: 8, gatingStat: "builder", goldCost: 10, kind: "stat-boost", value: 2 },
  // Systems Architect
  { id: "sa-architecture", label: "System Design", description: "+10% XP on Builder missions — architecture earns.", tree: "systems-architect", requires: [], statLevelReq: 2, gatingStat: "builder", goldCost: 2, kind: "xp-boost", value: 0.1 },
  { id: "sa-automation", label: "Automation Core", description: "+10% XP on Builder missions — automate the boring.", tree: "systems-architect", requires: ["sa-architecture"], statLevelReq: 4, gatingStat: "builder", goldCost: 4, kind: "xp-boost", value: 0.1 },
  { id: "sa-resilience", label: "Resilient Systems", description: "+25% XP on missions 60+ min — stable systems survive deep work.", tree: "systems-architect", requires: ["sa-automation"], statLevelReq: 6, gatingStat: "builder", goldCost: 6, kind: "sprint-bonus", value: 0.25 },
  { id: "sa-mastery", label: "Architect Mastery", description: "+15% XP on ALL missions — everything is a system now.", tree: "systems-architect", requires: ["sa-resilience"], statLevelReq: 8, gatingStat: "builder", goldCost: 10, kind: "mission-xp", value: 0.15 },
  // Investor
  { id: "iv-compounder", label: "The Compounder", description: "+1 gold per 25 XP earned — every effort earns interest.", tree: "investor", requires: [], statLevelReq: 2, gatingStat: "builder", goldCost: 2, kind: "gold-boost", value: 1 },
  { id: "iv-deal-spotter", label: "Deal Spotter", description: "+10% XP on money & project timeline events — opportunities have value.", tree: "investor", requires: ["iv-compounder"], statLevelReq: 4, gatingStat: "builder", goldCost: 4, kind: "event-bonus", value: 0.1 },
  { id: "iv-portfolio", label: "Portfolio Builder", description: "+3 gold per 25 XP earned — diversified rewards.", tree: "investor", requires: ["iv-deal-spotter"], statLevelReq: 6, gatingStat: "builder", goldCost: 6, kind: "gold-boost", value: 3 },
  { id: "iv-mastery", label: "Market Mastery", description: "+10% XP on ALL missions — capital and skill grow together.", tree: "investor", requires: ["iv-portfolio"], statLevelReq: 8, gatingStat: "builder", goldCost: 10, kind: "mission-xp", value: 0.1 },
  // Entrepreneur
  { id: "en-hustler", label: "Hustle Economy", description: "+10% XP on Wealth missions — grinding pays.", tree: "entrepreneur", requires: [], statLevelReq: 2, gatingStat: "builder", goldCost: 2, kind: "xp-boost", value: 0.1 },
  { id: "en-client-magnet", label: "Client Magnet", description: "+10% XP on money timeline events — deals accelerate.", tree: "entrepreneur", requires: ["en-hustler"], statLevelReq: 4, gatingStat: "builder", goldCost: 4, kind: "event-bonus", value: 0.1 },
  { id: "en-scaler", label: "Scale Operator", description: "+25% XP on missions 60+ min — founders eat big blocks of time.", tree: "entrepreneur", requires: ["en-client-magnet"], statLevelReq: 6, gatingStat: "builder", goldCost: 6, kind: "sprint-bonus", value: 0.25 },
  { id: "en-mastery", label: "Founder Mastery", description: "+2 gold per 25 XP earned — the founder takes a cut.", tree: "entrepreneur", requires: ["en-scaler"], statLevelReq: 8, gatingStat: "builder", goldCost: 10, kind: "gold-boost", value: 2 },
  // Scholar
  { id: "sc-bookworm", label: "Bookworm", description: "+10% XP on Knowledge missions — reading is training.", tree: "scholar", requires: [], statLevelReq: 2, gatingStat: "builder", goldCost: 2, kind: "xp-boost", value: 0.1 },
  { id: "sc-journal-keeper", label: "Journal Keeper", description: "+20% XP on journal entries — reflection compounds.", tree: "scholar", requires: ["sc-bookworm"], statLevelReq: 4, gatingStat: "builder", goldCost: 4, kind: "journal-bonus", value: 0.2 },
  { id: "sc-researcher", label: "Research Deep-Dive", description: "+10% XP on skill timeline events — what you learn, you log.", tree: "scholar", requires: ["sc-journal-keeper"], statLevelReq: 6, gatingStat: "builder", goldCost: 6, kind: "event-bonus", value: 0.1 },
  { id: "sc-mastery", label: "Scholar Mastery", description: "+2 to displayed Knowledge stat — wisdom earned.", tree: "scholar", requires: ["sc-researcher"], statLevelReq: 8, gatingStat: "builder", goldCost: 10, kind: "stat-boost", value: 2 },
  // Creator
  { id: "cr-content-crafter", label: "Content Crafter", description: "+10% XP on creativity missions — create to level.", tree: "creator", requires: [], statLevelReq: 2, gatingStat: "builder", goldCost: 2, kind: "xp-boost", value: 0.1 },
  { id: "cr-storyteller", label: "Storyteller", description: "+10% XP on media & journal events — every story earns.", tree: "creator", requires: ["cr-content-crafter"], statLevelReq: 4, gatingStat: "builder", goldCost: 4, kind: "event-bonus", value: 0.1 },
  { id: "cr-audience", label: "Audience Builder", description: "+3 gold per 25 XP earned — followers pay dividends.", tree: "creator", requires: ["cr-storyteller"], statLevelReq: 6, gatingStat: "builder", goldCost: 6, kind: "gold-boost", value: 3 },
  { id: "cr-mastery", label: "Creator Mastery", description: "+15% XP on ALL missions — the audience amplifies everything.", tree: "creator", requires: ["cr-audience"], statLevelReq: 8, gatingStat: "builder", goldCost: 10, kind: "mission-xp", value: 0.15 },
];

export type SkillTreeState = Record<string, { unlockedAt: number }>;

export const SKILL_TREE_STORAGE_KEY = "lifeos_skills.v1";

export function nodeDefById(id: string): SkillNodeDef | undefined {
  return SKILL_NODES.find((n) => n.id === id);
}

export function nodesForTree(tree: SkillTreeId): SkillNodeDef[] {
  return SKILL_NODES.filter((n) => n.tree === tree);
}

/** Can the player unlock this node right now? */
export function canUnlockNode(
  node: SkillNodeDef,
  unlocked: SkillTreeState,
  gatingStatLevel: number,
  gold: number,
): boolean {
  if (unlocked[node.id]) return false;
  if (gatingStatLevel < node.statLevelReq) return false;
  if (gold < node.goldCost) return false;
  if (node.requires.some((r) => !unlocked[r])) return false;
  return true;
}

/** The stat level relevant to a node: its gating stat level, including perk stat-boosts. */
export function gatingStatLevelForNode(
  node: SkillNodeDef,
  unlocked: SkillTreeState,
  statLevels: Record<StatKey, number>,
): number {
  const base = statLevels[node.gatingStat] ?? 1;
  const { statBoost } = perkMultipliers(unlocked);
  return base + (statBoost[node.gatingStat] ?? 0);
}

/**
 * Deterministic per-stat level model (mirrors stats.tsx + missions.ts seeding):
 * completed mission XP for the stat, plus a small personal offset so each stat
 * never shows 0 on a fresh account. Level = floor(xp / 100) + 1.
 */
export function statXpFor(state: GameState, stat: StatKey, seedOffset = 0): number {
  const earned = state.missions
    .filter((m) => m.status === "completed" && m.stat === stat)
    .reduce((sum, m) => sum + m.xp, 0);
  const habitXp = state.habits
    .filter((h) => h.stat === stat)
    .reduce((sum, h) => sum + h.checkIns.length * h.xp, 0);
  return earned + habitXp + seedOffset;
}

export function statLevelFor(state: GameState, stat: StatKey, seedOffset = 0): number {
  return Math.floor(statXpFor(state, stat, seedOffset) / 100) + 1;
}

/** Effective multipliers from all unlocked perks. */
export function perkMultipliers(unlocked: SkillTreeState) {
  let missionPct = 0; // applies to every XP gain
  let builderPct = 0; // extra on missions with stat=builder
  let wealthPct = 0; // extra on missions with stat=wealth
  let knowledgePct = 0; // extra on missions with stat=knowledge
  let sprintPct = 0; // extra when mission duration >= 60
  let bonusGoldPer25 = 0;
  const statBoost: Partial<Record<StatKey, number>> = {};
  let eventPct = 0; // +% XP on qualifying timeline events
  let journalPct = 0; // +% XP on journal entries
  for (const id of Object.keys(unlocked)) {
    const def = nodeDefById(id);
    if (!def) continue;
    const tStat = treeStat(def.tree);
    if (def.kind === "mission-xp") missionPct += def.value;
    if (def.kind === "xp-boost") {
      if (tStat === "builder") builderPct += def.value;
      else if (tStat === "wealth") wealthPct += def.value;
      else if (tStat === "knowledge") knowledgePct += def.value;
    }
    if (def.kind === "sprint-bonus") sprintPct += def.value;
    if (def.kind === "gold-boost") bonusGoldPer25 += def.value;
    if (def.kind === "stat-boost") statBoost[tStat] = (statBoost[tStat] ?? 0) + def.value;
    if (def.kind === "event-bonus") eventPct += def.value;
    if (def.kind === "journal-bonus") journalPct += def.value;
  }
  return { missionPct, builderPct, wealthPct, knowledgePct, sprintPct, bonusGoldPer25, statBoost, eventPct, journalPct };
}

/** Apply perk multipliers to an XP gain. */
export function applyPerkXp(
  xp: number,
  unlocked: SkillTreeState,
  opts: { stat: StatKey; durationMin?: number } = { stat: "builder" },
): number {
  const { missionPct, builderPct, wealthPct, knowledgePct, sprintPct } = perkMultipliers(unlocked);
  let result = xp;
  result = result * (1 + missionPct);
  if (opts.stat === "builder") result = result * (1 + builderPct);
  else if (opts.stat === "wealth") result = result * (1 + wealthPct);
  else if (opts.stat === "knowledge") result = result * (1 + knowledgePct);
  if (opts.durationMin !== undefined && opts.durationMin >= 60) result = result * (1 + sprintPct);
  return Math.round(result);
}

/** Apply perk bonuses to XP gained from timeline events (money/decisions/skills qualify). */
export function applyPerkEventXp(xp: number, unlocked: SkillTreeState): number {
  const { eventPct } = perkMultipliers(unlocked);
  if (eventPct <= 0) return xp;
  return Math.round(xp * (1 + eventPct));
}

/** Apply perk bonuses to XP gained from journal entries. */
export function applyPerkJournalXp(xp: number, unlocked: SkillTreeState): number {
  const { journalPct } = perkMultipliers(unlocked);
  if (journalPct <= 0) return xp;
  return Math.round(xp * (1 + journalPct));
}

/** Apply perk bonuses to gold earned for an XP gain. */
export function applyPerkGold(earnedGold: number, unlocked: SkillTreeState): number {
  const { bonusGoldPer25 } = perkMultipliers(unlocked);
  if (bonusGoldPer25 <= 0) return earnedGold;
  // bonusGoldPer25 is granted per 25 XP earned; earnedGold * 25 approximates XP earned this tick
  const xpEquivalent = Math.max(0, earnedGold * 25);
  return Math.round(earnedGold + (xpEquivalent / 25) * bonusGoldPer25);
}
