# LifeOS Build Notes (internal)

## CURRENT TASK: V10 master redesign
User mockup: /home/ubuntu/upload/file_00000000ff608208a3066f89f37e1cbc.png (10 screens)
Brief: /home/ubuntu/upload/pasted_content.txt (1328 lines, design language + feature spec)

### Mockup screens (verbatim summary):
1. HOME COMMAND CENTER: "Good evening, RATHNAVEL 👋" / LEVEL 12 — NOMAD / 7,420/8,000 XP (+580 XP to Level 13) / TODAY'S SCORE 82/100 ring "You're having a strong day!" / tiles Work 88% Health 62% Money 74% Learning 91% + Creation 87% Social 48% Personal 68% / AI LIFE DIRECTOR panel w/ robot avatar + "You shipped 2 things yesterday and earned ₹18,500. Let's keep the momentum." + mint pill "Talk to Director →"
2. MISSIONS "TODAY'S QUESTS": segmented Today/Upcoming/Completed; "SATURDAY, AUGUST 15 · Today's potential XP: 480 XP"; HIGH PRIORITY 💰 "Follow up on ₹15,000 pending payment" +120 XP 🔒 Wealth ⏱ 15 min; BUILDER "</>" "Ship the Meenamma homepage" +300 XP ⏱ 60 min; CREATOR 🎨 "Publish one piece of content" +180 XP 30 min; HEALTH ❤️ "Complete today's movement session" +80 XP 20 min
3. LIFE TIMELINE "YOUR STORY": 2026 dropdown, month row JAN..AUG; entries w/ date pill: "AUG 15 Reached Level 12 +520 XP", "AUG 14 Shipped new feature / Meenamma Project +150 XP", "AUG 14 Payment received / ₹25,000 from OnlyPage +100 XP", "AUG 13 Published new content / Instagram +80 XP", "AUG 17 Completed AI course / Prompt Engineering +90 XP"; "View full timeline →"; + button
4. HABITS "DAILY RITUALS": CURRENT STREAK 12 days w/ fire image, "Today: 5/6 completed" bar; tabs All Habits/My Rituals; rows: Wake up before 7:00 AM +20 ✓, 20 min Movement +25 ✓, Read 10 pages +20 ✓, No Junk Food +15 ○, Plan Today's Mission +20 ✓, Meditate 10 Minutes ○; + button
5. LIFE FEED "REAL LIFE SIGNALS": header w/ "• Live"; pills All/Signals/Highlights; ⚡ Builder Signal "2 MIN AGO Pushed 4 commits to Meenamma +45 XP" GitHub icon; 💰 Wealth Signal "18 MIN AGO Invoice #INV-102 paid by OnlyPage +100 XP" bank; ✉ Email Signal "2 HOURS AGO 7 important emails received +25 XP" Gmail; 🏃 Health Signal "3 HOURS AGO Walked 6,312 steps +20 XP"; 🎯 Focus Signal "5 HOURS AGO Deep focus time: 2h 15m"
6. GOALS "EPIC QUESTS": tabs Epic Quests/Milestones; "BUILD A ₹10L BUSINESS" ⚔️ "₹2,40,000 / ₹10,00,000 24%", "Estimated completion: Oct 2026", "Next Milestone ₹3L Revenue" "₹2,40,000 / ₹3,00,000 80%"; "LAUNCH MY FIRST PRODUCT" 🚀 "In Progress 3/7 Milestones completed 48%"; + button
7. CHARACTER "YOUR PROFILE": circular photo avatar, RATHNAVEL, LEVEL 12, NOMAD; "7,420 / 8,000 XP" bar; row "12 Level 7 Achievements 1,250 Gold 2 Skill Points"; CORE STATS: Builder 82 +12%, Wealth 71 +8%, Knowledge 84 +15%, Health 63 +5%, Creativity 91 +18%
8. STATS "PERFORMANCE OVERVIEW": date range pill "Aug 9 — Aug 15"; cards "1,840 XP Earned", "28 Missions Done", "🔥 28 Day Streak"; "XP OVER LAST 7 DAYS" line chart tooltip "820 XP" Su..Sa; STAT GROWTH bars Builder +120 XP, Wealth +80 XP
9. DIRECTOR CHAT: "I've analyzed your signals. Here's what matters. / You're doing great with Builder and Creativity. / But your health and sleep are slipping."; Recommended Mission card w/ shoe: "Take a 30-min walk today" +60 XP / +25 Health / 20 min chips; prompt chips "What should I focus on?" "How to level up faster?" "Plan my tomorrow"; input "Ask your Life Director..."
10. SETTINGS "CUSTOMIZATION": profile card photo + "RATHNAVEL Level 12 — Nomad" View Profile; APPEARANCE: Theme LifeOS Dark toggle, Accent Color Teal dot, Avatar, Title Nomad >; GAMEPLAY: Daily XP Goal On, AI Mission Generation On, Streak Reminders On

### Brief key directives:
- 5 primary tabs: HOME / MISSIONS / LIFE (timeline+feed+signals) / CHARACTER (avatar+stats+class+skill tree+achievements) / GOALS
- Settings → "SYSTEM" microcopy; COMPLETE MISSION, QUEST, CHARACTER STATS, LIFE TIMELINE, SIGNALS, SYSTEM labels
- Cinematic empty states ("YOUR STORY HASN'T STARTED YET. Create your first ritual. +XP awaits", "YOUR NEXT CHAPTER IS WAITING. Choose what you're becoming.")
- Glass panels, neon borders, premium restrained motion; no childish look
- Goal progress ₹ format, Next Milestone breakdown
- Habits = Daily Rituals, streak as energy chain/fire
- Level-up cinematic (LVL 12 → 13), difficulty tiers EASY/NORMAL/HARD/EPIC/LEGENDARY
- Skill tree expanded to all 6 stats per brief item 19 (V9 already added Wealth/Knowledge nodes; brief also lists Health/Creative/Social chains — optional stretch)
- XP/GOLD/SKILL POINTS currency; titles Novice/Builder/Founder/Creator/Hustler/Legend (character title shown)

## V10 plan
1. components/game/hud-v10.tsx: ScoreRing, MiniStatTile, SignalCard, RitualRow, MissionCardV2 (priority chip + stat tag + duration), SegmentTabs, EmptyState, QuestCard (goals w/ ₹ progress + next milestone), GlassCard
2. New tabs: app/(tabs)/life.tsx (Timeline+Habits+Feed as segments), app/(tabs)/character.tsx (profile header, stats bars w/ growth %, achievements, skill trees entry)
3. Keep index.tsx (home command center), missions.tsx, goals.tsx, director.tsx (update), stats.tsx (merge into character)
4. _layout.tsx: 5 tabs home/missions/life/character/goals; settings stays root screen, header → "SYSTEM"
5. Typecheck + 19 tests + screenshots → checkpoint

## Project facts
- Last checkpoint: 04fdcacd. Deployed: lifeosapp-8epkcdmj.manus.space
- Dev preview: https://8081-ikgo9siypx6rfqxg5kzzw-3827058c.sg1.manus.computer
- store: lib/game/store.tsx useGame() {state, addMission, completeMission, addEvent, addHabit, checkInHabit, completeGoal, addGoal, buyReward, claimReward, unlockSkillNode, fineXp}
- types: lib/game/types.ts (STAT_DEFS, perkMultipliers→{missionPct,builderPct,wealthPct,knowledgePct,sprintPct,bonusGoldPer25,statBoost:Record<StatKey,number>,eventPct,journalPct}, SKILL_TREES 7 trees incl investor/entrepreneur/scholar/creator, statLevelReq/gatingStat, canUnlockNode, nodesForTree, levelFromXp, xpToNextLevel)
- ui: components/game/ui.tsx (XpBar, StatBar, StreakPill, XpToast, HudHeader, HudCard, MintButton, HudNumber, haptics)
- skill-trees.tsx: SkillTrees({root}) component, now FIXED (perkDescription covers all kinds, statBoost map safe, statLevelReq). Used embedded in stats.tsx
- PIN gate: ?pin=preview bypass for web (pin-gate.tsx)
- theme: useColors() dark palette; fonts SpaceGrotesk-Bold/Medium/Regular, BarlowCondensed-Regular/SemiBold; bg-surface class renders dark, inline backgroundColor: colors.surface renders WHITE on web SSR (use bg-* classes instead!)
- Server: director.chat tRPC (server/routers.ts) w/ DDA/ambient context; integrations router github/gmail/ig cached
- pnpm run check; pnpm run test (19 tests)
- V6: screen-time-guard.tsx, pin-gate.tsx, components/loot-store.tsx (gold rewards), components/app-splash.tsx
- Web preview theme caveat: screenshots may show light pre-hydration for inline colors — use bg-* classes.

## V10 implementation progress (as of now)
- components/game/hud-v10.tsx DONE (GlassCard, SectionLabel, SegmentTabs, ScoreRing, MiniTile, MissionCard, SignalCard, QuestCard, RitualRow, EmptyState, AnimatedNumber, XpBarV10). theme has surface2 + gold tokens (useColors().gold OK).
- app/(tabs)/index.tsx REWRITTEN as CommandCenter (greeting, XpBarV10, ScoreRing score from missions+habits, MiniTile x4 Work/Health/Money/Learning, MissionCard highlight, LootStore, Director panel w/ route /director). Typecheck OK.
- missions.tsx ORIGINAL (old style) — NEEDS REWRITE: use hud-v10 components, SegmentTabs Today/Upcoming/Completed, EmptyState, keep custom-mission FAB + form.
- REMAINING: missions rewrite, new app/(tabs)/life.tsx (timeline+feed segmented), new app/(tabs)/character.tsx (profile header, XpBarV10, count row Level/Achievements/Gold/Skill Points, STAT bars w/ +% growth, SkillTrees entry, achievements), goals.tsx rewrite w/ QuestCard (milestones) + addGoal keep, director.tsx refresh (use GlassCard/SegmentTabs for recommended mission + prompt chips), settings microcopy SYSTEM; _layout.tsx 5 tabs: index=Home, missions=Missions, life=Life (globe.fill), character=Character (person.crop.circle.fill), goals=Goals (target); remove director/habits/feed/timeline/stats from tabs (director stays as screen; settings root). Update icon-symbol mappings for new names.
- store API: game.todayMissions(), game.completeMission(id)→{xpResult}, game.checkInHabit(id), game.potentialToday(), game.streak(), game.completedCount(), game.state {profile,xp,gold,missions,events,achievements,journal,habits,goals,rewards,skills,lastActive}. habitStreak(checkIns), STAT_DEFS/STAT_BY_KEY, levelFromXp, xpToNextLevel, evaluateDebuffs, recommendedMission(missions,todayMissions).
- toast: XpToast from components/game/ui.tsx; successHaptic exists.
- typecheck: pnpm run check. tests: pnpm run test (19).
- web preview PIN bypass: /?pin=preview. Last checkpoint 04fdcacd.

## V10 API shapes (verified)
- trpc.integrations.github → { repos: GitHubRepo{name,fullName,description,pushedAt,stars}[], commits: GitHubCommit{sha,message,date,repo}[] }
- trpc.integrations.gmail → { accountEmail, syncedAt, messages: GmailMessage{subject,from,date,snippet}[], kind:"gmail" }
- trpc.integrations.instagram → cachedInstagram { username:"@rathna.ai", followers:17, bio, posts: InstagramPost{type,caption,likes,comments,postedAt,url}[]?, kind:"instagram" }
- SignalCard props: { title, subtitle, xp?, timeLabel, icon, accent, onPress? } (NO kicker; accent=color; icon=string emoji/icon name)
- life.tsx errors to fix: use proper props (timeLabel: "TODAY"/"LIVE", accent: stat colors, icon: emojis github🐙 gmail📧 instagram📸)
- DONE so far: index.tsx CommandCenter, missions.tsx (typecheck OK), life.tsx created (needs SignalCard prop fix). REMAINING: fix life.tsx, character.tsx new, goals.tsx new, director.tsx refresh (GlassCard recommended mission + prompt chips), settings microcopy, _layout 5 tabs (index,missions,life,character,goals), remove tabs timeline/director/habits/feed/stats (keep as screens), icon mappings update.
