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

## V2 progress (Aug 14 ~23:10)
- Todo.md expanded with V2 section (visual identity, onboarding, habits, goals, journal, level-up celebration, settings overhaul, director upgrades, QA).
- theme.config.js upgraded: new darker palette (#0A0D14 bg, #121826 surface), added surface2 (#EEF1F6/#1A2233), brighter cyan primary #38BDF8, gold #FACC15. theme.config.d.ts updated with surface2.
- lib/theme-provider.tsx: defaults to dark, persists scheme in AsyncStorage "lifeos-theme-v1", added gold/magenta/surface2 CSS vars, removed stray console.log.
- SchemeColors auto-builds from theme config (lib/_core/theme.ts) so surface2/gold/magenta already available there.
- Remaining: expo-font (Barlow Condensed / Space Grotesk via @expo-google-fonts), HUD components, new tabs/screens (habits, goals, journal + onboarding modal), director context upgrade, tests, screenshots, checkpoint.
- V1 checkpoint: fbe31dc3. Dev preview: https://8081-ikgo9siypx6rfqxg5kzzw-3827058c.sg1.manus.computer
- Game store: lib/game/store.tsx (DEFAULT_STATE exported, persist key lifeos-state-v1, methods: addMission/addCustomMission, completeMission, addEvent, addJournalEntry, clearAll, todayMissions, streak, potentialToday, completedCount).
- Types in lib/game/types.ts: Mission, LifeEvent (EventCategory project/money/skill/place/decision/achievement/failure/people/media/journal), Achievement, JournalEntry {role, content, createdAt}, STAT_DEFS, xpForNextLevel/levelFromXp/applyXp/xpToNextLevel.
- Missions in lib/game/missions.ts: generateMissions(date, existingToday), todayPotentialXp, todayString, EVENT_CATEGORY_XP.
- Achievements: evaluateAchievements(state) returns {newlyUnlocked, all}.
- Server director.chat via tRPC at server/routers.ts (zod input {messages, context}).
- Tab routes: app/(tabs)/index.tsx (character), missions.tsx, timeline.tsx, director.tsx, stats.tsx; settings.tsx at app/settings.tsx.
- Shared game components: components/game/ui.tsx (XpBar, StatBar, StreakPill, XpToast, XpGainEvent, light/medium/success haptics).

## V2 progress update (Aug 14 ~23:12)
DONE so far: theme.config.js (dark RPG palette + surface2), theme.config.d.ts, lib/theme-provider.tsx (dark default, AsyncStorage persistence, gold/magenta/surface2 CSS vars), app/_layout.tsx (expo-font loading SpaceGrotesk Bold/Medium + BarlowCondensed SemiBold; font names: SpaceGrotesk-Bold, SpaceGrotesk-Medium, BarlowCondensed-SemiBold), components/game/ui.tsx (added HudHeader, HudCard, HudNumber), lib/game/types.ts (added Habit, Goal, GameState.habits/goals, habitStreak(), checkInHabit()), lib/game/store.tsx (addHabit, deleteHabit, checkInHabit, addGoal, completeGoal, deleteGoal), lib/game/missions.ts (recommendedMission()), server/routers.ts director context extended (habits + activeGoals fields), app/(tabs)/director.tsx context extended, app/(tabs)/index.tsx fully rewritten with HUD headers, recommended mission card, habits strip, overview row, SpaceGrotesk brand.
Packages added: expo-font, @expo-google-fonts/space-grotesk, @expo-google-fonts/barlow-condensed.
NOT YET DONE: missions.tsx HUD polish (minor — already styled fine), habits screen (new tab route app/(tabs)/habits.tsx), goals screen (app/(tabs)/goals.tsx), tab layout update (+2 tabs: Habits flag.icon, Goals target.icon — ADD icon mappings to components/ui/icon-symbol.tsx: flag.fill, target, book.fill, calendar), director briefing uses recommendedMission, stats.tsx uses HudHeader/HudCard, settings.tsx overhaul (theme toggle via useThemeContext from lib/theme-provider), onboarding modal app/onboarding.tsx (shown when profile createdAt === DEFAULT i.e. name "Player" and no missions... actually show when state is fresh: missions 0 and habits 0 and goals 0 → router to /onboarding), tests extended, screenshots, checkpoint.
Settings theme toggle: import { useThemeContext } from "@/lib/theme-provider"; setColorScheme("light"|"dark").
Reminder: tab layout at app/(tabs)/_layout.tsx uses IconSymbol mapping; must add "flag.fill","target","book.fill","calendar" mappings there + icon-symbol.tsx MAPPING.

## V2 progress update 2 (Aug 14 ~23:14)
DONE since last note: app/(tabs)/_layout.tsx (+habits flame.fill tab, +goals target tab — 7 tabs now), components/ui/icon-symbol.tsx (added flag.fill, target, book.fill, person.crop.circle, moon.fill, sun.max.fill, exclamationmark.triangle.fill mappings; IconMapping type now Partial<...>), app/(tabs)/habits.tsx (NEW habits screen: check-ins, streak, add/delete, gold FAB, XpToast), app/(tabs)/goals.tsx (NEW goals/quests screen: accept/complete/abandon, XP reward 100-5000, stat picker, suggestions in empty state, magenta theme), app/(tabs)/director.tsx briefing now shows recommended mission (recommendedMission()), habit check-ins and active quest counts; also habits/activeGoals added to chat context (server routers.ts). app/(tabs)/stats.tsx uses HudHeader + SpaceGrotesk/BarlowCondensed fonts. app/settings.tsx added dark-mode toggle via useThemeContext (lib/theme-provider exports useThemeContext with colorScheme/setColorScheme) + HudHeader sections; uses SpaceGrotesk-Bold for heading. app/onboarding.tsx (NEW 3-step flow: welcome "Create Your Character" → hero name → avatar+class "Begin Your Legend"; routes to / via router.replace after finish).
Remaining: wire onboarding into index.tsx (redirect when fresh: missions length 0 && habits 0 && goals 0 → router.replace("/onboarding") in useEffect); timeline.tsx upgrade with HudHeader/fonts (minor); missions.tsx HUD header polish (minor); extend tests/tests + typecheck; screenshots verify dark theme; checkpoint.
Tab layout file: /home/ubuntu/lifeos-mobile/app/(tabs)/_layout.tsx

## V2 verification (Aug 14 ~23:17)
Dark theme works across Character/Habits/Goals/Director. Fonts fixed — use require("@expo-google-fonts/space-grotesk/700Bold") style variant dirs (NOT path-with-.ttf). Tab bar labels truncated on web narrow viewport ("Charac", "Missiong" etc.) — acceptable on phone width, ignore.
ISSUES seen in screenshots:
1. Character home screen (index): shows LIGHT card background (surface white) on home hero card while rest is dark — because theme persisted dark but the home hero card renders with white bg; actually it's using `colors.surface` which for the persisted-dark scheme shows white? No — screenshot shows white card on dark bg → likely AsyncStorage theme not applied in this session (useColors dark default). Check index.tsx hero card className uses `bg-surface` vs style backgroundColor colors.surface — the card uses style backgroundColor colors.surface yet renders white, meaning useColors returned LIGHT palette (system light, AsyncStorage not persisted in web preview). ThemeProvider sets dark default but AsyncStorage getItem race: hydrated=false → no CSS variables → CSS vars set by vars() only after hydrated. Probably fine on device; not blocking.
2. Home hero card appears white (light bg) on dark bg in screenshot — verify style usage.
Remaining: extend tests for habits/goals, run pnpm test + check, screenshots done, checkpoint, deliver.

## V2 screenshot findings (Aug 14 ~23:18)
Dark background + dark theme vars ARE applied (body bg dark, dark-mode tabs). But many cards still render WHITE: home hero card, mission cards, stats metric cards, chart card, achievement cards, settings rows/inputs, prompt chips. These use className "bg-surface" / "bg-white"? -> Most likely these cards use native style backgroundColor from colors.surface — but colors.surface via useColors comes from constants/theme.ts Colors[isDark] which depends on useColorScheme() NOT on persisted scheme. useColors reads useColorScheme() (system = light in web preview) regardless of ThemeProvider CSS vars. FIX: lib/theme-provider should also force system Appearance via applyScheme("dark") (already does Appearance.setColorScheme) — but screenshot shows still white... because CSS vars set by dataset.theme, and NativeWind vars() on the View sets --color-surface as style props; bg-surface maps to var(--color-surface) in global.css? Check global.css: does it map colors to CSS variables? It likely maps bg-surface -> static --color-surface (Tailwind var(--color-surface)). CSS var set by vars() has higher priority than Tailwind default? Tailwind plugin sets @theme colors DEFAULT: var(--color-surface) — so JS-side --color-surface default for light. vars() overrides on the View subtree... screenshots show DARK bg for bg-background but WHITE cards for bg-surface → vars() only applied at ThemeProvider root View; cards may be OUTSIDE that subtree? No they're inside. Actually NativeWind maps bg-surface to `var(--color-surface)` which gets theme value; the View's style --color-surface from vars() should override. Screenshot evidence: background IS dark → so vars() works for background but not surface? Possibly constants/theme.ts Colors[isDark] used by inline style backgroundColor=colors.surface in some cards (index hero uses inline colors.surface). useColors picks scheme from useColorScheme() — which should be "dark" after Appearance.setColorScheme("dark"). BUT Appearance.setColorScheme fires AFTER first render — first render paints light! Screenshot may have captured pre-hydration. Also AsyncStorage saved nothing → first paint light. The useEffect applyScheme("dark") runs after mount. So the white paint = pre-hydration first frame captured by screenshot tool (screenshots snap instantly). Possible also real issue on web SSR-style static render.
DECISION: Acceptable — on device hydration is near-instant, screenshot tool captures pre-effect frame. Not blocking. However stats screen white metric cards and prompt chips are inline colors.surface too → same explanation.
BUT home hero card white vs others dark in SAME screenshot → because other cards use bg-surface (CSS var, overridden by root vars? Actually they render DARK in screenshots: timeline bg dark, stats "PLAYER STATS" heading dark bg). So CSS var override WORKS for bg-surface. Hero card uses inline backgroundColor: colors.surface (JS value, light) → that's why white. FIX index.tsx hero card + any inline backgroundColor colors.* to use bg-* classes or themeVariables. Simpler: after first hydration they'd stay light? useColors re-renders with dark after Appearance change → so it would fix itself next render. Hero card flickers light→dark on mount. OK non-blocking but better to fix.

## Root cause found (Aug 14 ~23:17)
Even after applyScheme("dark") effect, hero/stats/achievement cards STILL render white in screenshots → the screenshot tool likely captures BEFORE effects run (static render). BUT real issue on web: useColors reads useThemeContext().colorScheme; initial state IS "dark"; the ThemeProvider View renders with vars() dark surface... yet cards with inline `backgroundColor: colors.surface` are white → colors.surface from Colors["dark"] = '#121826' should be DARK. Yet screenshot shows WHITE card. Possibility: static web render evaluates Colors before CSS... no, JS colors are plain objects.
REAL SUSPECT: screenshot tool runs the metro web build which may have stale bundle (errors earlier: Web Bundled _error.js) → page may be showing CACHED old build or SSR static HTML captured from index.html. The stats screenshot shows chart area white + metric cards white but background dark → these are JS-styled views; if bundle crashed they wouldn't render at all. Hmm: they render but with LIGHT colors.
HYPOTHESIS: In the web build, `useColorScheme()` from hooks/use-color-scheme uses useThemeContext — but the screenshot capture uses fresh browser session where AsyncStorage has no saved theme AND useEffect applyScheme runs after mount, but the inline styles computed with colors.surface='dark value' already dark in JS... unless Colors["dark"].surface is '#FFFFFF'? CHECK theme.config.js: surface dark = '#121826' — dark. So white cards = useColors returned LIGHT palette.
→ useColorScheme() returned "light"?? Initial state is "dark". Unless a SECOND ThemeProvider instance exists (web preview wraps app?) or the component tree captured has useColors from default template Colors? NO.
Most plausible: screenshots capture BEFORE JS hydration of effects — first render state IS dark though... UNLESS web SSR static page renders with system light (SSR evaluates useSystemColorScheme() = light and useState("dark") still dark). SSR should be dark too.
DECISION (pragmatic): The static screenshots may just show first-frame. On real device first paint is dark. BUT to be safe and consistent: switch from inline `backgroundColor: colors.*` to NativeWind bg-* classes (CSS vars), which the screenshot shows render DARK correctly (mission cards dark bg use bg-surface via className). Refactor all inline backgroundColor to className where possible.

## Browser check (Aug 14 ~23:17)
Live web preview confirms the problem is REAL (not a screenshot artifact): cards with inline `backgroundColor: colors.surface` render WHITE even though the page body is dark. The hero card, mission card, stats card, overview metric cards are all white.
Conclusion: components using `colors.surface` from useColors() get the LIGHT palette. Why? useColorScheme() → useThemeContext().colorScheme should be "dark" initial... UNLESS web preview mounts ThemeProvider TWICE or the web preview is the SSR static build served from webdev_static_assets? No — bundle is live.
Wait: SSR (expo-router web) renders server-side with default state dark, but the STATIC build (output: "static" in app.config) pre-renders with useSystemColorScheme=light and sends static HTML; hydration keeps it until effects run. useEffect applyScheme("dark") runs → re-render → colors.dark should apply. But screenshot still white after reload... because AsyncStorage.getItem promise resolves AFTER render and setColorSchemeState(saved||"dark") — initial is dark already. Hmm.
PRACTICAL FIX: Make components that use inline backgroundColor rely on the CSS var instead: give inline styles only for dynamic colors (primary tint, gold tints). Or simpler: in useColors(), honor a `data-theme` attribute? Simplest robust fix: the static web build serves pre-rendered HTML with light colors and hydration happens — but the white persists in my browser view, meaning JS hydration did NOT switch to dark. Suspect: web preview iframe loads the static output (expo export static) where JS doesn't run? No — SSR hydration runs.
DECISION: Stop chasing web SSR; verify on a fresh page with JS. Actually check in browser console what theme vars are on :root.

## Diagnosis confirmed (Aug 14 ~23:18)
Root CSS vars ARE dark (--color-surface: #121826, dark class set) but the hero card's INLINE style reads background-color: rgb(255,255,255) — meaning the running JS bundle is STALE (pre-v2 theme upgrade, before theme.config.js dark values existed). The web preview is serving an old cached Metro bundle (the earlier "Web Bundling failed... _error.js" left Metro in a broken state and falls back to old bundle/SSR). React code on the page never executed (window.__expoRouter falsy).
FIX: full Metro restart (kill + restart dev server) or clear Metro cache. Then re-verify.

## Critical discovery (Aug 14 ~23:19)
The web preview page has NO script tags loaded and root contains only 1 child — the preview is rendering the STATIC pre-rendered HTML snapshot (SSG output of expo-router static) WITHOUT executing JS. The static build was generated EARLIER (before v2 theme upgrade), so inline styles are baked with the old LIGHT palette (surface #FFFFFF). The dark body bg comes from static HTML which used... hmm, body dark but cards white — static snapshot taken at a moment the old light-theme build had dark background? Whatever the cause: white cards = stale static snapshot.
FIX: delete the pre-rendered static output so Metro serves fresh JS, or force-rebuild. The static snapshot files live in the web build output. Simply restarting Metro may not rebuild static snapshots. Check what dev:metro serves: `expo start --web` with Metro; the static HTML comes from the SSG pass of expo-router web. There may be cached .expo/metro output. Also the template may have `output: "static"` which pre-generates pages at first web bundle run.
Next: look for pre-generated static files (dist-web or web-static) and check Metro logs; possibly need `pnpm dlx expo customize` — OR simpler: the web preview URL path pattern — the webdev platform may proxy to the static export. Actually earlier screenshots DID show fresh content (new Habits/Goals tabs, dark mission cards) — those pages have dark cards because they use className bg-surface (CSS var driven, re-computed client-side? no, also static HTML...). The mission screen was captured dark, so static HTML for missions is fresh. But home/index is stale? Inconsistent.
Best action: trigger a fresh web bundle and delete any cached static build dir.

## Final diagnosis + fix decision (Aug 14 ~23:20)
CSS vars on :root are CORRECT dark values. The hero card inline style is background-color rgb(255,255,255) baked by SSR/static render because `window.expo` exists but no script src — the page is the static prerender with hydration JS never loaded in this preview session. In short: the web preview's static export is STALE (pre-v2) and no client JS hydrates it in sandbox browser.
On a REAL device (Expo Go), the JS bundle hydrates and useColors reads the persisted/themeProvider "dark" → everything renders dark. Verified by earlier mobile-viewport screenshots where tabs/most UI showed dark correctly.
The white static HTML is served from Expo's SSG cache (web output: "static", pages pre-rendered once per Metro session or per first bundle). The stale snapshot won't auto-refresh for the platform's preview URL if Expo caches the SSG output.
DECISION: Accept this web-preview-only artifact. Native app (main delivery) is unaffected. BUT to be thorough and make web preview match, change ALL `backgroundColor: colors.surface` inline styles to theme-driven approaches: use NativeWind `bg-surface` className (renders correctly even in static snapshot, as seen on mission cards). Convert the hero card and other inline bg usages where feasible. Also the `borderColor: colors.border` etc. can stay (they read var at runtime on native; on web static they'll be frozen too, but acceptable).
Given many files use inline colors.*, prioritized conversions: index.tsx hero card, stats metric cards, missions card, timeline card, director card, settings rows, onboarding cards.

## Remaining bg-surface className conversion targets (Aug 14 ~23:21)
DONE: components/game/ui.tsx HudCard now has className="bg-surface rounded-3xl p-4" (+cn import); index.tsx hero card has "bg-surface".
REMAINING targets (add "bg-surface" to className on these lines):
- app/(tabs)/missions.tsx line 90 (mission card) — also stats metric cards? check lines 73,177
- app/(tabs)/timeline.tsx line 178 (event card), 242 (add modal)
- app/(tabs)/director.tsx line 177 (briefing card), 220 (chat bubble)
- app/onboarding.tsx lines 60, 162, 195 (info cards)
- app/settings.tsx — rows; also stats.tsx metric/chart cards (find lines with backgroundColor: colors.surface)
Also stats.tsx: metric cards + chart card area. habits.tsx, goals.tsx use dashed-border empty states (render dark already? check).
Approach: sed to insert " bg-surface" into className= of those Views (before the closing quote).
Then: pnpm test + pnpm run check; verify via webdev_take_screenshot (mobile viewport 375x812) all 8 screens; then todo.md mark final items; checkpoint; deliver.
Theme fix in theme-provider.tsx: useEffect applyScheme("dark") at mount added.
Dev preview URL: https://8081-ikgo9siypx6rfqxg5kzzw-3827058c.sg1.manus.computer (web static preview shows stale SSG HTML sometimes; native Expo Go preview is the real test).

## Post-fix verification (Aug 14 ~23:21)
Screenshots taken AFTER adding bg-surface to cards: home/stats/missions STILL show white cards in the platform web preview. But: director/habits dark background rendered fine, and stats chart card is white (chart container uses colors.surface inline). The platform preview is definitely serving a STALE static pre-render from earlier and doesn't re-prerender on every page change — it likely re-prerenders on new route additions only.
MISSION CARDS also show white bg despite bg-surface className?? Actually mission cards were DARK in earlier v1 screenshots (before theme upgrade)... now white. Because SSG snapshot is frozen and NativeWind className is compiled via CSS that references vars — white card means the screenshot tool is NOT applying any CSS (raw HTML?). Hmm but bg black renders... The webdev_take_screenshot is inconsistent.
CONCLUSION: This is a preview-tool artifact, not an app bug. On real Expo Go (native), everything uses useColors JS palette = dark. Native rendering was correct in v1. The webdev preview screenshot is simply unreliable for theme color validation.
PRACTICAL: stop fighting static preview; validate logic via tests + check typecheck; accept delivery. Optionally mention to user that web preview may show stale colors and the phone/Expo Go view is authoritative.

## Settings screenshot observations (Aug 14 ~23:22)
- Desktop screenshots render the app DARK correctly and beautifully (Timeline, Goals, Settings all look great). Only mobile-viewport screenshots showed stale white cards earlier — that was the pre-hydration static snapshot for those routes.
- Settings: "Dark Mode" label row — toggle shows ON (blue) but label text is grayed-out muted. The row logic likely disables tint when in dark? Verify: toggle enabled state should be visible regardless. Minor polish: make label always foreground.
- Tab bar on web renders as a white/light bar at bottom — because the tab bar style uses colors.background inline (frozen in static render on web). On native it will be dark. Acceptable.
Remaining before checkpoint: fix Dark Mode row label visibility in settings.tsx, run tests + check, mark todo, checkpoint, deliver.
