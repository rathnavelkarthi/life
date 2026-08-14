# LifeOS — Your Life as a Game: Interface Design

Mobile portrait (9:16), one-handed usage, iOS HIG-aligned, RPG-arcade aesthetic with a polished dark-first look.

## Concept

A GTA/RPG-style life progression app. Dark charcoal UI with neon accents, terminal-mission typography for the AI Director, and gold/energy gradients for XP moments. The app should feel like a game HUD overlaying real life.

## Color Choices

- **Background**: near-black charcoal `#0B0E12` (light: `#F7F8FA`)
- **Primary**: electric cyan `#22D3EE` (accent — links, active states, tints)
- **XP Gold**: `#FACC15` (XP, level, streak moments)
- **Mission Magenta**: `#E879F9` (missions, quest cards)
- **Stat palette**: per-stat colors (Builder cyan, Wealth green `#4ADE80`, Knowledge violet `#A78BFA`, Creativity rose `#FB7185`, Social amber `#FBBF24`, Health teal `#2DD4BF`)
- **Surface**: `#141921` cards on dark; `#FFFFFF` cards on light
- **Border**: `#262E3A`; success/warning/error standard

## Screen List

1. **Character (Home tab, index)** — the main HUD
   - Character avatar (generated/emoji-based avatar with class badge)
   - Level pill: `LEVEL 27 — RATHNAVEL`
   - XP progress bar with glow: `████████░░ 8,420 / 10,000 XP`
   - Stat grid: 6 stats (💻 Builder, 💰 Wealth, 🧠 Knowledge, 🎨 Creativity, 🤝 Social, ❤️ Health) each with level bar
   - Today's potential XP line; streak counter with fire
2. **Missions (Tab)** — daily mission board
   - "MISSION AVAILABLE" header with today's date
   - Mission cards: title, XP reward (+250 XP), stat it feeds, duration, status (available/completed/failed)
   - "Today's potential XP" summary bar at bottom
   - Complete button → XP gain animation + haptic
   - Add custom mission FAB
3. **Timeline (Tab)** — Life Timeline
   - Horizontal year scroller (2026): Jan → Dec
   - Month detail: events grouped (projects started, money earned, skills acquired, places, decisions, achievements, failures, people, journal)
   - Empty-state prompt to log first entry; "Add life event" sheet
4. **AI Director (Tab)** — the game master
   - Morning briefing card: "Yesterday you completed N missions… spend 90 min on X to reach Level N+1"
   - Recommended mission card
   - Chat interface with the AI: ask "What should I focus on?", get recommendations grounded in actual user data
5. **Stats & Achievements (Tab)** — deep analytics
   - Weekly XP chart (bar chart, last 7 days)
   - Per-stat history, achievements gallery (badges unlocked via rules: first mission, 7-day streak, level milestones, 100 events)
   - Achievements grid with locked/unlocked states

## Key User Flows

- **Complete a mission**: Missions tab → tap mission card → confirm complete → success haptic + XP animation → XP added, stat bar bumps, level-up toast if threshold crossed → mission moves to completed.
- **Morning briefing**: open AI Director tab → greeting card recomputed daily from actual mission history; tap "Generate my missions" to produce today's mission list.
- **Log a life event**: Timeline tab → Add event → choose category + title + optional note/date → appears on timeline month grid; contributes stat XP.
- **Level up**: any XP gain that crosses level threshold → level-up toast with character animation, level pill updates everywhere.
- **Settings**: character name, class, avatar emoji, reset data (stored in AsyncStorage).

## Data Model (AsyncStorage, no backend needed)

- `profile`: name, class, avatar emoji, xp, createdAt
- `missions`: { id, title, xp, stat, duration, date, status, createdAt }
- `events`: { id, type, title, note, date, stat? }
- `achievements`: { id, title, desc, icon, rule, unlockedAt? }
- `journal/chat`: { id, role, content, createdAt }

## Gamification Engine (lib)

- Level curve: XP-to-level table (level n needs ~ (n^2 * 300) XP cumulative).
- `applyXp(amount)` → returns { newLevel, leveledUp, xpBefore, xpAfter }.
- Achievement rule checker runs on every mutation.
- Streaks computed from completed mission dates.
- AI Director briefing = pure deterministic template built from real data (missions completed yesterday, potential today) + optional server LLM chat for the "Life Director" conversations (use the built-in server LLM via tRPC).
