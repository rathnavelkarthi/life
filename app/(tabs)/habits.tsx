import React, { useState } from "react";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { HudHeader, lightHaptic, mediumHaptic, XpToast, type XpGainEvent } from "@/components/game/ui";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useGame } from "@/lib/game/store";
import { habitStreak, STAT_BY_KEY, type StatKey } from "@/lib/game/types";

export default function HabitsScreen() {
  const colors = useColors();
  const game = useGame();
  const [toast, setToast] = useState<XpGainEvent | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState("");
  const [stat, setStat] = useState<StatKey>("health");
  const statKeys = Object.keys(STAT_BY_KEY) as StatKey[];

  if (!game.loaded) {
    return (
      <ScreenContainer className="items-center justify-center">
        <Text className="text-muted">Loading habits…</Text>
      </ScreenContainer>
    );
  }

  const today = new Date().toISOString().slice(0, 10);
  const habits = game.state.habits;
  const totalStreak = habits.reduce((s, h) => s + habitStreak(h.checkIns), 0);
  const checkedToday = habits.filter((h) => h.checkIns.includes(today)).length;

  const handleCheckIn = (id: string) => {
    const result = game.checkInHabit(id);
    if (result) {
      lightHaptic();
      if (!result.alreadyChecked) {
        setToast({ xp: result.xp, leveledUp: result.leveledUp, levelAfter: result.levelAfter });
      }
    }
  };

  const handleAdd = () => {
    const t = title.trim();
    if (!t) return;
    game.addHabit({ title: t, stat, xp: 25 });
    setTitle("");
    setShowAdd(false);
    mediumHaptic();
  };

  return (
    <ScreenContainer>
      {/* Header */}
      <View className="px-5 pt-2 pb-3">
        <Text className="text-[11px] font-bold tracking-[2px] text-muted" style={{ fontFamily: "BarlowCondensed-SemiBold", letterSpacing: 2, textTransform: "uppercase" }}>
          DAILY RITUALS
        </Text>
        <Text className="text-2xl font-extrabold text-foreground" style={{ fontFamily: "SpaceGrotesk-Bold" }}>
          Habits
        </Text>
        <View className="flex-row items-center gap-2 mt-1">
          <Text className="text-sm text-muted">
            🔥 Total streak: <Text className="font-bold" style={{ color: colors.gold }}>{totalStreak}</Text>
          </Text>
          <Text className="text-sm text-muted">·</Text>
          <Text className="text-sm text-muted">
            Today: <Text className="font-bold text-foreground">{checkedToday}/{habits.length}</Text>
          </Text>
        </View>
      </View>

      <FlatList
        data={habits}
        keyExtractor={(h) => h.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}
        renderItem={({ item: h }) => {
          const checked = h.checkIns.includes(today);
          const streak = habitStreak(h.checkIns);
          const s = STAT_BY_KEY[h.stat];
          return (
            <View className="rounded-2xl p-4 mb-3 bg-surface" style={{borderWidth: 1, borderColor: checked ? colors.gold + "88" : colors.border }}>
              <View className="flex-row items-center justify-between">
                <View className="flex-1 pr-3">
                  <Text className="text-base font-bold text-foreground">{h.title}</Text>
                  <View className="flex-row items-center gap-2 mt-1.5">
                    <View className="flex-row items-center gap-1 px-2 py-0.5 rounded-full" style={{ backgroundColor: s.color + "22" }}>
                      <Text style={{ fontSize: 11 }}>{s.emoji}</Text>
                      <Text className="text-[11px] font-semibold" style={{ color: s.color }}>{s.label}</Text>
                    </View>
                    <Text className="text-[11px] text-muted">+{h.xp} XP per check-in</Text>
                  </View>
                </View>
                <View className="items-end gap-1.5">
                  <Text className="text-xs font-bold" style={{ color: colors.gold }}>🔥 {streak}</Text>
                  {checked ? (
                    <View className="flex-row items-center gap-1 px-2 py-1 rounded-full" style={{ backgroundColor: colors.primary + "22" }}>
                      <IconSymbol name="checkmark" size={12} color={colors.primary} />
                      <Text className="text-[10px] font-bold" style={{ color: colors.primary }}>DONE</Text>
                    </View>
                  ) : (
                    <Pressable
                      onPress={() => handleCheckIn(h.id)}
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
                      <Text className="text-[11px] font-bold" style={{ color: "#061016" }}>CHECK IN</Text>
                    </Pressable>
                  )}
                </View>
              </View>
              <Pressable
                onPress={() => {
                  lightHaptic();
                  game.deleteHabit(h.id);
                }}
                style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, alignSelf: "flex-end", marginTop: 6 })}
              >
                <Text className="text-[10px] text-muted">Delete habit</Text>
              </Pressable>
            </View>
          );
        }}
        ListEmptyComponent={
          <View className="items-center px-6 py-10 rounded-2xl border border-dashed mt-4" style={{ borderColor: colors.border }}>
            <Text className="text-3xl mb-2">🔥</Text>
            <Text className="text-sm font-semibold text-foreground text-center mb-1">No habits yet</Text>
            <Text className="text-xs text-muted text-center">
              Add daily rituals like "8h sleep" or "no junk food". Every check-in earns XP and grows your streak.
            </Text>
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
          <Text className="text-base font-bold text-foreground">New Habit</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Sleep 8 hours, no junk food, drink water"
            placeholderTextColor={colors.muted}
            returnKeyType="done"
            onSubmitEditing={handleAdd}
            className="text-base text-foreground"
            style={{
              backgroundColor: colors.background,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 14,
              paddingHorizontal: 14,
              height: 46,
            }}
          />
          <Text className="text-[11px] text-muted">Which stat does this feed?</Text>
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
                  <Text style={{ fontSize: 12, fontWeight: "600", color: selected ? "#0B0E12" : colors.muted }}>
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
            <Text className="text-sm font-bold" style={{ color: "#061016" }}>Start Habit</Text>
          </Pressable>
        </View>
      )}

      {toast && (
        <XpToast xp={toast.xp} leveledUp={toast.leveledUp} levelAfter={toast.levelAfter} visible />
      )}
    </ScreenContainer>
  );
}
