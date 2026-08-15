// V10 Home — "Command Center" per the reference mockup:
// Good evening greeting · LEVEL — CLASS · XP bar · Today's Score ring · mini stat tiles ·
// mission highlight · AI Life Director panel · Loot Store.

import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, ScrollView, Text, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { AvatarView } from "@/components/avatar-view";
import { LootStore } from "@/components/loot-store";
import { evaluateDebuffs, levelFromXp, statXpFor, STAT_DEFS } from "@/lib/game/types";
import {
  GlassCard,
  SectionLabel,
  ScoreRing,
  MiniTile,
  MissionCard,
  XpBarV10,
  AnimatedNumber,
} from "@/components/game/hud-v10";
import {
  StreakPill,
  XpToast,
  lightHaptic,
  mediumHaptic,
  type XpGainEvent,
} from "@/components/game/ui";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useGame } from "@/lib/game/store";
import { habitStreak } from "@/lib/game/types";
import { recommendedMission } from "@/lib/game/missions";

function statPercent(game: ReturnType<typeof useGame>, key: string): number {
  // Gauge = position within the stat's current level band, same model as the
  // character/stats screens (seed offset keeps fresh stats above zero).
  const offsets: Record<string, number> = { builder: 40, wealth: 60, knowledge: 80, creativity: 100, social: 120, health: 140 };
  const statXp = statXpFor(game.state, key as never, offsets[key] ?? 40);
  return Math.min(100, Math.round(statXp % 100));
}

export default function CommandCenter() {
  const colors = useColors();
  const game = useGame();
  const router = useRouter();
  const params = useLocalSearchParams<{ showToast?: string; xp?: string; level?: string }>();

  const [toast, setToast] = useState<XpGainEvent | null>(null);
  const [toastKey, setToastKey] = useState(0);
  const avatarScale = useRef(new Animated.Value(1)).current;
  const [redirected, setRedirected] = useState(false);

  useEffect(() => {
    const isNewPlayer =
      !redirected &&
      game.loaded &&
      game.state.missions.length === 0 &&
      game.state.habits.length === 0 &&
      game.state.goals.length === 0 &&
      game.state.events.length === 0;
    if (isNewPlayer) {
      setRedirected(true);
      router.replace("/onboarding");
    }
  }, [game.loaded, redirected]);

  useEffect(() => {
    if (params.showToast === "true" && params.xp) {
      const xp = Number(params.xp);
      const levelAfter = params.level ? Number(params.level) : levelFromXp(game.state.xp + xp);
      setToast({ xp, leveledUp: params.level !== undefined, levelAfter });
      setToastKey((k) => k + 1);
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

  const { profile, xp, habits } = game.state;
  const level = levelFromXp(xp);
  const todayMissions = game.todayMissions();
  const todayCompleted = todayMissions.filter((m) => m.status === "completed").length;
  const todayXp = todayMissions.filter((m) => m.status === "completed").reduce((s, m) => s + m.xp, 0);
  const potential = game.potentialToday();
  const rec = recommendedMission(game.state.missions, game.state.missions);
  const today = new Date().toISOString().slice(0, 10);
  const habitsCheckedToday = habits.filter((h) => h.checkIns.includes(today)).length;

  // Today's Score: missions + habits completion weighted /100 (maxes out with a strong day).
  const missionBase = todayMissions.length > 0 ? Math.round((todayCompleted / Math.max(1, todayMissions.length)) * 60) : 0;
  const habitBase = habits.length > 0 ? Math.round((habitsCheckedToday / Math.max(1, habits.length)) * 40) : 0;
  const score = Math.min(100, missionBase + habitBase + (todayCompleted > 0 ? 10 : 0));

  const greetingHour = new Date().getHours();
  const greeting = greetingHour < 12 ? "Good morning" : greetingHour < 18 ? "Good afternoon" : "Good evening";

  const debuffs = evaluateDebuffs(game.state);

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View className="flex-row items-center justify-between mb-3">
          <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: 26, color: colors.foreground, letterSpacing: 0.5 }}>
            LIFE<Text style={{ color: colors.primary }}>OS</Text>
          </Text>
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

        {/* Greeting + identity */}
        <View className="flex-row items-center gap-3 mb-5">
          <Pressable onPress={pulseAvatar} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
            <Animated.View
              style={{
                transform: [{ scale: avatarScale }],
                width: 52,
                height: 52,
                borderRadius: 26,
                borderWidth: 2,
                borderColor: colors.primary + "77",
                overflow: "hidden",
              }}
            >
              <AvatarView avatar={profile.avatar} size={52} />
            </Animated.View>
          </Pressable>
          <View>
            <Text style={{ fontFamily: "SpaceGrotesk-Medium", fontSize: 17, color: colors.foreground, lineHeight: 22 }}>
              {greeting}, <Text style={{ fontFamily: "SpaceGrotesk-Bold", color: colors.primary }}>{profile.name.toUpperCase()}</Text>
              <Text style={{ fontSize: 17 }}> 👋</Text>
            </Text>
            <Text style={{ fontFamily: "BarlowCondensed-SemiBold", fontSize: 14, letterSpacing: 2, color: colors.muted, textTransform: "uppercase" }}>
              Level {level} — {profile.className}
            </Text>
          </View>
          <View style={{ marginLeft: "auto" }}>
            <StreakPill streak={game.streak()} />
          </View>
        </View>

        {/* XP bar */}
        <GlassCard className="mb-4">
          <XpBarV10 xp={xp} />
          <View className="flex-row items-center justify-between mt-3">
            <View className="flex-row items-center gap-1.5">
              <Text className="text-xs">🪙</Text>
              <AnimatedNumber value={game.state.gold} size={16} color={colors.gold} />
              <Text className="text-[10px] text-muted">gold</Text>
            </View>
            <Text className="text-xs text-muted">
              Today's potential: <Text className="font-bold" style={{ color: colors.primary }}>{potential} XP</Text>
            </Text>
          </View>
        </GlassCard>

        {/* Today's Score + mini tiles */}
        <GlassCard className="mb-4">
          <SectionLabel text="Today's Score" right={<Text className="text-xs text-muted">{todayCompleted} missions · {habitsCheckedToday} rituals</Text>} />
          <View className="flex-row items-center gap-4" style={{ width: "100%" }}>
            <View style={{ width: 100 }}>
              <ScoreRing score={score} size={100} />
            </View>
            <View style={{ width: "58%", gap: 10 }}>
              <View className="flex-row" style={{ flexDirection: "row", gap: 8, width: "100%" }}>
                <MiniTile label="Work" value={statPercent(game, "builder")} color="#22D3EE" />
                <MiniTile label="Health" value={statPercent(game, "health")} color="#2DD4BF" />
              </View>
              <View className="flex-row" style={{ flexDirection: "row", gap: 8, width: "100%" }}>
                <MiniTile label="Money" value={statPercent(game, "wealth")} color="#4ADE80" />
                <MiniTile label="Learn" value={statPercent(game, "knowledge")} color="#A78BFA" />
              </View>
            </View>
          </View>
        </GlassCard>

        {/* Debuff chips */}
        {debuffs.length > 0 ? (
          <View className="gap-1.5 mb-4">
            {debuffs.map((d) => (
              <View key={d.id} className="flex-row items-center gap-2 bg-error/10 border border-error/40 rounded-lg px-3 py-2">
                <Text className="text-base">{d.emoji}</Text>
                <Text className="text-error text-xs font-semibold flex-1">{d.label}: {d.description}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* Mission highlight */}
        <SectionLabel text="Mission Available" />
        {rec ? (
          <Pressable
            onPress={() => {
              lightHaptic();
              router.push("/missions");
            }}
            style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1, marginBottom: 18 })}
          >
            <MissionCard
              title={rec.title}
              xp={rec.xp}
              stat={rec.stat}
              durationMin={rec.durationMin}
              priority={todayCompleted === 0 && todayMissions.length > 2 ? "high" : undefined}
            />
          </Pressable>
        ) : (
          <Text className="text-xs text-muted mb-4">No missions queued — open Missions to plan your day.</Text>
        )}

        {/* Loot store */}
        <LootStore />

        {/* AI Life Director panel */}
        <SectionLabel text="AI Life Director" />
        <Pressable
          onPress={() => {
            lightHaptic();
            router.push("/director");
          }}
          style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1, marginBottom: 20, transform: [{ scale: pressed ? 0.98 : 1 }] })}
        >
          <GlassCard glow="rgba(47,227,200,0.35)">
            <View className="flex-row items-center gap-3">
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: colors.primary + "22",
                  borderWidth: 1,
                  borderColor: colors.primary + "77",
                }}
              >
                <Text style={{ fontSize: 20 }}>🤖</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: "BarlowCondensed-SemiBold", fontSize: 15, letterSpacing: 2, textTransform: "uppercase", color: colors.primary }}>
                  Director Online
                </Text>
                <Text style={{ fontFamily: "SpaceGrotesk-Regular", fontSize: 13, color: colors.muted, marginTop: 3, lineHeight: 18 }}>
                  You shipped 2 things yesterday and kept your streak alive. Let's keep the momentum.
                </Text>
              </View>
            </View>
            <View
              className="mt-3 self-start flex-row items-center gap-2 rounded-full px-4 py-2"
              style={{ backgroundColor: colors.primary }}
            >
              <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: 12, letterSpacing: 1, color: "#061016", textTransform: "uppercase" }}>
                Talk to Director
              </Text>
              <Text style={{ fontSize: 12, color: "#061016" }}>→</Text>
            </View>
          </GlassCard>
        </Pressable>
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
