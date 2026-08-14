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
- [ ] Final checkpoint and delivery
