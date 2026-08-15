import React, { useState } from "react";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import {
  lightHaptic,
  mediumHaptic,
  successHaptic,
  XpToast,
  type XpGainEvent,
} from "@/components/game/ui";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useGame, todayString } from "@/lib/game/store";
import { STAT_BY_KEY } from "@/lib/game/types";

export default function MissionsScreen() {
  const colors = useColors();
  const game = useGame();
  const [toast, setToast] = useState<XpGainEvent | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [customTitle, setCustomTitle] = useState("");
  const [customXp, setCustomXp] = useState("100");
  const [customStat, setCustomStat] = useState<keyof typeof STAT_BY_KEY>("builder");
  const statKeys = Object.keys(STAT_BY_KEY) as (keyof typeof STAT_BY_KEY)[];

  if (!game.loaded) {
    return (
      <ScreenContainer className="items-center justify-center">
        <Text className="text-muted">Loading missions…</Text>
      </ScreenContainer>
    );
  }

  const missions = game.todayMissions();
  const available = missions.filter((m) => m.status === "available");
  const completed = missions.filter((m) => m.status === "completed");
  const potential = missions.filter((m) => m.status === "available").reduce((s, m) => s + m.xp, 0);

  const handleComplete = (id: string) => {
    const result = game.completeMission(id);
    if (result) {
      successHaptic();
      setToast(result);
    }
  };

  const handleAddCustom = () => {
    const title = customTitle.trim();
    if (!title) return;
    const xp = Math.max(10, Math.min(1000, Number(customXp) || 100));
    game.addMission({
      title,
      xp,
      stat: customStat,
      durationMin: 30,
    });
    setCustomTitle("");
    setCustomXp("100");
    setShowAdd(false);
    mediumHaptic();
  };

  const now = new Date();
  const dateLabel = now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <ScreenContainer>
      <View className="px-5 pt-2 pb-3">
        <Text className="text-[11px] font-bold tracking-[2px] text-muted">MISSION AVAILABLE</Text>
        <Text className="text-2xl font-extrabold text-foreground">{dateLabel}</Text>
        <Text className="text-sm text-muted mt-1">
          Today's potential XP: <Text className="font-bold" style={{ color: colors.primary }}>{potential} XP</Text>
        </Text>
      </View>

      <FlatList
        data={[...available, ...completed]}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, gap: 10 }}
        renderItem={({ item: m }) => {
          const done = m.status === "completed";
          const stat = STAT_BY_KEY[m.stat];
          return (
            <View
              className="rounded-2xl p-4 bg-surface"
              style={{
                borderWidth: 1,
                borderColor: done ? colors.success + "55" : colors.border,
                opacity: done ? 0.6 : 1,
              }}
            >
              <View className="flex-row items-start justify-between">
                <View className="flex-1 pr-3">
                  <Text
                    className="text-base font-bold text-foreground"
                    style={done ? { textDecorationLine: "line-through" } : undefined}
                  >
                    {m.title}
                  </Text>
                  <View className="flex-row items-center gap-2 mt-1.5">
                    <View className="flex-row items-center gap-1 px-2 py-0.5 rounded-full" style={{ backgroundColor: stat.color + "22" }}>
                      <Text style={{ fontSize: 11 }}>{stat.emoji}</Text>
                      <Text className="text-[11px] font-semibold" style={{ color: stat.color }}>{stat.label}</Text>
                    </View>
                    <Text className="text-[11px] text-muted">
                      {m.durationMin ? `${m.durationMin} min` : "habit"}
                    </Text>
                  </View>
                </View>
                <View className="items-end gap-1">
                  <Text className="text-sm font-extrabold" style={{ color: colors.primary }}>
                    +{m.xp} XP
                  </Text>
                  {done ? (
                    <View className="flex-row items-center gap-1 px-2 py-1 rounded-full" style={{ backgroundColor: colors.success + "22" }}>
                      <IconSymbol name="checkmark" size={12} color={colors.success} />
                      <Text className="text-[10px] font-bold" style={{ color: colors.success }}>DONE</Text>
                    </View>
                  ) : (
                    <Pressable
                      onPress={() => handleComplete(m.id)}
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
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <Text className="text-center text-muted mt-10">No missions today. Ask the AI Director for a briefing.</Text>
        }
      />

      {/* Add custom mission */}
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
          <Text className="text-base font-bold text-foreground">New Custom Mission</Text>
          <TextInput
            value={customTitle}
            onChangeText={setCustomTitle}
            placeholder="e.g. Finish client report"
            placeholderTextColor={colors.muted}
            returnKeyType="done"
            onSubmitEditing={handleAddCustom}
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
          <View className="flex-row gap-2">
            <TextInput
              value={customXp}
              onChangeText={setCustomXp}
              placeholder="XP"
              placeholderTextColor={colors.muted}
              keyboardType="number-pad"
              returnKeyType="done"
              className="text-base text-foreground"
              style={{
                flex: 1,
                backgroundColor: colors.background,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 14,
                paddingHorizontal: 14,
                height: 46,
              }}
            />
            {statKeys.map((k) => {
              const s = STAT_BY_KEY[k];
              const selected = customStat === k;
              return (
                <Pressable
                  key={k}
                  onPress={() => {
                    setCustomStat(k);
                    lightHaptic();
                  }}
                  style={({ pressed }) => ({
                    paddingHorizontal: 8,
                    paddingVertical: 8,
                    borderRadius: 10,
                    backgroundColor: selected ? s.color : colors.background,
                    borderWidth: 1,
                    borderColor: selected ? s.color : colors.border,
                    transform: [{ scale: pressed ? 0.95 : 1 }],
                  })}
                >
                  <Text style={{ fontSize: 14 }}>{s.emoji}</Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            onPress={handleAddCustom}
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
            <Text className="text-sm font-bold" style={{ color: "#061016" }}>Add Mission</Text>
          </Pressable>
        </View>
      )}

      {toast && (
        <XpToast xp={toast.xp} leveledUp={toast.leveledUp} levelAfter={toast.levelAfter} visible />
      )}
    </ScreenContainer>
  );
}
