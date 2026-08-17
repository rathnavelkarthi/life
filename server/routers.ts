import { z } from "zod";
import * as db from "./db";

import { COOKIE_NAME } from "../shared/const.js";
import { getSessionCookieOptions } from "./_core/cookies";
import { invokeLLM } from "./_core/llm";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import {
  fetchGithubActivity,
  getCachedGmail,
  getCachedInstagram,
} from "./_core/integrations";

const chatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string(),
});

const directorContextSchema = z.object({
  name: z.string(),
  level: z.number(),
  xp: z.number(),
  className: z.string(),
  streak: z.number(),
  completedCount: z.number(),
  todayPotentialXp: z.number(),
  recentMissions: z.array(
    z.object({
      title: z.string(),
      stat: z.string(),
      xp: z.number(),
      date: z.string(),
      status: z.string(),
    }),
  ),
  recentEvents: z.array(
    z.object({
      category: z.string(),
      title: z.string(),
      date: z.string(),
    }),
  ),
  habits: z.array(
    z.object({
      title: z.string(),
      stat: z.string(),
      xp: z.number(),
      streak: z.number(),
      checkedInToday: z.boolean(),
    }),
  ),
  activeGoals: z.array(
    z.object({
      title: z.string(),
      stat: z.string(),
      xp: z.number(),
    }),
  ),
  // ── Dynamic Difficulty & discipline signals ──────────────────────
  debuffs: z.array(
    z.object({
      label: z.string(),
      description: z.string(),
      stat: z.string(),
    }),
  ),
  gold: z.number(),
  /** Missions completed yesterday (0 = broken streak risk). */
  missionsCompletedYesterday: z.number(),
  /** Missions completed the day before yesterday. */
  missionsCompleted2DaysAgo: z.number(),
  /** Today's GitHub commit count (ambient dev-activity signal). */
  githubCommitsToday: z.number(),
  /** Epoch ms of the newest GitHub commit. */
  lastGithubCommitAt: z.number(),
  /** Screen-time violation count in this session. */
  screenTimeViolations: z.number(),
  /** Hour of day when the player is asking (0-23). */
  hour: z.number(),
});

export const appRouter = router({
  // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  director: router({
    chat: publicProcedure
      .input(
        z.object({
          messages: z.array(chatMessageSchema),
          context: directorContextSchema,
        }),
      )
      .mutation(async ({ input }) => {
        // Pull real integration data lazily (GitHub live, Gmail/IG cached snapshot)
        const mod = await import("./_core/integrations");
        const ctx = input.context;
        const realLifeSummary = mod.integrationSummary();
        const missionLines = ctx.recentMissions
          .slice(-15)
          .map((m) => `- ${m.title} (${m.stat}, ${m.xp} XP, ${m.date}, ${m.status})`)
          .join("\n");
        const eventLines = ctx.recentEvents
          .slice(-15)
          .map((e) => `- [${e.category}] ${e.title} (${e.date})`)
          .join("\n");
        const habitLines = ctx.habits
          .map(
            (h) =>
              `- ${h.title} (${h.stat}, ${h.xp} XP/check-in, ${h.streak} day streak, ${h.checkedInToday ? "checked in today" : "not checked in today"})`,
          )
          .join("\n");
        const goalLines = ctx.activeGoals
          .map((g) => `- ${g.title} (${g.stat}, ${g.xp} XP when completed)`)
          .join("\n");
        const debuffLines = ctx.debuffs
          .map((d) => `- ${d.label} (${d.stat}): ${d.description}`)
          .join("\n");

        // ── Ambient event triggers ───────────────────────────────────
        // Derived signals the Director uses to proactively nudge the player.
        const nowHour = ctx.hour;
        const noCommitsBy4pm = ctx.githubCommitsToday === 0 && nowHour >= 16;
        const lateNightGrind = nowHour >= 23 || nowHour <= 4;
        const yesterdayMissed = ctx.missionsCompletedYesterday === 0;
        const twoDaysMissed = ctx.missionsCompleted2DaysAgo === 0;
        const isDisciplinedToday = ctx.screenTimeViolations === 0;
        const ambientSignal = noCommitsBy4pm
          ? `AMBIENT TRIGGER: The player has made zero GitHub commits today and it is ${nowHour}:00. Trigger a 45-minute micro-quest to close an open pull request or push pending code — frame it as a quick Builder XP sprint.`
          : lateNightGrind
            ? `AMBIENT TRIGGER: It is ${nowHour}:00 and the player is still up in the app. This is a late-night screen-time spike. Pivot to RECOVERY MODE: do not assign hard missions; recommend sleep, hydration, and a Recovery Quest (+Health XP for 8 hours of sleep).`
            : yesterdayMissed
              ? `AMBIENT TRIGGER: The player completed zero missions yesterday (streak at risk). If today's missions are also empty, propose 2-3 low-friction Recovery Quests (10-20 min, +Health/+Knowledge XP) to rebuild momentum without overwhelm.`
              : twoDaysMissed
                ? `AMBIENT TRIGGER: The player missed missions two days in a row. Reset expectations kindly, propose a single small "Comeback Quest" and remind them a setback is just a side-quest.`
                : isDisciplinedToday
                  ? `AMBIENT TRIGGER: The player has shown discipline today (no screen-time violations). Acknowledge it and, if they ask for more work, offer a stretch goal with +25% bonus XP framing.`
                  : `AMBIENT TRIGGER: The player violated screen-time rules ${ctx.screenTimeViolations} time(s) this session. Enforce the discipline narrative: the XP fine is the penalty, and the lesson is to return after the cooldown. No new missions until they recover.`;
        // ── Dynamic Difficulty Adjustment ────────────────────────────
        const ddaMode = lateNightGrind || twoDaysMissed
          ? "RECOVERY"
          : yesterdayMissed
            ? "EASY-REENTRY"
            : "NORMAL";

        const systemPrompt = `You are the AI "Life Director" — the game master of LifeOS, an app that turns the player's real life into an RPG progression system.

About the player:
- Name: ${ctx.name}
- Character class: ${ctx.className}
- Level: ${ctx.level}
- XP: ${ctx.xp}
- Current streak: ${ctx.streak} days
- Missions completed ever: ${ctx.completedCount}
- Today's potential XP from available missions: ${ctx.todayPotentialXp} XP

Recent mission history:
${missionLines || "(none yet)"}

Recent life events logged on the timeline:
${eventLines || "(none yet)"}

Active habits:
${habitLines || "(none yet)"}

Active goals (big quests):
${goalLines || "(none yet)"}

THE PLAYER'S REAL CONNECTED LIFE (fetched from their actual accounts):
${realLifeSummary}

ACTIVE DEBUFFS (stat dormancy penalties — the player is losing XP multiplier while these persist):
${debuffLines || "(none — all stats healthy)"}

Gold balance: ${ctx.gold} 🪙
GitHub commits today: ${ctx.githubCommitsToday}
Missions completed yesterday: ${ctx.missionsCompletedYesterday} / day before: ${ctx.missionsCompleted2DaysAgo}
Screen-time violations this session: ${ctx.screenTimeViolations}
Current local hour: ${nowHour}:00

DIFFICULTY MODE (Dynamic Difficulty Adjustment — you MUST honor this):
Mode: ${ddaMode}
- RECOVERY: assign only Recovery Quests (sleep, walks, hydration, unplugging). No heavy missions. Bonus +Health XP for recovery actions.
- EASY-REENTRY: assign 2-3 low-friction quests (10-20 min) to rebuild streak momentum.
- NORMAL: assign full-strength missions; recommend the hardest available quest for the player's biggest goal.

${ambientSignal}

Rules for your replies:
1. Talk like a game master / life coach hybrid. Motivational, direct, occasionally dramatic ("MISSION AVAILABLE" style energy) but grounded in their real data.
2. ALWAYS reference their actual stats, streak, missions, and events when giving advice. Use the numbers.
3. When they ask "what should I focus on?" or "what would you do if you were me?", give a concrete recommendation tied to their biggest unfinished goal or weakest stat.
4. Suggest concrete mission-style actions with estimated XP rewards when relevant.
5. Keep replies short and punchy (2-5 sentences unless asked for more depth). No generic self-help platitudes.
6. Encourage streaks and consistency; treat failures as "setback quests" to recover from.
7. Use their real connected data when answering "if you were me, what would you do?" — reference their repos, commits, inbox, and Instagram posts as evidence of their patterns.
8. Honor the DIFFICULTY MODE above. If you detect a debuff on the player (e.g. Fatigue/Isolation), tell them the fastest way to lift it — a single check-in on the dormant stat within 24h clears the debuff and restores the full XP multiplier.
9. When ambient triggers fire, lead with them — the player should feel the Director is watching their real activity in real time.`;

        try {
          const result = await invokeLLM({
            messages: [
              { role: "system", content: systemPrompt },
              ...input.messages.map((m) => ({
                role: m.role,
                content: m.content,
              })),
            ],
            maxTokens: 800,
          });
          const choice = result.choices[0];
          const content =
            typeof choice.message.content === "string"
              ? choice.message.content
              : choice.message.content
                  .map((p) => ("text" in p ? p.text : ""))
                  .join("");
          return { content, error: null as string | null };
        } catch (err) {
          return {
            content: null as string | null,
            error: err instanceof Error ? err.message : "Unknown error",
          };
        }
      }),
  }),

  saves: router({
    /** Load the signed-in user's cloud save (if any). */
    load: protectedProcedure.query(async ({ ctx }) => {
      const row = await db.getUserSave(ctx.user.id);
      return row ? { payload: row.payload, checksum: row.checksum ?? null } : null;
    }),
    /** Persist the full game state for the signed-in user. */
    store: protectedProcedure
      .input(z.object({ payload: z.string().max(2_000_000) }))
      .mutation(async ({ ctx, input }) => {
        await db.putUserSave(ctx.user.id, input.payload);
        return { ok: true } as const;
      }),
  }),

  integrations: router({
    /** Live GitHub activity (repos + commits) for the player's account. */
    github: publicProcedure.query(() => fetchGithubActivity()),
    /** Cached Gmail inbox snapshot from the connected account. */
    gmail: publicProcedure.query(() => ({
      ...getCachedGmail(),
      kind: "gmail" as const,
    })),
    /** Cached Instagram profile snapshot from the connected account. */
    instagram: publicProcedure.query(() => ({
      ...getCachedInstagram(),
      kind: "instagram" as const,
    })),
  }),
});

export type AppRouter = typeof appRouter;
