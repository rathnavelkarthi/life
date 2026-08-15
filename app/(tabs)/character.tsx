// V10 Character — "Your Profile" per the reference mockup:
// photo avatar header, level + class, XP bar, count row (Level / Achievements /
// Gold / Skill Points), core stat bars with +perk indicators, skill trees entry.

import React from "react";
import { ScrollView, Text, View } from "react-native";

import { AvatarView } from "@/components/avatar-view";
import { ScreenContainer } from "@/components/screen-container";
import { GlassCard, SectionLabel, XpBarV10 } from "@/components/game/hud-v10";
import { SkillTrees } from "@/components/skill-trees";
import { useColors } from "@/hooks/use-colors";
import { useGame } from "@/lib/game/store";
import { perkMultipliers, statXpFor, STAT_DEFS } from "@/lib/game/types";

export default function CharacterScreen() {
  const colors = useColors();
  const game = useGame();

  if (!game.loaded) {
    return (
      <ScreenContainer className="items-center justify-center">
        <Text className="text-muted">Loading character…</Text>
      </ScreenContainer>
    );
  }

  const state = game.state;
  const profile = state.profile;
  const level = game.level;
  const xpInfo = {
    current: (() => {
      let total = 0;
      for (let n = 1; n < level; n++) total += xpForNextLevelLocal(n);
      return state.xp - total;
    })(),
    next: xpForNextLevelLocal(level),
  };
  const unlockedCount = Object.keys(state.skills ?? {}).length;
  const achievements = state.achievements.filter((a) => !!a.unlockedAt).length;
  const perks = perkMultipliers(state.skills ?? {});

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View className="items-center px-5 pt-4 pb-2">
          <AvatarView avatar={profile.avatar} size={88} />
          <Text className="text-2xl font-bold text-foreground mt-3" style={{ fontFamily: "SpaceGrotesk-Bold", letterSpacing: 0.5 }}>
            {profile.name.toUpperCase()}
          </Text>
          <View className="flex-row items-center gap-2 mt-1">
            <Text className="text-sm font-bold" style={{ color: colors.primary }}>LEVEL {level}</Text>
            <Text className="text-xs px-2 py-0.5 rounded-full" style={{ color: colors.muted, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
              {profile.className.toUpperCase()}
            </Text>
          </View>
          <View className="w-full mt-3">
            <XpBarV10 xp={state.xp} levelPrefix="LV" />
          </View>
        </View>

        {/* Count row */}
        <View className="flex-row px-5 pt-2" style={{ gap: 10 }}>
          {[
            { value: String(level), label: "LEVEL" },
            { value: String(achievements), label: "ACHIEVEMENTS" },
            { value: String(state.gold ?? 0), label: "GOLD" },
            { value: String(unlockedCount), label: "SKILL POINTS" },
          ].map((c) => (
            <GlassCard key={c.label} className="flex-1 items-center py-3">
              <Text className="text-lg font-bold text-foreground" style={{ fontFamily: "SpaceGrotesk-Bold" }}>{c.value}</Text>
              <Text className="text-[9px] font-bold mt-0.5" style={{ color: colors.muted, letterSpacing: 1 }}>{c.label}</Text>
            </GlassCard>
          ))}
        </View>

        {/* Core stats */}
        <View className="px-5 pt-5">
          <SectionLabel text="CORE STATS" />
        </View>
        <View className="px-5 pt-2" style={{ gap: 10 }}>
          {STAT_DEFS.map((def, i) => {
            const rawXp = statXpFor(state, def.key, 40 + i * 20);
            const rawLevel = Math.floor(rawXp / 100) + 1;
            const boost = perks.statBoost[def.key] ?? 0;
            const total = rawLevel + boost;
            const inLevel = rawXp % 100;
            return (
              <GlassCard key={def.key} className="p-3">
                <View className="flex-row items-center gap-2 mb-2">
                  <Text style={{ fontSize: 16 }}>{def.emoji}</Text>
                  <Text className="text-sm font-bold text-foreground flex-1">{def.label}</Text>
                  <Text className="text-sm font-bold" style={{ color: def.color }}>Lv {total}</Text>
                  {boost > 0 ? <Text className="text-xs font-bold" style={{ color: colors.success }}>+{boost}</Text> : null}
                </View>
                <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.background, overflow: "hidden" }}>
                  <View style={{ width: `${inLevel}%`, height: "100%", backgroundColor: def.color, borderRadius: 3 }} />
                </View>
              </GlassCard>
            );
          })}
        </View>

        {/* Skill trees */}
        <View className="px-5 pt-6">
          <SkillTrees />
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

function xpForNextLevelLocal(level: number): number {
  return Math.round(300 + level * level * 45);
}
