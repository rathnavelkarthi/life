# LifeOS — Your Life as a Game

**Turn your real life into an RPG.** LifeOS is a privacy-first mobile app that gamifies your day with XP, levels, gold, missions, habits, goals, skill trees, and an AI "Life Director" that acts as your game master.

> **Privacy pledge:** LifeOS is 100% local-first. Your save file, stats, timeline, and life events live only on your device. Signals from connected accounts are read for your eyes only and are **never uploaded, shared, or sold**. No account required, no cloud sync, no tracking.

## Features

| System | What it does |
|---|---|
| **RPG progression** | XP, levels, gold, streaks, and stat leveling (Builder, Wealth, Knowledge, Creativity, Social, Health) |
| **Missions** | Daily procedurally-generated missions with XP rewards and difficulty tiers (Easy → Legendary) |
| **Habits & Goals** | Streak-tracked rituals and long-term quests broken into milestones |
| **Life Timeline** | A visual log of your real life — claimed commits, emails, and self-logged events |
| **Skill Trees** | Branching perk paths per stat (Full-Stack / AI Engineer / Systems Architect, Investor / Entrepreneur, Scholar / Creator) |
| **Discipline engine** | Stat decay debuffs (Fatigue, Isolation), a Screen Time Monitor with escalating lock-out punishments, and a PIN gate |
| **Loot Store** | Earn Gold and spend it on real-world rewards you define |
| **AI Life Director** | Morning briefings, recommended missions, and a chat companion powered by your local save context |
| **Digital Twin** | Optional local connections: GitHub activity (public read-only API), plus on-device Gmail/Instagram signal notes |

## Tech stack

Expo SDK 54 · React Native 0.81 · Expo Router 6 · NativeWind 4 (Tailwind) · TypeScript · Drizzle + PostgreSQL (server only for the optional AI Director) · AsyncStorage (on-device save) · Vitest (game engine tests)

## Run it yourself

```bash
git clone https://github.com/rathnavelkarthi/Onlypage.git
pnpm install
pnpm dev            # Metro + API server for the web preview
pnpm test           # 19 game-engine tests
pnpm android        # start on Android
pnpm qr             # prints the QR code for Expo Go
```

## Privacy model

LifeOS deliberately avoids the "account for everything" pattern:

- **No login wall.** The app works the moment you install it. A one-time "Name your character" step labels your local save.
- **Device-local storage.** Everything is persisted in AsyncStorage on the phone. There is no account sync, no backup upload, no analytics.
- **Read-only integrations.** GitHub is queried through the public read-only API using only a username you type in. Gmail/Instagram signals are stored as local notes — never fetched by any server.
- **Opt-in AI.** The AI Life Director needs the internet to think, but it only ever reads context from your local save; nothing is stored on the server beyond the anonymous chat session.

If you publish a fork, keep the `PRIVACY PLEDGE` card in System settings — that is the product promise.

## Play Store

To list your own build on the Google Play Store:

1. Register a Google Play Console account ($25 one-time).
2. Generate the Android build from the project's **Publish** button (or build with EAS Build locally: `npx eas build --platform android`).
3. Prepare the store listing (description, screenshots, privacy policy page). Because the app stores everything locally, the privacy policy can state: "No personal data is collected or transmitted."
4. Submit for review — typically approved within days for this category.

## Roadmap ideas (for forks)

Boss fights with shared health pools, party raids, WakaTime coding tracking, Health Connect steps/sleep sync, and finance milestones are all wired into the engine types (`lib/game/types.ts`) and are natural next extensions.

## License

MIT — build your own version of life, your way. See [LICENSE](./LICENSE).
