// V10 Missions — "Today's Quests" per the reference mockup:
// segmented Today/Upcoming/Completed tabs, date header with potential XP,
// mission cards with COMPLETE action, custom mission FAB + form.

import React, { useMemo, useState } from "react";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { EmptyState, MissionCard, SegmentTabs } from "@/components/game/hud-v10";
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
import { STAT_BY_KEY, type Mission } from "@/lib/game/types";

type Segment = "Today" | "Upcoming" | "Completed";

export default function MissionsScreen() {
  const colors = useColors();
  const game = useGame();

  const [segment, setSegment] = useState<Segment>("Today");
  const [toast, setToast] = useState<XpGainEvent | null>(null);
  const [toastKey, setToastKey] = useState(0);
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

  const missions = game.state.missions;
  const today = todayString();

  const { todayList, upcomingList, completedList } = useMemo(() => {
    const todayList = missions.filter((m) => m.date === today && m.status === "available");
    const upcomingList = missions.filter((m) => m.date > today && m.status === "available");
    const completedList = missions.filter((m) => m.status === "completed");
    return { todayList, upcomingList, completedList };
  }, [missions, today]);

  const list = segment === "Today" ? todayList : segment === "Upcoming" ? upcomingList : completedList;
  const potential = segment === "Today" ? todayList.reduce((s, m) => s + m.xp, 0) : 0;

  const handleComplete = (id: string) => {
    const result = game.completeMission(id);
    if (result) {
      successHaptic();
      setToast(result);
      setToastKey((k) => k + 1);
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

  const renderMission = ({ item: m }: { item: Mission }) => (
    <MissionCard
      title={m.title}
      xp={m.xp}
      stat={m.stat}
      durationMin={m.durationMin}
      priority={m.xp >= 250 ? "high" : undefined}
      done={m.status === "completed"}
      onPress={m.status === "available" ? () => handleComplete(m.id) : undefined}
    />
  );

  return (
    <ScreenContainer>
      <View className="px-5 pt-2 pb-3">
        <View className="flex-row items-center justify-between">
          <Text className="text-[11px] font-bold tracking-[2px] text-muted uppercase" style={{ fontFamily: "BarlowCondensed-SemiBold" }}>
            {segment === "Today" ? dateLabel.toUpperCase() : segment === "Upcoming" ? "On the horizon" : "Victories"}
          </Text>
          {segment === "Today" ? (
            <Text className="text-sm font-bold" style={{ color: colors.primary, fontFamily: "SpaceGrotesk-Bold" }}>
              Today's Quests
            </Text>
          ) : null}
        </View>
        {segment === "Today" ? (
          <Text className="text-sm text-muted mt-1">
            Today's potential XP: <Text className="font-bold" style={{ color: colors.primary }}>{potential} XP</Text>
          </Text>
        ) : null}
      </View>

      <View className="px-5 pb-2">
        <SegmentTabs tabs={["Today", "Upcoming", "Completed"]} value={segment} onChange={(v) => setSegment(v as Segment)} />
      </View>

      <FlatList
        data={list}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120, gap: 12, paddingTop: 4 }}
        renderItem={renderMission}
        ListEmptyComponent={
          <EmptyState
            kicker={segment === "Today" ? "⚔️ NO QUESTS FOR TODAY" : segment === "Upcoming" ? "📜 NO UPCOMING QUESTS" : "🏆 NO VICTORIES YET"}
            title={segment === "Today" ? "YOUR DAY IS UNWRITTEN" : segment === "Upcoming" ? "YOUR NEXT CHAPTER IS WAITING" : "COMPLETE A MISSION TO EARN YOUR FIRST VICTORY"}
            subtitle={segment === "Today" ? "Plan your day — every mission is XP waiting to be claimed." : segment === "Upcoming" ? "Set goals and the Director will schedule them into quests." : "Nothing earned yet. Your first COMPLETE changes everything."}
          />
        }
      />

      {/* Add custom mission FAB */}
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
          style={{ borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.surface }}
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
        <XpToast key={toastKey} xp={toast.xp} leveledUp={toast.leveledUp} levelAfter={toast.levelAfter} visible />
      )}
    </ScreenContainer>
  );
}
