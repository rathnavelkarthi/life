import React, { useMemo, useState } from "react";
import * as Haptics from "expo-haptics";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";

import { useColors } from "@/hooks/use-colors";
import { useGame } from "@/lib/game/store";
import type { Reward } from "@/lib/game/types";
import { cn } from "@/lib/utils";

/** Curated catalog of burnable rewards. Claimed ones stay marked for 24h. */
const REWARD_CATALOG: Omit<Reward, "claimedAt">[] = [
  { id: "gaming-hour", title: "Guilt-Free Gaming Hour", description: "1 hour of gaming with zero guilt. You earned it.", emoji: "🎮", kind: "real", cost: 25 },
  { id: "snack-pass", title: "Snack Pass", description: "One guilt-free treat. Refuel the avatar.", emoji: "🍕", kind: "real", cost: 10 },
  { id: "movie-night", title: "Movie Night", description: "A full evening off. No LifeOS, no missions.", emoji: "🎬", kind: "real", cost: 60 },
  { id: "gadget-fund", title: "Gadget Fund +100₹", description: "Move 100₹ into your gadget savings jar.", emoji: "💳", kind: "real", cost: 150 },
  { id: "nap-ticket", title: "Nap Ticket", description: "A 30-minute power nap, authorized by the Director.", emoji: "😴", kind: "real", cost: 20 },
  { id: "theme-mint", title: "Theme: Neon Mint", description: "Cosmetic — flex your wealth stat in style.", emoji: "🧪", kind: "cosmetic", cost: 75 },
  { id: "avatar-frame", title: "Golden Avatar Frame", description: "Cosmetic — gilded frame on your avatar.", emoji: "🖼️", kind: "cosmetic", cost: 100 },
  { id: "rest-day", title: "Rest Day Token", description: "Skip tomorrow's streak penalty, once.", emoji: "🛌", kind: "real", cost: 80 },
];

function fmtTime(claimedAt: number): string {
  const left = 24 * 3600 * 1000 - (Date.now() - claimedAt);
  if (left <= 0) return "renew";
  const h = Math.floor(left / 3600000);
  const m = Math.floor((left % 3600000) / 60000);
  return `${h}h ${m}m`;
}

export function LootStore() {
  const colors = useColors();
  const game = useGame();
  const [toast, setToast] = useState<string | null>(null);
  const catalog = useMemo(() => REWARD_CATALOG, []);
  const gold = game.state.gold;

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1600);
  };

  const buy = (rewardId: string) => {
    const ok = game.claimReward(rewardId);
    if (!ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      flash("Not enough gold, Commander");
      return;
    }
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    const item = catalog.find((r) => r.id === rewardId);
    flash(`Claimed ${item?.emoji ?? ""} ${item?.title ?? "reward"}!`);
  };

  return (
    <View className="mt-4">
      <View className="flex-row items-center justify-between mb-3">
        <View>
          <Text className="text-foreground text-lg font-bold">LOOT STORE</Text>
          <Text className="text-muted text-xs">Burn gold on real-world rewards</Text>
        </View>
        <View className="bg-surface border border-border rounded-full px-3 py-1.5 flex-row items-center gap-1.5">
          <Text className="text-base">🪙</Text>
          <Text className="text-warning font-bold text-base">{gold}</Text>
        </View>
      </View>

      {toast ? (
        <View className="bg-primary/15 border border-primary/40 rounded-lg px-3 py-2 mb-3">
          <Text className="text-primary text-sm font-semibold text-center">{toast}</Text>
        </View>
      ) : null}

      <View className="flex-row flex-wrap">
        {catalog.map((r) => {
          const claimed = game.state.rewards.find((x) => x.id === r.id);
          const affordable = gold >= r.cost;
          const activeClaim = claimed && !claimed.claimedAt;
          const done = claimed?.claimedAt;
          return (
            <View key={r.id} className="w-1/2 p-1.5">
              <Pressable
                onPress={() => buy(r.id)}
                style={({ pressed }) => [
                  { transform: [{ scale: pressed ? 0.97 : 1 }], opacity: pressed ? 0.9 : 1 },
                ]}
              >
                <View
                  className={cn(
                    "bg-surface border rounded-2xl p-3 gap-1",
                    done ? "border-success/50 opacity-80" : activeClaim ? "border-warning" : "border-border",
                    !affordable && !done ? "opacity-50" : "",
                  )}
                >
                  <View className="flex-row items-center justify-between">
                    <Text className="text-2xl">{r.emoji}</Text>
                    <View className="bg-background border border-border rounded-full px-2 py-0.5 flex-row items-center gap-1">
                      <Text className="text-warning text-xs">🪙</Text>
                      <Text className="text-foreground text-xs font-bold">{r.cost}</Text>
                    </View>
                  </View>
                  <Text className="text-foreground text-sm font-semibold mt-1 leading-4">{r.title}</Text>
                  <Text className="text-muted text-xs leading-4">{r.description}</Text>
                  {activeClaim ? (
                    <View className="bg-warning/15 border border-warning/40 rounded-lg px-2 py-1 mt-1">
                      <Text className="text-warning text-xs font-semibold text-center">
                        ACTIVE — expires in {fmtTime(claimed.claimedAt!)}
                      </Text>
                    </View>
                  ) : done ? (
                    <View className="bg-success/10 border border-success/40 rounded-lg px-2 py-1 mt-1">
                      <Text className="text-success text-xs font-semibold text-center">CLAIMED ✓</Text>
                    </View>
                  ) : !affordable ? (
                    <Text className="text-muted text-xs mt-1 text-center">Locked — earn more gold</Text>
                  ) : (
                    <Text className="text-primary text-xs mt-1 text-center font-semibold">TAP TO CLAIM</Text>
                  )}
                </View>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export { REWARD_CATALOG };
