import { useMutation } from "@tanstack/react-query";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { lightHaptic } from "@/components/game/ui";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { trpc } from "@/lib/trpc";
import { useGame } from "@/lib/game/store";
import { evaluateDebuffs, habitStreak, levelFromXp, xpToNextLevel } from "@/lib/game/types";
import { recommendedMission } from "@/lib/game/missions";

const QUICK_PROMPTS = [
  "What should I focus on today?",
  "If you were me, what would you do?",
  "How do I reach the next level fastest?",
  "Review my last week",
];

export default function DirectorScreen() {
  const colors = useColors();
  const game = useGame();
  const chatMutation = trpc.director.chat.useMutation();
  const [input, setInput] = useState("");
  const flatListRef = useRef<FlatList>(null);

  // Real-life integration signals (Digital Twin)
  const ghQuery = trpc.integrations.github.useQuery(undefined, { retry: 1 });
  const gmailQuery = trpc.integrations.gmail.useQuery(undefined, { retry: 1 });
  const igQuery = trpc.integrations.instagram.useQuery(undefined, { retry: 1 });

  const messages = game.state.journal;

  const briefing = useMemo(() => {
    const { profile, xp, missions } = game.state;
    const level = levelFromXp(xp);
    const today = missions.filter((m) => m.status === "completed").length;
    const yesterdayStr = (() => {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      return d.toISOString().slice(0, 10);
    })();
    const yesterday = missions.filter((m) => m.date === yesterdayStr && m.status === "completed").length;
    const nextXp = xpToNextLevel(xp);
    const xpNeeded = Math.max(1, nextXp.next - nextXp.current);
    const habits = game.state.habits;
    const today2 = new Date().toISOString().slice(0, 10);
    const habitsChecked = habits.filter((h) => h.checkIns.includes(today2)).length;
    const activeGoals = game.state.goals.filter((g) => g.status === "active");
    const rec = recommendedMission(missions, missions);
    const githubCommits = ghQuery.data?.kind === "ok" ? ghQuery.data.commits.length : 0;
    const githubActiveRepos = ghQuery.data?.kind === "ok" ? ghQuery.data.repos.length : 0;
    const unreadSignals = gmailQuery.data ? gmailQuery.data.messages.length : 0;
    const igFollowers = igQuery.data?.followers ?? 0;
    return {
      name: profile.name,
      level,
      xpNeeded,
      todayCompleted: today,
      yesterdayCompleted: yesterday,
      habitsChecked,
      habitsTotal: habits.length,
      activeGoalsCount: activeGoals.length,
      rec,
      githubCommits,
      githubActiveRepos,
      unreadSignals,
      igFollowers,
    };
  }, [game.state, ghQuery.data, gmailQuery.data, igQuery.data]);

  useEffect(() => {
    flatListRef.current?.scrollToEnd({ animated: true });
  }, [messages.length]);

  const directorContext = useMemo(() => {
    const recentMissions = game.state.missions
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 15)
      .map((m) => ({ title: m.title, stat: m.stat, xp: m.xp, date: m.date, status: m.status }));
    const recentEvents = game.state.events
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 15)
      .map((e) => ({ category: e.category, title: e.title, date: e.date }));
    const today = new Date().toISOString().slice(0, 10);
    const habits = game.state.habits.map((h) => ({
      title: h.title,
      stat: h.stat,
      xp: h.xp,
      streak: habitStreak(h.checkIns),
      checkedInToday: h.checkIns.includes(today),
    }));
    const activeGoals = game.state.goals
      .filter((g) => g.status === "active")
      .map((g) => ({ title: g.title, stat: g.stat, xp: g.xp }));
    const todayKey = new Date().toISOString().slice(0, 10);
    const yesterdayKey = (() => {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      return d.toISOString().slice(0, 10);
    })();
    const d2Ago = (() => {
      const d = new Date();
      d.setDate(d.getDate() - 2);
      return d.toISOString().slice(0, 10);
    })();
    // GitHub commits today (commits sorted newest-first)
    const commitsToday =
      ghQuery.data?.kind === "ok"
        ? ghQuery.data.commits.filter((c) => c.date.startsWith(todayKey)).length
        : 0;
    const lastCommitAt =
      ghQuery.data?.kind === "ok" && ghQuery.data.commits.length > 0
        ? new Date(ghQuery.data.commits[0].date).getTime()
        : 0;
    const debuffs = evaluateDebuffs(game.state).map((d) => ({
      label: d.label,
      description: d.description,
      stat: d.stat ?? "",
    }));
    return {
      name: game.state.profile.name,
      level: briefing.level,
      xp: game.state.xp,
      className: game.state.profile.className,
      streak: game.streak(),
      completedCount: game.completedCount(),
      todayPotentialXp: game.potentialToday(),
      recentMissions,
      recentEvents,
      habits,
      activeGoals,
      debuffs,
      gold: game.state.gold,
      missionsCompletedYesterday: game.state.missions.filter(
        (m) => m.date === yesterdayKey && m.status === "completed",
      ).length,
      missionsCompleted2DaysAgo: game.state.missions.filter(
        (m) => m.date === d2Ago && m.status === "completed",
      ).length,
      githubCommitsToday: commitsToday,
      lastGithubCommitAt: lastCommitAt,
      screenTimeViolations: 0,
      hour: new Date().getHours(),
    };
  }, [game, briefing.level, ghQuery.data]);

  // Screen-time violation count is loaded async from the guard's storage key.
  const [violations, setViolations] = useState(0);
  useEffect(() => {
    AsyncStorage.getItem("lifeos_screen_time.v1")
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        const todayKeyNow = new Date().toISOString().slice(0, 10);
        setViolations(
          parsed.lastViolationDate === todayKeyNow ? Number(parsed.violationsToday) || 0 : 0,
        );
      })
      .catch(() => {});
  }, []);

  // Inject violations into the last context shape (kept in sync via ref).
  const violationsRef = useRef(violations);
  violationsRef.current = violations;
  const directorContextWithViolations = useMemo(() => {
    if (directorContext.screenTimeViolations === violationsRef.current) return directorContext;
    return { ...directorContext, screenTimeViolations: violationsRef.current };
  }, [directorContext]);

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || chatMutation.isPending) return;
    lightHaptic();
    game.addJournalEntry({ role: "user", content: trimmed });
    setInput("");
    chatMutation.mutate(
      {
        messages: [
          ...game.state.journal,
          { role: "user" as const, content: trimmed },
        ]
          .slice(-20)
          .map((m) => ({
            role: m.role === "director" ? ("assistant" as const) : ("user" as const),
            content: m.content,
          })),
        context: directorContextWithViolations,
      },
      {
        onSuccess: (res) => {
          if (res.content) {
            game.addJournalEntry({ role: "director", content: res.content });
          } else {
            game.addJournalEntry({
              role: "director",
              content: "The Director is offline right now. Complete some missions and check back — every XP you earn sharpens my memory of how you play the game of life.",
            });
          }
        },
        onError: () => {
          game.addJournalEntry({
            role: "director",
            content: "Signal lost for a moment. Retry when you're ready — your missions won't wait.",
          });
        },
      },
    );
  };

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
    return `${greet}, ${briefing.name}.`;
  }, [briefing]);

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={0}
      >
        <View className="px-5 pt-2 pb-2 flex-row items-center gap-2">
          <View
            className="w-9 h-9 rounded-full items-center justify-center"
            style={{ backgroundColor: colors.primary + "22", borderWidth: 1, borderColor: colors.primary + "66" }}
          >
            <Text style={{ fontSize: 18 }}>🤖</Text>
          </View>
          <View className="flex-1">
            <Text className="text-lg font-extrabold text-foreground">AI Life Director</Text>
            <Text className="text-[11px] text-muted">Your game master · Level {briefing.level} intel</Text>
          </View>
        </View>

        {/* Briefing card */}
        <View
          className="mx-5 mb-2 p-4 rounded-2xl bg-surface"
          style={{
            borderWidth: 1,
            borderColor: colors.primary + "55",
            borderLeftWidth: 3,
            borderLeftColor: colors.primary,
          }}
        >
          <Text className="text-base font-bold text-foreground">{greeting}</Text>
          <Text className="text-sm text-muted mt-1.5 leading-5">
            You are <Text className="font-bold text-foreground">{briefing.xpNeeded.toLocaleString()} XP</Text> away from{" "}
            <Text className="font-bold text-foreground">Level {briefing.level + 1}</Text>. Yesterday you completed{" "}
            <Text className="font-bold text-foreground">{briefing.yesterdayCompleted}</Text> missions; you've knocked out{" "}
            <Text className="font-bold text-foreground">{briefing.todayCompleted}</Text> today.
          </Text>
          <View className="mt-2">
            {briefing.rec ? (
              <Text className="text-sm font-semibold" style={{ color: colors.primary }}>
                ⚡ Recommended mission: {briefing.rec.title} (+{briefing.rec.xp} XP)
              </Text>
            ) : null}
            <Text className="text-sm text-muted mt-1">
              Habits checked in: <Text className="font-bold text-foreground">{briefing.habitsChecked}/{briefing.habitsTotal}</Text> · Active quests: <Text className="font-bold text-foreground">{briefing.activeGoalsCount}</Text>
            </Text>
          </View>

          {/* Real Life signals — Digital Twin */}
          <View className="mt-3 pt-3" style={{ borderTopWidth: 1, borderTopColor: colors.border }}>
            <Text className="text-[10px] font-bold tracking-[2px] text-muted">REAL LIFE SIGNALS</Text>
            <View className="flex-row mt-2" style={{ gap: 6 }}>
              {[
                { label: "COMMITS", value: briefing.githubCommits, color: colors.success },
                { label: "REPOS", value: briefing.githubActiveRepos, color: colors.primary },
                { label: "EMAILS", value: briefing.unreadSignals, color: colors.warning },
                { label: "IG FANS", value: briefing.igFollowers, color: "#E8695B" },
              ].map((s) => (
                <View
                  key={s.label}
                  className="flex-1 items-center rounded-xl py-2"
                  style={{ backgroundColor: colors.background + "99", borderWidth: 1, borderColor: colors.border }}
                >
                  <Text className="text-sm font-extrabold text-foreground">{s.value}</Text>
                  <Text className="text-[9px] font-bold tracking-wider" style={{ color: s.color }}>{s.label}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Chat */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 16 }}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          renderItem={({ item }) => {
            const isUser = item.role === "user";
            return (
              <View
                className={isUser ? "self-end mb-2" : "self-start mb-2"}
                style={{ maxWidth: "82%" }}
              >
                <View
                  className="rounded-2xl px-4 py-3 bg-surface"
                  style={{
                    backgroundColor: isUser ? colors.primary : colors.surface,
                    borderWidth: 1,
                    borderColor: isUser ? colors.primary : colors.border,
                    borderBottomRightRadius: isUser ? 4 : 16,
                    borderBottomLeftRadius: isUser ? 16 : 4,
                  }}
                >
                  <Text
                    className="text-sm leading-5"
                    style={{ color: isUser ? "#061016" : colors.foreground, fontWeight: isUser ? "600" : "400" }}
                  >
                    {item.content}
                  </Text>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <View className="items-center mt-8 gap-3 px-6">
              <Text style={{ fontSize: 40 }}>🎮</Text>
              <Text className="text-sm text-muted text-center leading-5">
                Ask me anything: what to focus on, how to level faster, or "if you were me, what would you do?"
              </Text>
            </View>
          }
        />

        {/* Quick prompts */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 8 }}>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {QUICK_PROMPTS.map((p) => (
              <Pressable
                key={p}
                onPress={() => send(p)}
                style={({ pressed }) => ({
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  transform: [{ scale: pressed ? 0.96 : 1 }],
                })}
              >
                <Text style={{ fontSize: 12, fontWeight: "600", color: colors.foreground }}>{p}</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>

        {/* Input */}
        <View className="flex-row items-center gap-2 px-5 pt-2 pb-3" style={{ backgroundColor: colors.background }}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Ask your Life Director…"
            placeholderTextColor={colors.muted}
            returnKeyType="send"
            onSubmitEditing={() => send(input)}
            className="flex-1 text-base text-foreground"
            style={{
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 22,
              paddingHorizontal: 16,
              height: 44,
            }}
          />
          <Pressable
            onPress={() => send(input)}
            disabled={chatMutation.isPending}
            style={({ pressed }) => ({
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: chatMutation.isPending ? colors.muted : colors.primary,
              alignItems: "center",
              justifyContent: "center",
              transform: [{ scale: pressed ? 0.95 : 1 }],
            })}
          >
            {chatMutation.isPending ? (
              <ActivityIndicator size="small" color="#061016" />
            ) : (
              <IconSymbol name="paperplane.fill" size={18} color="#061016" />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}
