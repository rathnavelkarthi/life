import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { HudHeader, lightHaptic, mediumHaptic } from "@/components/game/ui";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useGame } from "@/lib/game/store";
import { trpc } from "@/lib/trpc";
import { useThemeContext } from "@/lib/theme-provider";

import { AvatarView, RATHNAVEL_AVATAR } from "@/components/avatar-view";

const AVATARS = ["🦸", "🥷", "🧙", "🧝", "👩‍🚀", "🤴", "👸", "🦊", "🐉", "🧑‍🎤", "🧑‍🔬"];
const CLASSES = ["Nomad", "Builder", "Hustler", "Scholar", "Creator", "Rogue", "Paladin", "Ranger"];

export default function SettingsScreen() {
  const colors = useColors();
  const router = useRouter();
  const game = useGame();
  const [name, setName] = useState(game.state.profile.name);
  const [nameApplied, setNameApplied] = useState(true);

  // NOTE: no early `!game.loaded` return here — adding hooks after a
  // conditional return breaks React's hook-order rules on web SSR/hydration
  // (see director.tsx for the same pattern). DEFAULT_STATE always exists.
  const theme = useThemeContext();

  // Digital Twin connection statuses (must run before the loaded guard to keep
  // hook order stable across renders).
  const ghQuery = trpc.integrations.github.useQuery(undefined, { retry: 0 });
  const gmailQuery = trpc.integrations.gmail.useQuery(undefined, { retry: 0 });
  const igQuery = trpc.integrations.instagram.useQuery(undefined, { retry: 0 });

  const { profile } = game.state;

  const connections = [
    {
      name: "GitHub",
      icon: "bolt.fill" as const,
      color: colors.success,
      detail: ghQuery.data?.kind === "ok" ? `${ghQuery.data.repos.length} repos · live` : "Unavailable",
      status: ghQuery.data?.kind === "ok" ? "connected" : ghQuery.isError ? "error" : "loading",
      meta: ghQuery.data?.kind === "ok" ? `rathnavelkarthi` : undefined,
    },
    {
      name: "Gmail",
      icon: "envelope.fill" as const,
      color: colors.warning,
      detail: gmailQuery.data ? `${gmailQuery.data.messages.length} messages · snapshot` : "Unavailable",
      status: gmailQuery.data ? "connected" : gmailQuery.isError ? "error" : "loading",
      meta: gmailQuery.data?.accountEmail,
    },
    {
      name: "Instagram",
      icon: "camera.fill" as const,
      color: "#E8695B",
      detail: igQuery.data ? `${igQuery.data.postCount} posts · ${igQuery.data.followers} followers · snapshot` : "Unavailable",
      status: igQuery.data ? "connected" : igQuery.isError ? "error" : "loading",
      meta: igQuery.data?.username,
    },
  ] as const;

  return (
    <ScreenContainer edges={["top", "left", "right", "bottom"]}>
      <View className="flex-row items-center gap-3 px-5 pt-1 pb-3">
        <Pressable
          onPress={() => {
            lightHaptic();
            router.back();
          }}
          style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, padding: 2 })}
        >
          <IconSymbol name="chevron.left" size={24} color={colors.foreground} />
        </Pressable>
        <Text className="text-xl font-extrabold text-foreground" style={{ fontFamily: "SpaceGrotesk-Bold" }}>Character Settings</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* Theme toggle */}
        <View className="rounded-2xl p-4 mb-5 flex-row items-center justify-between bg-surface" style={{borderWidth: 1, borderColor: colors.border }}>
          <View className="flex-row items-center gap-3">
            <IconSymbol name={theme.colorScheme === "dark" ? "moon.fill" : "sun.max.fill"} size={20} color={colors.primary} />
            <Text className="text-sm font-semibold text-foreground">Dark Mode</Text>
          </View>
          <Pressable
            onPress={() => {
              mediumHaptic();
              const { colorScheme, setColorScheme } = theme;
              setColorScheme(colorScheme === "dark" ? "light" : "dark");
            }}
            style={({ pressed }) => ({
              width: 52,
              height: 30,
              borderRadius: 15,
              backgroundColor: colors.primary,
              alignItems: theme.colorScheme === "dark" ? "flex-end" : "flex-start",
              padding: 3,
              transform: [{ scale: pressed ? 0.95 : 1 }],
            })}
          >
            <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: "#fff" }} />
          </Pressable>
        </View>

        {/* Avatar picker — the real Rathnavel photo is always the first pick */}
        <HudHeader title="Avatar" />
        <View className="flex-row flex-wrap gap-2 mb-5">
          {[RATHNAVEL_AVATAR, ...AVATARS].map((a, i) => {
            const selected = profile.avatar === a;
            return (
              <Pressable
                key={i}
                onPress={() => {
                  game.updateProfile({ avatar: a });
                  mediumHaptic();
                }}
                style={({ pressed }) => ({
                  width: 52,
                  height: 52,
                  borderRadius: 14,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: selected ? colors.primary + "33" : colors.surface,
                  borderWidth: 1.5,
                  borderColor: selected ? colors.primary : colors.border,
                  transform: [{ scale: pressed ? 0.94 : 1 }],
                })}
              >
                <AvatarView avatar={a} size={48} />
              </Pressable>
            );
          })}
        </View>

        {/* Name */}
        <HudHeader title="Hero Name" />
        <View className="flex-row gap-2 mb-5">
          <TextInput
            value={name}
            onChangeText={(t) => {
              setName(t);
              setNameApplied(false);
            }}
            placeholder="Your name"
            placeholderTextColor={colors.muted}
            returnKeyType="done"
            onSubmitEditing={() => {
              if (name.trim()) {
                game.updateProfile({ name: name.trim() });
                setNameApplied(true);
                mediumHaptic();
              }
            }}
            className="flex-1 text-base text-foreground"
            style={{
              borderWidth: 1,
              borderColor: nameApplied ? colors.border : colors.primary,
              borderRadius: 14,
              paddingHorizontal: 14,
              height: 48,
            }}
          />
          {!nameApplied && name.trim() && (
            <Pressable
              onPress={() => {
                game.updateProfile({ name: name.trim() });
                setNameApplied(true);
                mediumHaptic();
              }}
              style={({ pressed }) => ({
                width: 48,
                height: 48,
                borderRadius: 14,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: colors.primary,
                transform: [{ scale: pressed ? 0.95 : 1 }],
              })}
            >
              <IconSymbol name="checkmark" size={20} color="#061016" />
            </Pressable>
          )}
        </View>

        {/* Class */}
        <HudHeader title="Character Class" />
        <View className="flex-row flex-wrap gap-2 mb-5">
          {CLASSES.map((c) => {
            const selected = profile.className === c;
            return (
              <Pressable
                key={c}
                onPress={() => {
                  game.updateProfile({ className: c });
                  mediumHaptic();
                }}
                style={({ pressed }) => ({
                  paddingHorizontal: 14,
                  paddingVertical: 9,
                  borderRadius: 14,
                  backgroundColor: selected ? colors.primary + "33" : colors.surface,
                  borderWidth: 1,
                  borderColor: selected ? colors.primary : colors.border,
                  transform: [{ scale: pressed ? 0.96 : 1 }],
                })}
              >
                <Text
                  className="text-sm font-semibold"
                  style={{ color: selected ? colors.primary : colors.foreground }}
                >
                  {c}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Connected Accounts — Digital Twin */}
        <HudHeader title="Connected Accounts" />
        <View className="gap-2 mb-5">
          {connections.map((c) => (
            <View
              key={c.name}
              className="flex-row items-center gap-3 rounded-2xl p-4 bg-surface"
              style={{ borderWidth: 1, borderColor: colors.border }}
            >
              <View
                className="w-10 h-10 rounded-full items-center justify-center"
                style={{ backgroundColor: c.color + "22", borderWidth: 1, borderColor: c.color + "55" }}
              >
                <IconSymbol name={c.icon} size={18} color={c.color} />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-bold text-foreground">{c.name}</Text>
                <Text className="text-[11px] text-muted" numberOfLines={1}>{c.meta ?? c.detail}</Text>
                <Text className="text-[10px] text-muted leading-3.5 mt-1" numberOfLines={2}>
                  {c.name === "GitHub"
                    ? "Read-only from the public GitHub API — nothing is uploaded."
                    : "Stored on this device only — never sent anywhere."}
                </Text>
              </View>
              {c.status === "connected" ? (
                <View className="flex-row items-center gap-1 px-2 py-1 rounded-full" style={{ backgroundColor: colors.success + "22" }}>
                  <IconSymbol name="checkmark" size={12} color={colors.success} />
                  <Text className="text-[10px] font-bold" style={{ color: colors.success }}>LIVE</Text>
                </View>
              ) : c.status === "error" ? (
                <Text className="text-[10px] font-bold" style={{ color: colors.error }}>OFFLINE</Text>
              ) : (
                <Text className="text-[10px] font-bold text-muted">SYNCING…</Text>
              )}
            </View>
          ))}
        </View>
        <View className="rounded-2xl p-4 bg-surface mt-4" style={{ borderWidth: 1, borderColor: colors.border }}>
          <Text className="text-[10px] font-bold" style={{ color: colors.primary, letterSpacing: 2 }}>PRIVACY PLEDGE</Text>
          <Text className="text-xs text-muted mt-1 leading-4">
            LifeOS is 100% local-first. Your save file, stats, timeline, and life
            events live only on this device. Signals from connected accounts are
            read for your eyes only and are never uploaded, shared, or sold.
          </Text>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
