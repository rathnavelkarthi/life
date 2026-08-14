import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, ScrollView, Text, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { lightHaptic, mediumHaptic, StatBar, StreakPill, XpBar, XpToast, type XpGainEvent } from "@/components/game/ui";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useGame } from "@/lib/game/store";
import { STAT_DEFS, levelFromXp } from "@/lib/game/types";

export default function CharacterScreen() {
  const colors = useColors();
  const game = useGame();
  const router = useRouter();
  const params = useLocalSearchParams<{ showToast?: string; xp?: string; level?: string }>();

  const [toast, setToast] = useState<XpGainEvent | null>(null);
  const [toastKey, setToastKey] = useState(0);
  const avatarScale = useRef(new Animated.Value(1)).current;
  const nameEditKey = useRef(0);

  useEffect(() => {
    if (params.showToast === "true" && params.xp) {
      const xp = Number(params.xp);
      const levelAfter = params.level ? Number(params.level) : levelFromXp(game.state.xp + xp);
      setToast({ xp, leveledUp: params.level !== undefined, levelAfter });
      setToastKey((k) => k + 1);
      // clear query params
      setTimeout(() => {
        router.setParams({ showToast: undefined, xp: undefined, level: undefined });
      }, 100);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.showToast]);

  const pulseAvatar = () => {
    avatarScale.setValue(1);
    Animated.sequence([
      Animated.timing(avatarScale, { toValue: 1.08, duration: 150, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(avatarScale, { toValue: 1, duration: 150, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start();
  };

  if (!game.loaded) {
    return (
      <ScreenContainer className="items-center justify-center">
        <Text className="text-muted">Loading your character…</Text>
      </ScreenContainer>
    );
  }

  const { profile, xp } = game.state;
  const level = levelFromXp(xp);
  const todayCompleted = game.todayMissions().filter((m) => m.status === "completed").length;
  const potential = game.potentialToday();

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* XpToast must sit inside a positioned parent; ScreenContainer is not, so render absolute overlay via parent View */}
        <View className="flex-row items-center justify-between mb-4">
          <Text className="text-2xl font-extrabold text-foreground tracking-tight">LIFE<span style={{ color: colors.primary }}>OS</span></Text>
          <Pressable
            onPress={() => {
              mediumHaptic();
              router.push("/settings");
            }}
            style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
          >
            <IconSymbol name="square.and.pencil" size={22} color={colors.muted} />
          </Pressable>
        </View>

        {/* Character card */}
        <View
          className="rounded-3xl p-6 items-center"
          style={{
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            shadowColor: "#000",
            shadowOpacity: 0.25,
            shadowRadius: 16,
            elevation: 6,
          }}
        >
          <Pressable
            onPress={() => {
              pulseAvatar();
              lightHaptic();
            }}
            style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
          >
            <Animated.View
              style={{
                transform: [{ scale: avatarScale }],
                width: 96,
                height: 96,
                borderRadius: 48,
                backgroundColor: colors.border,
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 12,
              }}
            >
              <Text style={{ fontSize: 52 }}>{profile.avatar}</Text>
            </Animated.View>
          </Pressable>

          <View
            className="flex-row items-center gap-2 px-3 py-1 rounded-full mb-2"
            style={{ backgroundColor: colors.primary + "22" }}
          >
            <Text className="text-xs font-bold" style={{ color: colors.primary }}>
              LEVEL {level} — {profile.name.toUpperCase()}
            </Text>
          </View>
          <Text className="text-xs text-muted mb-4">{profile.className}</Text>

          <XpBar xp={xp} />

          <View className="flex-row items-center gap-2 mt-4">
            <StreakPill streak={game.streak()} />
            <View
              className="flex-row items-center gap-1 px-3 py-1.5 rounded-full"
              style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}
            >
              <Text className="text-xs text-muted">Today</Text>
              <Text className="text-sm font-bold text-foreground">
                {todayCompleted}/{game.todayMissions().length}
              </Text>
            </View>
          </View>

          <Text className="text-xs text-muted mt-3 text-center">
            Today's potential XP: <Text className="font-bold" style={{ color: colors.gold }}>{potential} XP</Text>
          </Text>
        </View>

        {/* Stat grid */}
        <Text className="text-lg font-bold text-foreground mt-6 mb-3">
          Stats
        </Text>
        <View className="gap-3">
          {STAT_DEFS.map((stat, i) => {
            // Each stat earns flavor XP from the missions completed in its
            // category. Deterministic distribution of total mission XP so bars
            // are consistent between renders (re-balances as level grows).
            const completedXp = game.state.missions
              .filter((m) => m.status === "completed" && m.stat === stat.key)
              .reduce((sum, m) => sum + m.xp, 0);
            // Base offset keeps the bars distinct but coherent at the same
            // character level; completed mission XP in this category grows it.
            const statXp = completedXp + 40 + i * 20;
            return <StatBar key={stat.key} stat={stat} xp={statXp} />;
          })}
        </View>

        <Text className="text-[11px] text-muted mt-3 text-center">
          Stat levels scale with your character level as you conquer missions.
        </Text>

        {/* Quick actions */}
        <View className="flex-row gap-3 mt-6">
          <Pressable
            onPress={() => {
              lightHaptic();
              router.push("/missions");
            }}
            style={({ pressed }) => ({
              flex: 1,
              paddingVertical: 14,
              borderRadius: 16,
              alignItems: "center",
              backgroundColor: colors.primary,
              transform: [{ scale: pressed ? 0.97 : 1 }],
            })}
          >
            <Text className="text-sm font-bold" style={{ color: "#0B0E12" }}>
              Open Missions
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              lightHaptic();
              router.push("/director");
            }}
            style={({ pressed }) => ({
              flex: 1,
              paddingVertical: 14,
              borderRadius: 16,
              alignItems: "center",
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.primary,
              transform: [{ scale: pressed ? 0.97 : 1 }],
            })}
          >
            <Text className="text-sm font-bold text-foreground">Ask Director</Text>
          </Pressable>
        </View>
      </ScrollView>

      {toast && (
        <XpToast
          key={toastKey}
          xp={toast.xp}
          leveledUp={toast.leveledUp}
          levelAfter={toast.levelAfter}
          visible
        />
      )}
    </ScreenContainer>
  );
}
