// V10 Life — "Your Story" per the reference mockup:
// segmented All / Signals / Highlights tabs. All = life timeline (events log);
// Signals = real-life feed (GitHub commits, Gmail, Instagram summaries);
// Highlights = achievements list.

import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { EmptyState, GlassCard, SectionLabel, SegmentTabs, SignalCard } from "@/components/game/hud-v10";
import { lightHaptic, successHaptic, XpToast, type XpGainEvent } from "@/components/game/ui";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useGame, todayString, type EventCategory } from "@/lib/game/store";
import { trpc } from "@/lib/trpc";

type Segment = "All" | "Signals" | "Highlights";

const EVENT_XP: Record<EventCategory, number> = {
  project: 100,
  money: 75,
  skill: 100,
  place: 50,
  decision: 75,
  achievement: 150,
  failure: 40,
  people: 50,
  media: 25,
  journal: 25,
};

const CATEGORIES: { key: EventCategory; label: string; emoji: string; color: string }[] = [
  { key: "project", label: "Project", emoji: "🚀", color: "#22D3EE" },
  { key: "money", label: "Money", emoji: "💰", color: "#4ADE80" },
  { key: "skill", label: "Skill", emoji: "🧠", color: "#A78BFA" },
  { key: "place", label: "Place", emoji: "📍", color: "#FB7185" },
  { key: "decision", label: "Decision", emoji: "⚖️", color: "#FBBF24" },
  { key: "achievement", label: "Achievement", emoji: "🏆", color: "#FACC15" },
  { key: "failure", label: "Failure", emoji: "💥", color: "#F87171" },
  { key: "people", label: "People", emoji: "👥", color: "#2DD4BF" },
  { key: "media", label: "Media", emoji: "📸", color: "#E879F9" },
  { key: "journal", label: "Journal", emoji: "📝", color: "#94A3B8" },
];

export default function LifeScreen() {
  const colors = useColors();
  const game = useGame();

  const [segment, setSegment] = useState<Segment>("All");
  const [year, setYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [category, setCategory] = useState<EventCategory>("project");
  const [toast, setToast] = useState<XpGainEvent | null>(null);

  const gh = trpc.integrations.github.useQuery(undefined, { staleTime: 5 * 60_000 });
  const gm = trpc.integrations.gmail.useQuery(undefined, { staleTime: 10 * 60_000 });
  const ig = trpc.integrations.instagram.useQuery(undefined, { staleTime: 10 * 60_000 });

  const months = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) =>
        new Date(year, i, 1).toLocaleDateString("en-US", { month: "short" }),
      ),
    [year],
  );

  const monthEvents = useMemo(() => {
    const prefix = `${year}-${String(selectedMonth + 1).padStart(2, "0")}`;
    return game.state.events
      .filter((e) => e.date.startsWith(prefix))
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [game.state.events, year, selectedMonth]);

  const years = useMemo(() => {
    const yrs = new Set<number>([new Date().getFullYear()]);
    game.state.events.forEach((e) => yrs.add(Number(e.date.slice(0, 4))));
    return Array.from(yrs).sort((a, b) => b - a);
  }, [game.state.events]);

  if (!game.loaded) {
    return (
      <ScreenContainer className="items-center justify-center">
        <Text className="text-muted">Loading your story…</Text>
      </ScreenContainer>
    );
  }

  const handleAdd = () => {
    if (!title.trim()) return;
    const result = game.addEvent({
      category,
      title: title.trim(),
      note: note.trim() || undefined,
      date: todayString(),
    });
    setTitle("");
    setNote("");
    setShowAdd(false);
    if (result) {
      successHaptic();
      setToast(result);
    }
  };

  const monthLabel = new Date(year, selectedMonth, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        <View className="flex-row items-center justify-between mb-3">
          <Text style={{ fontFamily: "BarlowCondensed-SemiBold", fontSize: 26, letterSpacing: 2, color: colors.foreground, textTransform: "uppercase", lineHeight: 28 }}>
            Life Timeline
          </Text>
          <View className="flex-row items-center gap-1.5">
            <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: colors.success }} />
            <Text className="text-[10px] font-bold uppercase" style={{ color: colors.success, letterSpacing: 1 }}>Live</Text>
          </View>
        </View>

        <SegmentTabs tabs={["All", "Signals", "Highlights"]} value={segment} onChange={(v) => setSegment(v as Segment)} />

        {/* ALL — timeline */}
        {segment === "All" ? (
          <>
            <SectionLabel text={monthLabel.toUpperCase()} />
            <View className="flex-row items-center gap-2 mb-3" style={{ width: "100%" }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingRight: 8, flexGrow: 1 }} style={{ flexGrow: 1 }}>
                {years.map((y) => (
                  <Pressable
                    key={y}
                    onPress={() => { setYear(y); lightHaptic(); }}
                    style={({ pressed }) => ({
                      paddingHorizontal: 14,
                      paddingVertical: 7,
                      borderRadius: 18,
                      marginRight: 6,
                      backgroundColor: y === year ? colors.primary : colors.surface,
                      borderWidth: 1,
                      borderColor: y === year ? colors.primary : colors.border,
                      transform: [{ scale: pressed ? 0.96 : 1 }],
                    })}
                  >
                    <Text style={{ fontSize: 13, fontWeight: "700", color: y === year ? "#0B0E12" : colors.foreground }}>{y}</Text>
                  </Pressable>
                ))}
              </ScrollView>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingRight: 8 }}>
                {months.map((m, i) => (
                  <Pressable
                    key={m}
                    onPress={() => { setSelectedMonth(i); lightHaptic(); }}
                    style={({ pressed }) => ({
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                      borderRadius: 14,
                      marginRight: 4,
                      backgroundColor: i === selectedMonth ? colors.primary + "22" : "transparent",
                      borderWidth: 1,
                      borderColor: i === selectedMonth ? colors.primary : "transparent",
                      transform: [{ scale: pressed ? 0.96 : 1 }],
                    })}
                  >
                    <Text style={{ fontSize: 13, fontWeight: "600", color: i === selectedMonth ? colors.primary : colors.muted }}>{m}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>

            {monthEvents.length === 0 ? (
              <EmptyState
                kicker="🗺️ NOTHING LOGGED THIS MONTH"
                title="YOUR STORY STARTS HERE"
                subtitle="Log projects, money earned, skills, places, decisions, and more. Your timeline becomes your life map."
              />
            ) : (
              <View>
                {monthEvents.map((item) => {
                  const c = CATEGORIES.find((x) => x.key === item.category) ?? CATEGORIES[0];
                  return (
                    <GlassCard key={item.id} className="flex-row items-start gap-3 mb-3">
                      <Text style={{ fontSize: 22, lineHeight: 26 }}>{c.emoji}</Text>
                      <View style={{ flex: 1 }}>
                        <View className="flex-row items-center justify-between">
                          <Text className="text-sm font-bold text-foreground flex-1 pr-2">{item.title}</Text>
                          <Text className="text-[10px] text-muted">{item.date.slice(5)}</Text>
                        </View>
                        {item.note ? <Text className="text-xs text-muted mt-1 leading-4">{item.note}</Text> : null}
                        <View className="flex-row items-center justify-between mt-2">
                          <View className="px-2 py-0.5 rounded-full" style={{ backgroundColor: c.color + "22" }}>
                            <Text className="text-[10px] font-semibold" style={{ color: c.color }}>{c.label}</Text>
                          </View>
                          <Pressable onPress={() => game.deleteEvent(item.id)} style={({ pressed }) => ({ opacity: pressed ? 0.5 : 0.7, padding: 2 })}>
                            <IconSymbol name="trash" size={14} color={colors.muted} />
                          </Pressable>
                        </View>
                      </View>
                    </GlassCard>
                  );
                })}
              </View>
            )}
          </>
        ) : null}

        {/* SIGNALS — real-life feed */}
        {segment === "Signals" ? (
          <View className="mt-4">
            {gh.isPending || gm.isPending || ig.isPending ? (
              <Text className="text-sm text-muted text-center mt-16">Tuning in to your accounts…</Text>
            ) : (
              <>
                <SignalCard
                  icon="🐙"
                  timeLabel="LIVE · GITHUB"
                  accent="#2DD4BF"
                  title={gh.data?.kind === "ok" && gh.data.commits[0] ? `Pushed: ${gh.data.commits[0].message}` : "No commits yet"}
                  subtitle={`${gh.data?.kind === "ok" ? gh.data.commits.length : 0} commits · ${gh.data?.kind === "ok" ? gh.data.repos.length : 0} repos`}
                  xp={25}
                />
                <SignalCard
                  icon="📧"
                  timeLabel="SYNCED · GMAIL"
                  accent="#F87171"
                  title={`${Array.isArray(gm.data?.messages) ? gm.data.messages.length : 0} emails in your inbox`}
                  subtitle={Array.isArray(gm.data?.messages) ? gm.data.messages[0]?.subject : "Your inbox is calm today."}
                  xp={25}
                />
                <SignalCard
                  icon="📸"
                  timeLabel="SYNCED · INSTAGRAM"
                  accent="#E879F9"
                  title={`@${ig.data?.username?.replace(/^@/, "") ?? "rathna.ai"}`}
                  subtitle={`${ig.data?.followers ?? 0} followers · ${Array.isArray(ig.data?.posts) ? ig.data.posts.length : 0} posts`}
                  xp={20}
                />
              </>
            )}
          </View>
        ) : null}

        {/* HIGHLIGHTS — achievements */}
        {segment === "Highlights" ? (
          <View className="mt-4 gap-3">
            {game.state.achievements.length === 0 ? (
              <EmptyState
                kicker="🏆 NO HIGHLIGHTS YET"
                title="EARN YOUR FIRST BADGE"
                subtitle="Complete missions, keep streaks, and log events. Your highlights appear here."
              />
            ) : (
              game.state.achievements.map((a) => (
                <GlassCard key={a.id} className="flex-row items-center gap-3">
                  <Text style={{ fontSize: 24 }}>{a.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text className="text-sm font-bold text-foreground">{a.title}</Text>
                    <Text className="text-xs text-muted mt-0.5">{a.description}</Text>
                  </View>
                </GlassCard>
              ))
            )}
          </View>
        ) : null}
      </ScrollView>

      {/* Add event FAB (All tab) */}
      {segment === "All" ? (
        <>
          <Pressable
            onPress={() => { lightHaptic(); setShowAdd((v) => !v); }}
            style={({ pressed }) => ({
              position: "absolute",
              right: 20,
              bottom: 16,
              width: 56,
              height: 56,
              borderRadius: 28,
              backgroundColor: colors.primary,
              alignItems: "center",
              justifyContent: "center",
              shadowColor: "#000",
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 6,
              transform: [{ scale: pressed ? 0.95 : 1 }],
            })}
          >
            <IconSymbol name={showAdd ? "xmark" : "plus"} size={26} color="#0B0E12" />
          </Pressable>

          {showAdd && (
            <View className="mx-5 mb-3 p-4 rounded-2xl gap-3 bg-surface" style={{ borderWidth: 1, borderColor: colors.primary }}>
              <Text className="text-base font-bold text-foreground">Log a Life Event</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="What happened?"
                placeholderTextColor={colors.muted}
                returnKeyType="done"
                onSubmitEditing={handleAdd}
                className="text-base text-foreground"
                style={{ backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 14, height: 44 }}
              />
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder="Optional note…"
                placeholderTextColor={colors.muted}
                multiline
                className="text-sm text-foreground"
                style={{ backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, minHeight: 60, textAlignVertical: "top" }}
              />
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View className="flex-row gap-2">
                  {CATEGORIES.map((c) => {
                    const selected = category === c.key;
                    return (
                      <Pressable
                        key={c.key}
                        onPress={() => { setCategory(c.key); lightHaptic(); }}
                        style={({ pressed }) => ({
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 4,
                          paddingHorizontal: 10,
                          paddingVertical: 7,
                          borderRadius: 14,
                          backgroundColor: selected ? c.color + "33" : colors.background,
                          borderWidth: 1,
                          borderColor: selected ? c.color : colors.border,
                          transform: [{ scale: pressed ? 0.96 : 1 }],
                        })}
                      >
                        <Text style={{ fontSize: 13 }}>{c.emoji}</Text>
                        <Text className="text-xs font-semibold text-foreground">{c.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>
              <Pressable
                onPress={handleAdd}
                style={({ pressed }) => ({
                  backgroundColor: colors.primary,
                  paddingVertical: 12,
                  borderRadius: 14,
                  alignItems: "center",
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                })}
              >
                <Text className="text-sm font-bold" style={{ color: "#0B0E12" }}>Log Event (+{EVENT_XP[category]} XP)</Text>
              </Pressable>
            </View>
          )}
        </>
      ) : null}

      {toast && (
        <XpToast xp={toast.xp} leveledUp={toast.leveledUp} levelAfter={toast.levelAfter} visible />
      )}
    </ScreenContainer>
  );
}
