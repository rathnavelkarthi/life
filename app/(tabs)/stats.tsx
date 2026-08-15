import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { HudHeader, lightHaptic, successHaptic } from "@/components/game/ui";
import { SkillTrees } from "@/components/skill-trees";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useGame } from "@/lib/game/store";
import { levelFromXp, STAT_DEFS } from "@/lib/game/types";

export default function StatsScreen() {
  const colors = useColors();
  const game = useGame();
  const [showSkills, setShowSkills] = React.useState(false);

  if (!game.loaded) {
    return (
      <ScreenContainer className="items-center justify-center">
        <Text className="text-muted">Loading stats…</Text>
      </ScreenContainer>
    );
  }

  const level = levelFromXp(game.state.xp);
  const completed = game.state.missions.filter((m) => m.status === "completed");
  const unlocked = game.state.achievements.filter((a) => a.unlockedAt);
  const locked = game.state.achievements.filter((a) => !a.unlockedAt);

  // Weekly XP: last 7 days
  const weekData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 2);
    const xp = completed
      .filter((m) => m.date === dateStr)
      .reduce((s, m) => s + m.xp, 0);
    return { label, xp, isToday: i === 6 };
  });
  const maxWeek = Math.max(1, ...weekData.map((d) => d.xp));

  const todayTotal = completed
    .filter((m) => m.date === new Date().toISOString().slice(0, 10))
    .reduce((s, m) => s + m.xp, 0);

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
        <Text className="text-[11px] font-bold tracking-[2px] text-muted" style={{ fontFamily: "BarlowCondensed-SemiBold", textTransform: "uppercase", letterSpacing: 2 }}>
          PLAYER STATS
        </Text>
        <Text className="text-2xl font-extrabold text-foreground mb-4" style={{ fontFamily: "SpaceGrotesk-Bold" }}>
          {game.state.profile.name} — Level {level}
        </Text>

        {/* Overview cards */}
        <View className="flex-row gap-3 mb-4">
          <View className="flex-1 rounded-2xl p-4 bg-surface" style={{borderWidth: 1, borderColor: colors.border }}>
            <Text className="text-2xl font-extrabold" style={{ color: colors.primary }}>{todayTotal}</Text>
            <Text className="text-xs text-muted mt-1">XP today</Text>
          </View>
          <View className="flex-1 rounded-2xl p-4 bg-surface" style={{borderWidth: 1, borderColor: colors.border }}>
            <Text className="text-2xl font-extrabold text-foreground">{completed.length}</Text>
            <Text className="text-xs text-muted mt-1">Missions done</Text>
          </View>
          <View className="flex-1 rounded-2xl p-4 bg-surface" style={{borderWidth: 1, borderColor: colors.border }}>
            <Text className="text-2xl font-extrabold" style={{ color: colors.gold }}>{game.streak()}</Text>
            <Text className="text-xs text-muted mt-1">Day streak</Text>
          </View>
        </View>

        {/* Weekly chart */}
        <HudHeader title="Last 7 Days" />
        <View
          className="flex-row items-end justify-between rounded-2xl p-4 gap-2"
          style={{borderWidth: 1, borderColor: colors.border, height: 150 }}
        >
          {weekData.map((d) => (
            <View key={d.label} className="items-center flex-1" style={{ height: "100%", justifyContent: "flex-end" }}>
              <Text className="text-[10px] text-muted mb-1">{d.xp > 0 ? d.xp : ""}</Text>
              <View
                style={{
                  width: "70%",
                  height: Math.max(4, (d.xp / maxWeek) * 80),
                  borderRadius: 4,
                  backgroundColor: d.isToday ? colors.gold : colors.primary + "88",
                }}
              />
              <Text
                className="text-[10px] mt-1 font-semibold"
                style={{ color: d.isToday ? colors.primary : colors.muted }}
              >
                {d.label}
              </Text>
            </View>
          ))}
        </View>

        {/* Achievements */}
        <HudHeader
          title="Achievements"
          right={
            <Text className="text-sm text-muted">
              {unlocked.length}/{game.state.achievements.length}
            </Text>
          }
        />
        <View className="flex-row flex-wrap gap-3">
          {game.state.achievements.map((a) => {
            const isUnlocked = !!a.unlockedAt;
            return (
              <View
                key={a.id}
                className="rounded-2xl p-3 items-center"
                style={{
                  width: "31%",
                  borderWidth: 1,
                  borderColor: isUnlocked ? colors.gold : colors.border,
                  opacity: isUnlocked ? 1 : 0.5,
                }}
              >
                <Text style={{ fontSize: 26 }}>{a.icon}</Text>
                <Text className="text-[11px] font-bold text-foreground text-center mt-1 leading-3">{a.title}</Text>
                <Text className="text-[10px] text-muted text-center mt-0.5 leading-3">{a.description}</Text>
                {!isUnlocked && <IconSymbol name="lock.fill" size={12} color={colors.muted} style={{ marginTop: 2 }} />}
              </View>
            );
          })}
        </View>

        {/* Stat list recap */}
        <HudHeader title="Stat Classes" />
        <View className="rounded-2xl p-4 gap-3 bg-surface" style={{borderWidth: 1, borderColor: colors.border }}>
          {STAT_DEFS.map((s, i) => {
            // Same deterministic stat-XP model as the home HUD so the two
            // screens stay consistent.
            const statXp =
              game.state.missions
                .filter((m) => m.status === "completed" && m.stat === s.key)
                .reduce((sum, m) => sum + m.xp, 0) +
              40 +
              i * 20;
            const statLevel = Math.floor(statXp / 100) + 1;
            const inLevel = statXp % 100;
            return (
              <View key={s.key}>
                <View className="flex-row items-center justify-between">
                  <Text className="text-sm text-foreground">
                    {s.emoji} {s.label}
                  </Text>
                  <Text className="text-xs font-semibold" style={{ color: s.color }}>
                    Lv {statLevel}
                  </Text>
                </View>
                <View className="h-1.5 rounded-full overflow-hidden mt-1" style={{ backgroundColor: colors.border }}>
                  <View
                    className="h-1.5 rounded-full"
                    style={{ width: `${(inLevel / 100) * 100}%`, backgroundColor: s.color }}
                  />
                </View>
              </View>
            );
          })}
        </View>

        {/* Skill Trees */}
        <HudHeader
          title="Skill Trees"
          right={
            <Text className="text-sm font-semibold" style={{ color: colors.gold }}>
              {Object.keys(game.state.skills ?? {}).length}/12 unlocked
            </Text>
          }
        />
        {showSkills ? (
          <SkillTrees root={false} />
        ) : (
          <Pressable
            onPress={() => {
              lightHaptic();
              setShowSkills(true);
            }}
            style={({ pressed }) => ({
              borderRadius: 24,
              borderWidth: 1,
              borderColor: colors.primary,
              backgroundColor: colors.surface,
              padding: 16,
              transform: [{ scale: pressed ? 0.98 : 1 }],
            })}
          >
            <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: 16, color: colors.foreground }}>
              🧭 Choose your Builder specialization
            </Text>
            <Text style={{ fontFamily: "SpaceGrotesk-Regular", fontSize: 13, color: colors.muted, marginTop: 4, lineHeight: 18 }}>
              Branch into Full-Stack Engineer, AI Engineer, or Systems Architect — unlock perks like XP multipliers, gold boosts, and deep-work sprint bonuses.
            </Text>
            <Text style={{ fontFamily: "SpaceGrotesk-Medium", fontSize: 13, color: colors.primary, marginTop: 10 }}>Open Skill Trees →</Text>
          </Pressable>
        )}

        {/* Reset */}
        <View className="mt-6 items-center">
          <Pressable
            onPress={() => {
              lightHaptic();
              if (game.completedCount() === 0 && game.state.events.length === 0) {
                game.clearAll();
                return;
              }
              successHaptic();
              game.clearAll();
            }}
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              paddingVertical: 10,
              paddingHorizontal: 16,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.error,
              transform: [{ scale: pressed ? 0.97 : 1 }],
            })}
          >
            <IconSymbol name="arrow.clockwise" size={14} color={colors.error} />
            <Text className="text-xs font-semibold" style={{ color: colors.error }}>
              New Game (reset all data)
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
