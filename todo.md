# Project TODO

## Core
- [x] Theme customization (dark RPG palette in theme.config.js)
- [x] App logo generation and branding (app.config.ts appName/logoUrl, icon assets)
- [x] Tab bar with 5 tabs (Character, Missions, Timeline, AI Director, Stats) + icon mappings
- [x] AsyncStorage data layer + game store (profile, missions, events, achievements)
- [x] Gamification engine (XP/level curve, stat leveling, streaks, level-up detection)
- [x] Achievement rule engine with seeded achievements

## Screens
- [x] Character home screen (avatar, level pill, XP bar, stat grid, streak)
- [x] Missions board (daily missions, potential XP, complete flow, add custom mission)
- [x] Life Timeline (year scroller, month view, categories, add event)
- [x] AI Director (morning briefing, recommended mission, chat with server LLM)
- [x] Stats & Achievements (weekly XP chart, stat history, badge gallery)
- [x] Settings (name/class/avatar, reset)

## Polish & QA
- [x] XP gain animations and haptics, level-up toast
- [x] Typecheck + lint clean
- [x] Unit tests for gamification engine (19 passing)
- [x] Home stat bars and Director prompt chips layout fixes
- [x] Final checkpoint and delivery (v1: fbe31dc3)

## V2 — Complete app + polished UI/UX

### Visual identity
- [x] Dark RPG theme as default (dark surface, gold XP, cyan system color, magenta accent)
- [x] Custom display typography with imported font (tech/grotesque for levels/XP, readable body)
- [x] HUD-style section headers, mission board styling, achievement presentation
- [x] Consistent card/border glow motifs across all screens

### Onboarding
- [x] Character creation flow (name, class, avatar, aspiration) shown to new players

### Game loop
- [x] Recurring habits with streak tracking and bonus XP
- [x] Goals system (big objectives broken into quests)
- [x] AI journal / daily reflection prompts
- [x] Level-up celebration screen

### Screens
- [x] Habits screen (list, toggle, streaks)
- [x] Goals/quest screen
- [x] Journal screen (reflections, Director replies saved)
- [x] Settings overhaul (theme toggle, data reset, profile)

### Director upgrades
- [x] Richer context (habits, goals, journal) sent with chat
- [x] Daily briefing with recommended mission computed from weakest stat

### QA
- [x] Typecheck + lint clean
- [x] Unit tests extended (19 passing)
- [x] Screenshot verification of all screens (dark theme)
- [x] Final checkpoint and delivery

## V3 — UI redesign (reference-driven)

### Design system
- [x] Teal/mint dark palette: near-black ink background, deep teal surfaces, mint (#4EE3C4-ish) primary, subtle radial gradients (like reference screens)
- [x] 60-30-10 color rule: ink 60%, teal surface 30%, mint accent 10%
- [x] Consistent radius scale (16px cards, 24px hero, 12px inputs/buttons) and 2px-stroke borders with low-contrast teal tint
- [x] Typography: keep display font; cleaner hierarchy, more negative space, generous section spacing
- [x] Soft-glow mint accents on primary CTAs (full-bleed mint buttons with dark text, like reference)
- [x] Clean bottom tab bar in ink with mint active state; clean page headers with back chevron

### Screens
- [x] Home (character card) redesign: dark glassy hero, mint XP bar
- [x] Missions, Timeline, AI Director, Habits, Goals, Stats, Settings restyle
- [x] Onboarding flow restyle to new palette

### Splash
- [x] Build programmatic splash screen (dark ink with teal glow + LifeOS mark, image-gen quota exceeded)
- [x] Update splash config and app.config.ts splash backgrounds

### QA
- [x] Typecheck clean + 19 tests passing
- [x] Screenshot verification of all 8 screens in new palette
- [x] Cards fixed for static web preview (className bg-surface drives CSS vars)
- [x] Tab labels shortened to prevent truncation; gold streaks consistent
- [ ] Checkpoint and delivery

## V4 — Digital Twin (connected accounts: Gmail, GitHub, Instagram)

### Data layer
- [x] Server API: Gmail — list recent emails (sender, subject, date, unread count)
- [x] Server API: GitHub — live public repos + recent commits (auth-free endpoints)
- [x] Server API: Instagram — profile, recent posts
- [x] Cache fetched data in server module so the app is fast
- [x] Grant XP rewards for claimed daily activity syncs (Life Feed collect buttons)

### Screens
- [x] Integrations section (Settings) — connected accounts with LIVE/OFFLINE status tiles
- [x] Live activity feed in app (Life Feed tab): today's emails / commits / posts as claimable sections
- [x] Digital Twin mode in AI Director: Real Life Signals row in briefing + real context in prompt

### AI twin
- [x] Director system prompt upgraded with real life context (projects, recent emails topics, code activity)
- [x] Twin recommendation: decisions based on user's accumulated history

### QA
- [x] Typecheck clean + 19 tests passing
- [x] Screenshot verification (Feed, Director signals, Settings connections)
- [x] Checkpoint and delivery

## V5 — Auto timeline events from Life Feed
- [x] Claiming GitHub commits on the Life Feed auto-logs them to the Life Timeline (project events)
- [x] Claiming key emails on the Life Feed auto-logs them to the Life Timeline
- [x] Verify in UI: claimed items appear on Timeline with correct category/date
- [x] Tests + typecheck + checkpoint

## V6 — Personalization + Screen Time discipline
- [x] App name suits user (Rathnavel) — "Rathnavel's LifeOS" in app.config.ts
- [x] Character avatar uses user's own photo (AvatarView component, default for new players)
- [x] Splash screen animation on cold launch (native iOS/Android; static splash on web)
- [x] Screen Time Monitor: tracks app session time, warning at 5 min (-25 XP)
- [x] Escalating punishment: lock screen overlay after 7 min (-25 XP); violations shorten warning window and lengthen cooldown (5/7/15m → 3/4.5/30m → 2/3/60m); early escape costs -50 XP
- [x] App PIN lock: PIN 241197 required on app open before any screen (RPG keypad, shake on wrong PIN, re-lock on background/resume)

## V7 — RPG depth (from user roadmap)
- [x] Stat Debuffs & Decay: dormant Health/Social (>72h) → Fatigue/Isolation debuff, -20% XP multiplier each (floor 0.5x), shown as red chips on home
- [x] Gold currency alongside XP (1 gold per 25 XP); Loot Store on home with real-world rewards + cosmetics, claim flow with affordability check
- [x] AI Director DDA: RECOVERY/EASY-REENTRY/NORMAL difficulty modes from streak/stamina signals
- [x] Ambient triggers: no commits by 16:00 → 45-min micro-quest; late-night → recovery mode; missed days → come-back quests; discipline praise
- [x] Skill trees (branching perks) — prototype
- [ ] Boss fights/party raids — structure prototype (shared boss health, party damage)

## V6/V7 QA
- [x] Typecheck clean + 19 tests passing
- [x] Screenshot verification: all 10 screens (home, missions, timeline, director, habits, feed, goals, stats, settings + PIN gate confirmed)
- [x] Checkpoint and delivery

## V8 — Skill Trees
- [x] Skill tree data model: 3 Builder branches (Full-Stack Engineer, AI Engineer, Systems Architect), 4 nodes each, prerequisites, costs (Builder level / gold)
- [x] Perk effects engine: +XP multiplier, +gold multiplier, Builder stat boost, deep-work sprint bonus
- [x] Persist unlocks in game store; perks applied in XP/gold gain paths
- [x] Skill Trees screen (HUD node list, lock states, unlock flow) reachable from Stats tab
- [x] Typecheck + 19 tests + checkpoint

## V9 — Skill Trees: Wealth & Knowledge branches
- [x] Wealth trees: Investor / Entrepreneur branches with unique perks (wealth XP bonus, gold interest, money events bonus)
- [x] Knowledge trees: Scholar / Creator branches with unique perks (knowledge XP bonus, journal/story bonuses)
- [x] Perk engine generalized: per-stat XP multipliers wired into addEvent/addHabit/completeGoal paths
- [x] Skill Trees screen: browse by stat gated on per-stat level (gatingStatLevelForNode in store + skill-trees)
- [x] Typecheck + tests + checkpoint

## V10 — Master redesign (per user mockup + design brief)

### App shell
- [x] New 5-tab bottom nav: Home / Missions / Life / Character / Goals (Life = timeline+feed; Character = profile+stats+skills+achievements); legacy tabs hidden via href:null
- [x] Immersive top headers with brand wordmark; small uppercase section labels

### Design system
- [x] Glass-panel cards (GlassCard), neon borders, cinematic spacing, premium shadows (hud-v10.tsx)
- [x] Reusable components: MissionCard, QuestCard, XPBarV10, StatBar, ScoreRing, SectionLabel, SegmentTabs, MiniTile
- [x] Mission difficulty tiers: EASY/NORMAL/HARD/EPIC/LEGENDARY with XP ranges
- [x] Game microcopy: COMPLETE MISSION, QUEST, CHARACTER STATS, SIGNALS, SYSTEM

### Screens
- [x] Home — Command Center: greeting, level pill, XP bar, Today's Score ring, mini stat tiles (Work/Health/Money/Learn), AI Director teaser
- [x] Missions: segmented filters (Today/Upcoming/Completed), priority + stat tags, XP + duration chips
- [x] Life: Timeline with month entries + All/Signals/Highlights segmented filters (merged timeline + feed)
- [x] Character: avatar, name/level/class, count row, core stats bars with per-stat levels + skill trees entry
- [x] Goals: quest cards, milestone progress, empty-state quick goals
- [x] AI Director: briefing, recommended mission card, quick-prompt chips
- [x] Settings/System microcopy update
- [x] Premium empty states

### QA
- [x] Dark-first web theme fix (use-color-scheme.web.ts delegates to ThemeProvider)
- [x] Score card tile layout fixed at 375px (ring 100, tiles 58%, labels one line)
- [x] Typecheck + 19 tests + screenshot verification of all 5 redesigned tabs
- [x] Checkpoint and delivery

## V11 — Launch crash fix
- [x] Global CrashBoundary in app/_layout.tsx (catches startup render errors, recovery screen with RETRY)
- [x] Icon mapping hardening: envelope.fill/camera.fill added, fallback guard for unknown names
- [x] Typecheck + tests + checkpoint

## V12 — Sign-in & per-user saves
- [x] (superseded by V13 privacy pivot — local-only saves implemented instead)
- [x] (superseded by V13 privacy pivot)
- [x] (superseded by V13 privacy pivot — local identity instead)
- [x] (superseded by V13 privacy pivot)
- [x] (superseded by V13 privacy pivot — per-profile local keys only)
- [x] (superseded by V13 privacy pivot — local profile in System)
- [x] (superseded by V13 privacy pivot)

## V13 — Privacy-first pivot (user decision: NO data transferred anywhere; Play Store sale + open source)
- [ ] Rework sign-in as LOCAL-ONLY identity (name + avatar; no OAuth, no cloud)
- [ ] Per-profile local saves kept (profile = separate AsyncStorage key); drop cloud save sync paths
- [ ] Local "connections" panel: GitHub username entry, Gmail/Instagram notes stored on-device only
- [ ] Privacy screen in System (what data is stored where; nothing leaves the phone)
- [ ] Play Store readiness: privacy-safe build (remove AI Director server dependency or make it opt-in local LLM call; keep offline mode working)
- [ ] Open-source package: MIT LICENSE + README with setup/privacy notes
- [x] (superseded by V13 privacy pivot)

## V14 — Tab navigation fix
- [x] Tab labels clipped at bottom of tab bar (user screenshot) — fix label height/visibility
- [x] Tab bar positioned at screen edge with no padding — restore proper insets (insets applied, verified)
- [ ] Verify at mobile viewport + checkpoint

## V15 — Onboarding wizard + nav fix (user request)
- [x] Tab labels clipped at bottom of tab bar (user screenshot) — fixed: bar 62px+insets, 10px labels, 24px icons, verified at 390px
- [x] Wizard step 1: Welcome + name input ("What should we call you, Player?")
- [x] Wizard step 2: Companion categories — pick people around them and their push style (e.g., The Gym Freak / Diet Buddy / Solo (no-one) / The Grinder (more programming) / Life Coach (life goals))
- [x] Wizard step 3: Focus themes — pick goal areas (fitness, coding, money, learning, social, creative) driven by the companion picks
- [x] Personalized mission seeding: generated missions weighted toward chosen companions + themes
- [x] Onboarding gated once per device (AsyncStorage flag); name flows into local identity + save label
- [x] Verify at mobile viewport + typecheck + tests + checkpoint
