import React, { useMemo, useState } from "react";
import { FlatList, Pressable, ScrollView, Text, TextInput, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { lightHaptic, mediumHaptic, successHaptic, XpToast, type XpGainEvent } from "@/components/game/ui";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useGame, todayString, type EventCategory } from "@/lib/game/store";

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

export default function TimelineScreen() {
  const colors = useColors();
  const game = useGame();
  const [year, setYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth()); // 0-11
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [category, setCategory] = useState<EventCategory>("project");
  const [toast, setToast] = useState<XpGainEvent | null>(null);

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
        <Text className="text-muted">Loading your timeline…</Text>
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

  const catDef = CATEGORIES.find((c) => c.key === category)!;

  return (
    <ScreenContainer>
      <View className="px-5 pt-2 pb-2">
        <Text className="text-[11px] font-bold tracking-[2px] text-muted">LIFE TIMELINE</Text>
        <Text className="text-2xl font-extrabold text-foreground">{game.state.profile.name}'s Story</Text>
      </View>

      {/* Year scroller */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 6 }}>
        {years.map((y) => (
          <Pressable
            key={y}
            onPress={() => {
              setYear(y);
              lightHaptic();
            }}
            style={({ pressed }) => ({
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 20,
              marginRight: 8,
              backgroundColor: y === year ? colors.primary : colors.surface,
              borderWidth: 1,
              borderColor: y === year ? colors.primary : colors.border,
              transform: [{ scale: pressed ? 0.96 : 1 }],
            })}
          >
            <Text className={`text-sm font-bold ${y === year ? "" : "text-foreground"}`} style={y === year ? { color: "#0B0E12" } : undefined}>
              {y}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Month scroller */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 4 }}>
        {months.map((m, i) => (
          <Pressable
            key={m}
            onPress={() => {
              setSelectedMonth(i);
              lightHaptic();
            }}
            style={({ pressed }) => ({
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 16,
              marginRight: 6,
              backgroundColor: i === selectedMonth ? colors.magenta + "33" : "transparent",
              borderWidth: 1,
              borderColor: i === selectedMonth ? colors.magenta : "transparent",
              transform: [{ scale: pressed ? 0.96 : 1 }],
            })}
          >
            <Text
              className="text-sm font-semibold"
              style={{ color: i === selectedMonth ? colors.magenta : colors.muted }}
            >
              {m}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <FlatList
        data={monthEvents}
        keyExtractor={(e) => e.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120 }}
        renderItem={({ item }) => {
          const c = CATEGORIES.find((x) => x.key === item.category) ?? CATEGORIES[0];
          return (
            <View className="flex-row gap-3 mb-3">
              <View
                className="items-center"
                style={{ width: 36, paddingTop: 2 }}
              >
                <Text style={{ fontSize: 20 }}>{c.emoji}</Text>
                <View
                  className="flex-1 mt-1 rounded-full"
                  style={{ width: 2, backgroundColor: colors.border }}
                />
              </View>
              <View
                className="flex-1 rounded-2xl p-3 bg-surface"
                style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}
              >
                <View className="flex-row items-center justify-between">
                  <Text className="text-sm font-bold text-foreground flex-1 pr-2">{item.title}</Text>
                  <Text className="text-[10px] text-muted">{item.date.slice(5)}</Text>
                </View>
                {item.note ? <Text className="text-xs text-muted mt-1 leading-4">{item.note}</Text> : null}
                <View className="flex-row items-center justify-between mt-2">
                  <View className="px-2 py-0.5 rounded-full" style={{ backgroundColor: c.color + "22" }}>
                    <Text className="text-[10px] font-semibold" style={{ color: c.color }}>{c.label}</Text>
                  </View>
                  <Pressable
                    onPress={() => game.deleteEvent(item.id)}
                    style={({ pressed }) => ({ opacity: pressed ? 0.5 : 0.7, padding: 2 })}
                  >
                    <IconSymbol name="trash" size={14} color={colors.muted} />
                  </Pressable>
                </View>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View className="items-center mt-16 gap-3 px-8">
            <Text style={{ fontSize: 48 }}>🗺️</Text>
            <Text className="text-base font-semibold text-foreground text-center">
              Your story starts here
            </Text>
            <Text className="text-sm text-muted text-center">
              Log projects, money earned, skills, places, decisions, and more. Your timeline becomes your life map.
            </Text>
          </View>
        }
      />

      {/* Add event */}
      <Pressable
        onPress={() => {
          lightHaptic();
          setShowAdd((v) => !v);
        }}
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
        <View
          className="mx-5 mb-3 p-4 rounded-2xl gap-3 bg-surface"
          style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary }}
        >
          <Text className="text-base font-bold text-foreground">Log a Life Event</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="What happened?"
            placeholderTextColor={colors.muted}
            returnKeyType="done"
            onSubmitEditing={handleAdd}
            className="text-base text-foreground"
            style={{
              backgroundColor: colors.background,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 12,
              paddingHorizontal: 14,
              height: 44,
            }}
          />
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Optional note…"
            placeholderTextColor={colors.muted}
            multiline
            className="text-sm text-foreground"
            style={{
              backgroundColor: colors.background,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 12,
              paddingHorizontal: 14,
              paddingVertical: 10,
              minHeight: 60,
              textAlignVertical: "top",
            }}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-row gap-2">
              {CATEGORIES.map((c) => {
                const selected = category === c.key;
                return (
                  <Pressable
                    key={c.key}
                    onPress={() => {
                      setCategory(c.key);
                      lightHaptic();
                    }}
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

      {toast && (
        <XpToast xp={toast.xp} leveledUp={toast.leveledUp} levelAfter={toast.levelAfter} visible />
      )}
    </ScreenContainer>
  );
}
