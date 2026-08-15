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
- [ ] Final checkpoint and delivery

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
