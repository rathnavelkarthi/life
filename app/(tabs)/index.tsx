import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, ScrollView, Text, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { AvatarView } from "@/components/avatar-view";
import { LootStore } from "@/components/loot-store";
import { evaluateDebuffs } from "@/lib/game/types";
import {
  HudCard,
  HudHeader,
  HudNumber,
  StatBar,
  StreakPill,
  XpBar,
  XpToast,
  lightHaptic,
  mediumHaptic,
  type XpGainEvent,
} from "@/components/game/ui";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useGame } from "@/lib/game/store";
import { habitStreak, STAT_DEFS, levelFromXp } from "@/lib/game/types";
import { recommendedMission } from "@/lib/game/missions";

export default function CharacterScreen() {
  const colors = useColors();
  const game = useGame();
  const router = useRouter();
  const params = useLocalSearchParams<{ showToast?: string; xp?: string; level?: string }>();

  const [toast, setToast] = useState<XpGainEvent | null>(null);
  const [toastKey, setToastKey] = useState(0);
  const avatarScale = useRef(new Animated.Value(1)).current;
  const [redirected, setRedirected] = useState(false);

  useEffect(() => {
    // First-run players are sent through the character creation flow.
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
  const potential = game.potentialToday();
  const rec = recommendedMission(game.state.missions, game.state.missions);
  const today = new Date().toISOString().slice(0, 10);
  const habitsCheckedToday = habits.filter((h) => h.checkIns.includes(today)).length;

  const sectionLabel = {
    fontFamily: "BarlowCondensed-SemiBold" as const,
    fontSize: 19,
    letterSpacing: 2,
    color: colors.muted,
    textTransform: "uppercase" as const,
  };

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View className="flex-row items-center justify-between mb-4">
          <Text
            style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: 28, color: colors.foreground, letterSpacing: -0.5 }}
          >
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

        {/* Character card */}
        <View
          className="rounded-3xl p-6 items-center bg-surface"
          style={{
            borderWidth: 1,
            borderColor: colors.primary + "44",
            shadowColor: colors.primary,
            shadowOpacity: 0.15,
            shadowRadius: 24,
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
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 12,
                borderWidth: 2,
                borderColor: colors.primary + "77",
                shadowColor: colors.primary,
                shadowOpacity: 0.25,
                shadowRadius: 12,
              }}
            >
              <AvatarView avatar={profile.avatar} size={96} />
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
          <Text className="text-xs text-muted mb-4" style={{ fontFamily: "BarlowCondensed-SemiBold", letterSpacing: 1.5, textTransform: "uppercase" }}>
            {profile.className}
          </Text>

          <XpBar xp={xp} />

          <View className="flex-row items-center gap-2 mt-4 flex-wrap justify-center">
            <StreakPill streak={game.streak()} />
            <View
              className="flex-row items-center gap-1 px-3 py-1.5 rounded-full bg-surface2"
              style={{ borderWidth: 1, borderColor: colors.gold + "66" }}
            >
              <Text className="text-xs">🪙</Text>
              <Text className="text-sm font-bold" style={{ color: colors.gold }}>{game.state.gold}</Text>
              <Text className="text-[10px] text-muted">gold</Text>
            </View>
          </View>

          {(() => {
            const debuffs = evaluateDebuffs(game.state);
            return debuffs.length > 0 ? (
              <View className="w-full mt-3 gap-1.5">
                {debuffs.map((d) => (
                  <View key={d.id} className="flex-row items-center gap-2 bg-error/10 border border-error/40 rounded-lg px-3 py-2">
                    <Text className="text-base">{d.emoji}</Text>
                    <Text className="text-error text-xs font-semibold flex-1">{d.label}: {d.description}</Text>
                  </View>
                ))}
              </View>
            ) : null;
          })()}

          <Text className="text-xs text-muted mt-3 text-center">
              Today's potential XP: <Text className="font-bold" style={{ color: colors.primary }}>{potential} XP</Text>
          </Text>
        </View>

        {/* Recommended mission */}
        {rec && (
          <>
            <HudHeader title="Mission Available" />
            <Pressable
              onPress={() => {
                lightHaptic();
                router.push("/missions");
              }}
              style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
            >
              <View
                className="rounded-2xl p-4"
                style={{
                  borderWidth: 1,
                  borderColor: colors.primary + "88",
                  borderLeftWidth: 3,
                  borderLeftColor: colors.primary,
                }}
              >
                <Text className="text-base font-bold text-foreground leading-5">{rec.title}</Text>
                <View className="flex-row items-center gap-2 mt-2">
                  <Text className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ color: colors.primary, backgroundColor: colors.primary + "22" }}>
                    +{rec.xp} XP
                  </Text>
                  <Text className="text-xs text-muted">{STAT_DEFS.find((s) => s.key === rec.stat)?.emoji} {STAT_DEFS.find((s) => s.key === rec.stat)?.label}</Text>
                  {rec.durationMin ? <Text className="text-xs text-muted">⏱ {rec.durationMin} min</Text> : null}
                </View>
              </View>
            </Pressable>
          </>
        )}

        {/* Stats */}
        <HudHeader title="Stats" />
        <HudCard>
          <View className="gap-3">
            {STAT_DEFS.map((stat, i) => {
              const completedXp = game.state.missions
                .filter((m) => m.status === "completed" && m.stat === stat.key)
                .reduce((sum, m) => sum + m.xp, 0);
              const statXp = completedXp + 40 + i * 20;
              return <StatBar key={stat.key} stat={stat} xp={statXp} />;
            })}
          </View>
          <Text className="text-[11px] text-muted mt-3 text-center">
            Stat levels scale with your character level as you conquer missions.
          </Text>
        </HudCard>

        {/* Habits strip */}
        {habits.length > 0 && (
          <>
            <HudHeader title="Daily Habits" right={
              <Text className="text-xs" style={sectionLabel}>
                {habitsCheckedToday}/{habits.length} done
              </Text>
            } />
            <View className="rounded-2xl p-4 gap-2.5" style={{borderWidth: 1, borderColor: colors.border }}>
              {habits.map((h) => {
                const checked = h.checkIns.includes(today);
                const streak = habitStreak(h.checkIns);
                return (
                  <Pressable
                    key={h.id}
                    onPress={() => {
                      lightHaptic();
                      const result = game.checkInHabit(h.id);
                      if (result && !result.alreadyChecked) {
                        setToast({ xp: result.xp, leveledUp: result.leveledUp, levelAfter: result.levelAfter });
                        setToastKey((k) => k + 1);
                      }
                    }}
                    style={({ pressed }) => ({
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingVertical: 8,
                      paddingHorizontal: 12,
                      borderRadius: 12,
                      backgroundColor: checked ? colors.primary + "22" : colors.surface2,
                      borderWidth: 1,
                      borderColor: checked ? colors.primary + "88" : colors.border,
                      transform: [{ scale: pressed ? 0.98 : 1 }],
                    })}
                  >
                    <View className="flex-row items-center gap-2 flex-1">
                      <Text style={{ fontSize: 16 }}>{STAT_DEFS.find((s) => s.key === h.stat)?.emoji}</Text>
                      <Text className="text-sm font-semibold text-foreground flex-1">{h.title}</Text>
                      <Text className="text-[10px] px-1.5 py-0.5 rounded-full font-semibold" style={{ color: colors.gold, backgroundColor: colors.gold + "22" }}>
                        🔥 {streak}
                      </Text>
                    </View>
                    <View
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 12,
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: checked ? colors.primary : "transparent",
                        borderWidth: 1.5,
                        borderColor: checked ? colors.primary : colors.border,
                      }}
                    >
                      {checked && <IconSymbol name="checkmark" size={13} color="#061016" />}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        {/* Overview row */}
        <HudHeader title="Overview" />
        <View className="flex-row gap-3">
          <HudCard style={{ flex: 1, paddingVertical: 14 }}>
            <Text className="text-[10px] uppercase tracking-widest text-muted mb-1" style={{ letterSpacing: 1.5 }}>
              XP Today
            </Text>
            <HudNumber
              value={todayMissions
                .filter((m) => m.status === "completed")
                .reduce((s, m) => s + m.xp, 0)
                .toString()}
              color={colors.primary}
              size={28}
            />
          </HudCard>
          <HudCard style={{ flex: 1, paddingVertical: 14 }}>
            <Text className="text-[10px] uppercase tracking-widest text-muted mb-1" style={{ letterSpacing: 1.5 }}>
              Missions Done
            </Text>
            <HudNumber value={game.completedCount().toString()} color={colors.primary} size={28} />
          </HudCard>
          <HudCard style={{ flex: 1, paddingVertical: 14 }}>
            <Text className="text-[10px] uppercase tracking-widest text-muted mb-1" style={{ letterSpacing: 1.5 }}>
              Active Goals
            </Text>
            <HudNumber
              value={game.state.goals.filter((g) => g.status === "active").length.toString()}
              color={colors.magenta}
              size={28}
            />
          </HudCard>
        </View>

        {/* Loot Store */}
        <LootStore />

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
              shadowColor: colors.primary,
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 5,
            })}
          >
            <Text className="text-sm font-bold" style={{ color: "#061016", fontFamily: "SpaceGrotesk-Bold" }}>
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
              borderWidth: 1,
              borderColor: colors.primary,
              transform: [{ scale: pressed ? 0.97 : 1 }],
            })}
          >
            <Text className="text-sm font-bold" style={{ color: colors.primary, fontFamily: "SpaceGrotesk-Bold" }}>Ask Director</Text>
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
