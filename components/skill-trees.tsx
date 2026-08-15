import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";

import { HudCard, HudHeader, XpToast } from "@/components/game/ui";
import { useColors } from "@/hooks/use-colors";
import { useGame } from "@/lib/game/store";
import {
  canUnlockNode,
  levelFromXp,
  nodesForTree,
  perkMultipliers,
  SKILL_TREES,
  type SkillNodeDef,
  type SkillTreeId,
} from "@/lib/game/types";
import { ScreenContainer } from "@/components/screen-container";

function perkDescription(def: SkillNodeDef): string {
  switch (def.kind) {
    case "xp-boost":
      return `+${Math.round(def.value * 100)}% XP on Builder missions`;
    case "gold-boost":
      return `+${def.value} gold per 25 XP earned`;
    case "sprint-bonus":
      return `+${Math.round(def.value * 100)}% XP on missions 60+ min`;
    case "stat-boost":
      return `+${def.value} to displayed Builder level`;
    case "mission-xp":
      return `+${Math.round(def.value * 100)}% XP on ALL missions`;
  }
}

export function SkillTrees({ root = true }: { root?: boolean }) {
  const colors = useColors();
  const game = useGame();
  const { state } = game;
  const unlocked = state.skills ?? {};
  const { builderPct, sprintPct, bonusGoldPer25, statBoost } = perkMultipliers(unlocked);
  const overallLevel = levelFromXp(state.xp);

  const [toast, setToast] = useState<{ xp: number; leveledUp: boolean; levelAfter: number } | null>(null);

  const unlock = (node: SkillNodeDef) => {
    const ok = game.unlockSkillNode(node.id);
    if (ok) {
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setToast({ xp: 0, leveledUp: false, levelAfter: overallLevel });
      setTimeout(() => setToast(null), 2200);
    } else if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    }
  };

  const activePerks = [
    builderPct > 0 && { label: "⚡ Builder XP", value: `+${Math.round(builderPct * 100)}%` },
    sprintPct > 0 && { label: "🔥 Sprint XP", value: `+${Math.round(sprintPct * 100)}% (60min+)` },
    bonusGoldPer25 > 0 && { label: "🪙 Gold Rate", value: `+${bonusGoldPer25}/25 XP` },
    statBoost > 0 && { label: "📈 Builder Lv", value: `+${statBoost}` },
  ].filter(Boolean) as { label: string; value: string }[];

  const content = (
    <View style={{ position: "relative", flex: 1 }}>
        <XpToast
          visible={toast !== null}
          xp={toast?.xp ?? 0}
          leveledUp={toast?.leveledUp ?? false}
          levelAfter={toast?.levelAfter ?? 0}
          onComplete={() => setToast(null)}
        />
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          {/* Header */}
          <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
            <View>
              <Text style={{ fontFamily: "BarlowCondensed-SemiBold", fontSize: 28, letterSpacing: 2, textTransform: "uppercase", color: "#fff" }}>
                Skill Trees
              </Text>
              <Text style={{ fontFamily: "BarlowCondensed-Regular", fontSize: 15, letterSpacing: 1.5, color: colors.muted, textTransform: "uppercase" }}>
                Builder branch specialization
              </Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: 15, color: colors.gold }}>🪙 {state.gold} gold</Text>
              <Text style={{ fontFamily: "SpaceGrotesk-Medium", fontSize: 12, color: colors.muted, marginTop: 2 }}>Builder Lv {overallLevel}</Text>
            </View>
          </View>

          {/* Active perks banner */}
          {activePerks.length > 0 && (
            <HudCard className="mt-5" style={{ backgroundColor: "rgba(45,212,191,0.06)" }}>
              <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: 13, letterSpacing: 1, textTransform: "uppercase", color: colors.primary }}>
                Active Perks
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
                {activePerks.map((p) => (
                  <View
                    key={p.label}
                    className="rounded-full px-3 py-1.5"
                    style={{ backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.primary }}
                  >
                    <Text style={{ fontSize: 12, fontFamily: "SpaceGrotesk-Medium", color: colors.foreground }}>
                      {p.label} <Text style={{ color: colors.primary }}>{p.value}</Text>
                    </Text>
                  </View>
                ))}
              </View>
            </HudCard>
          )}

          {/* Tree branches */}
          {SKILL_TREES.map((tree) => {
            const nodes = nodesForTree(tree.id);
            return (
              <View key={tree.id}>
                <HudHeader title={`${tree.emoji} ${tree.label}`} />
                <Text style={{ fontFamily: "SpaceGrotesk-Regular", fontSize: 13, color: colors.muted, marginTop: -8, marginBottom: 12, lineHeight: 18 }}>
                  {tree.tagline}
                </Text>
                <View style={{ gap: 12 }}>
                  {nodes.map((node, idx) => {
                    const isUnlocked = !!unlocked[node.id];
                    const can = canUnlockNode(node, unlocked, overallLevel, state.gold);
                    const prereqOpen = !isUnlocked && !can && node.requires.every((r) => unlocked[r]);
                    return (
                      <HudCard key={node.id} style={{ padding: 14 }}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                          <View
                            style={{
                              width: 34,
                              height: 34,
                              borderRadius: 17,
                              alignItems: "center",
                              justifyContent: "center",
                              backgroundColor: isUnlocked ? tree.color + "33" : colors.surface2,
                              borderWidth: 1.5,
                              borderColor: isUnlocked ? tree.color : colors.border,
                            }}
                          >
                            <Text style={{ fontSize: 16 }}>{isUnlocked ? "✓" : `${idx + 1}`}</Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: 15, color: isUnlocked ? tree.color : colors.foreground, lineHeight: 20 }}>
                              {node.label}
                            </Text>
                            <Text style={{ fontFamily: "SpaceGrotesk-Regular", fontSize: 12, color: colors.muted, marginTop: 2, lineHeight: 17 }}>
                              {perkDescription(node)}
                            </Text>
                          </View>
                          {isUnlocked ? (
                            <View className="rounded-full px-3 py-1" style={{ backgroundColor: tree.color + "22" }}>
                              <Text style={{ fontSize: 11, fontFamily: "SpaceGrotesk-Bold", color: tree.color }}>UNLOCKED</Text>
                            </View>
                          ) : (
                            <Pressable
                              onPress={() => unlock(node)}
                              disabled={!can}
                              style={({ pressed }) => ({
                                alignSelf: "flex-start",
                                paddingHorizontal: 14,
                                height: 32,
                                borderRadius: 16,
                                alignItems: "center",
                                justifyContent: "center",
                                backgroundColor: can ? colors.primary : colors.surface2,
                                opacity: can ? 1 : 0.6,
                                transform: [{ scale: pressed ? 0.97 : 1 }],
                              })}
                            >
                              <Text
                                style={{
                                  fontSize: 11,
                                  fontFamily: "SpaceGrotesk-Bold",
                                  color: can ? "#061016" : colors.muted,
                                }}
                              >
                                {can ? `🪙 ${node.goldCost}` : prereqOpen ? "Req Lv " + node.builderLevelReq : "🔒 " + node.requires[0]?.replace("fs-", "").replace("ai-", "").replace("sa-", "")}
                              </Text>
                            </Pressable>
                          )}
                        </View>
                        {!can && !isUnlocked && (
                          <Text style={{ fontFamily: "SpaceGrotesk-Regular", fontSize: 11, color: colors.muted, marginTop: 8 }}>
                            {prereqOpen
                              ? `Requires Builder Lv ${node.builderLevelReq} and 🪙 ${node.goldCost}`
                              : `Unlock the previous node first (${node.requires.length} prerequisite)`}
                          </Text>
                        )}
                      </HudCard>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </ScrollView>
      </View>
  );
  if (root) return <ScreenContainer>{content}</ScreenContainer>;
  return content;
}

export { SKILL_TREES as SKILL_TREE_DEFS };
export type { SkillTreeId };
