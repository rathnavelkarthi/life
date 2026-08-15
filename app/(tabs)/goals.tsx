import React, { useState } from "react";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { HudHeader, lightHaptic, mediumHaptic, successHaptic, XpToast, type XpGainEvent } from "@/components/game/ui";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useGame } from "@/lib/game/store";
import { STAT_BY_KEY, type StatKey } from "@/lib/game/types";

const SUGGESTIONS = [
  "Launch my first product",
  "Earn my first ₹100,000",
  "Learn a new programming language",
  "Run a half marathon",
  "Build a network of 500 contacts",
  "Publish 100 blog posts",
];

export default function GoalsScreen() {
  const colors = useColors();
  const game = useGame();
  const [toast, setToast] = useState<XpGainEvent | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [stat, setStat] = useState<StatKey>("builder");
  const [xp, setXp] = useState("1000");
  const statKeys = Object.keys(STAT_BY_KEY) as StatKey[];

  if (!game.loaded) {
    return (
      <ScreenContainer className="items-center justify-center">
        <Text className="text-muted">Loading quests…</Text>
      </ScreenContainer>
    );
  }

  const active = game.state.goals.filter((g) => g.status === "active");
  const done = game.state.goals.filter((g) => g.status === "completed");
  const totalXpEarned = done.reduce((s, g) => s + g.xp, 0);

  const handleAdd = () => {
    const t = title.trim();
    if (!t) return;
    const n = Math.max(100, Math.min(5000, Number(xp) || 1000));
    game.addGoal({ title: t, note: note.trim() || undefined, stat, xp: n });
    setTitle("");
    setNote("");
    setXp("1000");
    setShowAdd(false);
    mediumHaptic();
  };

  const handleComplete = (id: string) => {
    const result = game.completeGoal(id);
    if (result) {
      successHaptic();
      setToast(result);
    }
  };

  const inputStyle = {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
  };

  return (
    <ScreenContainer>
      <View className="px-5 pt-2 pb-3">
        <Text className="text-[11px] font-bold tracking-[2px] text-muted" style={{ fontFamily: "BarlowCondensed-SemiBold", letterSpacing: 2, textTransform: "uppercase" }}>
          MAIN QUESTS
        </Text>
        <Text className="text-2xl font-extrabold text-foreground" style={{ fontFamily: "SpaceGrotesk-Bold" }}>
          Goals
        </Text>
        <Text className="text-sm text-muted mt-1">
          Big objectives broken into life quests · <Text className="font-bold" style={{ color: colors.primary }}>{totalXpEarned} XP</Text> earned from completed quests
        </Text>
      </View>

      <FlatList
        data={[...active, ...done]}
        keyExtractor={(g) => g.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}
        renderItem={({ item: g }) => {
          const completed = g.status === "completed";
          const s = STAT_BY_KEY[g.stat];
          return (
            <View
              className="rounded-2xl p-4 mb-3"
              style={{
                borderWidth: 1,
                borderColor: completed ? colors.success + "55" : colors.primary + "66",
                borderLeftWidth: 3,
                borderLeftColor: completed ? colors.success : colors.primary,
                opacity: completed ? 0.65 : 1,
              }}
            >
              <View className="flex-row items-start justify-between">
                <View className="flex-1 pr-3">
                  <Text className="text-base font-bold text-foreground" style={completed ? { textDecorationLine: "line-through" } : undefined}>
                    {g.title}
                  </Text>
                  {g.note ? <Text className="text-xs text-muted mt-1 leading-4">{g.note}</Text> : null}
                  <View className="flex-row items-center gap-2 mt-2">
                    <View className="flex-row items-center gap-1 px-2 py-0.5 rounded-full" style={{ backgroundColor: s.color + "22" }}>
                      <Text style={{ fontSize: 11 }}>{s.emoji}</Text>
                      <Text className="text-[11px] font-semibold" style={{ color: s.color }}>{s.label}</Text>
                    </View>
                    <Text className="text-sm font-extrabold" style={{ color: colors.primary }}>+{g.xp} XP</Text>
                  </View>
                </View>
                {completed ? (
                  <View className="flex-row items-center gap-1 px-2 py-1 rounded-full" style={{ backgroundColor: colors.success + "22" }}>
                    <IconSymbol name="checkmark" size={12} color={colors.success} />
                    <Text className="text-[10px] font-bold" style={{ color: colors.success }}>QUEST DONE</Text>
                  </View>
                ) : (
                  <Pressable
                    onPress={() => handleComplete(g.id)}
                    style={({ pressed }) => ({
                      backgroundColor: colors.primary,
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 12,
                      transform: [{ scale: pressed ? 0.97 : 1 }],
                      shadowColor: colors.primary,
                      shadowOpacity: 0.3,
                      shadowRadius: 6,
                      elevation: 4,
                    })}
                  >
                    <Text className="text-[11px] font-bold" style={{ color: "#061016" }}>COMPLETE</Text>
                  </Pressable>
                )}
              </View>
              {!completed && (
                <Pressable
                  onPress={() => {
                    lightHaptic();
                    game.deleteGoal(g.id);
                  }}
                  style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, alignSelf: "flex-end", marginTop: 4 })}
                >
                  <Text className="text-[10px] text-muted">Abandon quest</Text>
                </Pressable>
              )}
            </View>
          );
        }}
        ListEmptyComponent={
          <View className="items-center px-6 py-10 rounded-2xl border border-dashed mt-4" style={{ borderColor: colors.border }}>
            <Text className="text-3xl mb-2">⚔️</Text>
            <Text className="text-sm font-semibold text-foreground text-center mb-1">No quests accepted yet</Text>
            <Text className="text-xs text-muted text-center mb-4">
              What are you trying to become? Add a big goal and the XP will follow.
            </Text>
            <View className="flex-row flex-wrap gap-2 justify-center">
              {SUGGESTIONS.map((sug) => (
                <Pressable
                  key={sug}
                  onPress={() => {
                    setTitle(sug);
                    setShowAdd(true);
                    lightHaptic();
                  }}
                  style={({ pressed }) => ({
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: colors.border,
                    transform: [{ scale: pressed ? 0.95 : 1 }],
                  })}
                >
                  <Text className="text-[11px] text-muted">{sug}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        }
      />

      {/* Add FAB */}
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
        <IconSymbol name={showAdd ? "xmark" : "plus"} size={26} color="#061016" />
      </Pressable>

      {showAdd && (
        <View
          className="mx-5 mb-3 p-4 rounded-2xl gap-3"
          style={{borderWidth: 1, borderColor: colors.primary }}
        >
          <Text className="text-base font-bold text-foreground">New Quest</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Launch my first product"
            placeholderTextColor={colors.muted}
            returnKeyType="done"
            className="text-base text-foreground"
            style={inputStyle}
          />
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Optional: why does this matter? (Director can help)"
            placeholderTextColor={colors.muted}
            multiline
            className="text-sm text-foreground"
            style={{ ...inputStyle, height: 72, paddingVertical: 10 }}
          />
          <View className="flex-row gap-2">
            <TextInput
              value={xp}
              onChangeText={setXp}
              placeholder="XP reward"
              placeholderTextColor={colors.muted}
              keyboardType="number-pad"
              returnKeyType="done"
              className="text-base text-foreground"
              style={{ flex: 1, ...inputStyle }}
            />
          </View>
          <Text className="text-[11px] text-muted">Which stat does this quest train?</Text>
          <View className="flex-row flex-wrap gap-2">
            {statKeys.map((k) => {
              const s = STAT_BY_KEY[k];
              const selected = stat === k;
              return (
                <Pressable
                  key={k}
                  onPress={() => {
                    setStat(k);
                    lightHaptic();
                  }}
                  style={({ pressed }) => ({
                    paddingHorizontal: 10,
                    paddingVertical: 7,
                    borderRadius: 10,
                    backgroundColor: selected ? s.color : colors.background,
                    borderWidth: 1,
                    borderColor: selected ? s.color : colors.border,
                    transform: [{ scale: pressed ? 0.95 : 1 }],
                  })}
                >
                  <Text style={{ fontSize: 12, fontWeight: "600", color: selected ? "#061016" : colors.muted }}>
                    {s.emoji} {s.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            onPress={handleAdd}
            style={({ pressed }) => ({
              backgroundColor: colors.primary,
              paddingVertical: 14,
              borderRadius: 16,
              alignItems: "center",
              transform: [{ scale: pressed ? 0.97 : 1 }],
              shadowColor: colors.primary,
              shadowOpacity: 0.35,
              shadowRadius: 8,
              elevation: 5,
            })}
          >
            <Text className="text-sm font-bold" style={{ color: "#061016" }}>Accept Quest</Text>
          </Pressable>
        </View>
      )}

      {toast && (
        <XpToast xp={toast.xp} leveledUp={toast.leveledUp} levelAfter={toast.levelAfter} visible />
      )}
    </ScreenContainer>
  );
}
