import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { HudHeader, lightHaptic, mediumHaptic } from "@/components/game/ui";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useGame } from "@/lib/game/store";
import { useThemeContext } from "@/lib/theme-provider";

const AVATARS = ["🧑‍💻", "🦸", "🥷", "🧙", "🧝", "👩‍🚀", "🤴", "👸", "🦊", "🐉", "🧑‍🎤", "🧑‍🔬"];
const CLASSES = ["Nomad", "Builder", "Hustler", "Scholar", "Creator", "Rogue", "Paladin", "Ranger"];

export default function SettingsScreen() {
  const colors = useColors();
  const router = useRouter();
  const game = useGame();
  const [name, setName] = useState(game.state.profile.name);
  const [nameApplied, setNameApplied] = useState(true);

  if (!game.loaded) return null;

  const { profile } = game.state;
  const theme = useThemeContext();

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
        <View className="rounded-2xl p-4 mb-5 flex-row items-center justify-between bg-surface" style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
          <View className="flex-row items-center gap-3">
            <IconSymbol name={theme.colorScheme === "dark" ? "moon.fill" : "sun.max.fill"} size={20} color={colors.gold} />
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

        {/* Avatar picker */}
        <HudHeader title="Avatar" />
        <View className="flex-row flex-wrap gap-2 mb-5">
          {AVATARS.map((a) => {
            const selected = profile.avatar === a;
            return (
              <Pressable
                key={a}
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
                <Text style={{ fontSize: 26 }}>{a}</Text>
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
              backgroundColor: colors.surface,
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
              <IconSymbol name="checkmark" size={20} color="#0B0E12" />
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
                  backgroundColor: selected ? colors.magenta + "33" : colors.surface,
                  borderWidth: 1,
                  borderColor: selected ? colors.magenta : colors.border,
                  transform: [{ scale: pressed ? 0.96 : 1 }],
                })}
              >
                <Text
                  className="text-sm font-semibold"
                  style={{ color: selected ? colors.magenta : colors.foreground }}
                >
                  {c}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text className="text-xs text-muted mt-4">
          Your progression, missions, timeline, and achievements are saved on this device. Start a New Game from the Stats tab.
        </Text>
      </ScrollView>
    </ScreenContainer>
  );
}
