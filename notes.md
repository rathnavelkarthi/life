# LifeOS Build Notes (internal)

## Status
- All 5 tabs + settings screen implemented and typecheck clean.
- Screenshots verified: /missions (good), /timeline (good, months show Jan-Jun only visible but scrollable), /director (good), / failed capture once (retry later), /stats and /settings not yet screenshotted.
- Theme: dark RPG palette (gold/magenta/primary cyan) in theme.config.js; light mode currently default on web preview — user-facing light theme renders fine.
- Server: director.chat tRPC router using built-in invokeLLM (zod input).

## Style review findings (Aug 14)
All 4 screens render correctly on 375x812. Stat bars on the home screen show wrong inconsistent fill (flavor statXp hack) — need real stat XP tracking or simplified bars tied to character level. Director quick-prompt chips render as tall empty white boxes on web full-page (className "flex-row gap-2" missing on horizontal ScrollView View — native renders fine; fix by removing className from ScrollView and using style). Suggested polish: stronger HUD identity, better typography. Plan: fix home stat bars to deterministic values based on character level; fix prompt chips; minor copy polish.

## Remaining work (todo.md)
- Screenshot /, /stats, /settings to verify.
- App logo generation (generate tool) + branding in app.config.ts (appName already "LifeOS — Your Life as a Game"), copy icon to assets/images/{icon,splash-icon,favicon,android-icon-foreground}.png.
- Unit tests for game engine (lib/game/types.ts levelFromXp, applyXp; achievements.ts).
- Maybe fix / root screenshot failure cause (likely transient).
- Checkpoint + deliver.

## Key facts
- Dev preview: https://8081-ikgo9siypx6rfqxg5kzzw-3827058c.sg1.manus.computer
- QR: exps://8081-ikgo9siypx6rfqxg5kzzw-3827058c.sg1.manus.computer
- Typed routes needed `.expo` regenerated after adding screens (deleted .expo + restart fixed).
- Game engine in lib/game/: types.ts, missions.ts (generator + EVENT_CATEGORY_XP), achievements.ts, store.tsx (AsyncStorage lifeos-state-v1).
- Components: components/game/ui.tsx (XpBar, StatBar, StreakPill, XpToast, XpGainEvent, haptics).
- Avatar/class pickers in app/settings.tsx; stats screen has New Game reset button.
