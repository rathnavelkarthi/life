import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { lightHaptic, mediumHaptic } from "@/components/game/ui";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useGame } from "@/lib/game/store";

const AVATARS = ["🧑‍💻", "🦸", "🥷", "🧙", "🧝", "👩‍🚀", "🤴", "👸", "🦊", "🐉", "🧑‍🎤", "🧑‍🔬"];
const CLASSES = ["Nomad", "Builder", "Hustler", "Scholar", "Creator", "Rogue", "Paladin", "Ranger"];

export default function OnboardingScreen() {
  const colors = useColors();
  const router = useRouter();
  const game = useGame();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [cls, setCls] = useState(CLASSES[0]);

  const finish = () => {
    game.updateProfile({
      name: name.trim() || "Player",
      avatar,
      className: cls,
    });
    mediumHaptic();
    router.replace("/");
  };

  return (
    <ScreenContainer edges={["top", "left", "right", "bottom"]}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 28, paddingBottom: 60 }}>
        {/* Progress dots */}
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 36 }}>
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              style={{
                flex: 1,
                height: 3,
                borderRadius: 2,
                backgroundColor: i <= step ? colors.gold : colors.border,
              }}
            />
          ))}
        </View>

        {step === 0 && (
          <View className="flex-1 gap-6">
            <Text style={{ fontSize: 40, lineHeight: 48 }}>🎮</Text>
            <Text className="text-3xl font-extrabold text-foreground" style={{ fontFamily: "SpaceGrotesk-Bold", lineHeight: 40 }}>
              Turn your real life into a game.
            </Text>
            <Text className="text-base text-muted leading-6">
              Missions. XP. Levels. Streaks. Your habits, work, and dreams — all tracked as a living RPG.
            </Text>
            <View className="rounded-2xl p-4 bg-surface" style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary + "55" }}>
              <Text className="text-sm font-bold text-foreground">What are you trying to become?</Text>
              <Text className="text-xs text-muted mt-1 leading-5">
                The AI builds your Life Map from how you play. First, let's create your character.
              </Text>
            </View>
            <Pressable
              onPress={() => {
                lightHaptic();
                setStep(1);
              }}
              style={({ pressed }) => ({
                backgroundColor: colors.primary,
                paddingVertical: 16,
                borderRadius: 16,
                alignItems: "center",
                transform: [{ scale: pressed ? 0.97 : 1 }],
              })}
            >
              <Text className="text-base font-bold" style={{ color: "#0B0E12", fontFamily: "SpaceGrotesk-Bold" }}>
                Create Your Character
              </Text>
            </Pressable>
          </View>
        )}

        {step === 1 && (
          <View className="flex-1 gap-6">
            <Text className="text-2xl font-extrabold text-foreground" style={{ fontFamily: "SpaceGrotesk-Bold" }}>
              What's your hero name?
            </Text>
            <Text className="text-sm text-muted">
              This appears on your character card and the AI Director will address you by it.
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Rathnavel"
              placeholderTextColor={colors.muted}
              returnKeyType="done"
              onSubmitEditing={() => {
                lightHaptic();
                setStep(2);
              }}
              className="text-lg text-foreground"
              autoFocus
              style={{
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.primary,
                borderRadius: 16,
                paddingHorizontal: 18,
                height: 56,
                fontFamily: "SpaceGrotesk-Bold",
              }}
            />
            <View className="gap-3">
              <Pressable
                onPress={() => {
                  lightHaptic();
                  setStep(2);
                }}
                style={({ pressed }) => ({
                  backgroundColor: name.trim() ? colors.primary : colors.surface,
                  borderWidth: 1,
                  borderColor: colors.primary,
                  paddingVertical: 16,
                  borderRadius: 16,
                  alignItems: "center",
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                })}
              >
                <Text className="text-base font-bold" style={{ color: name.trim() ? "#0B0E12" : colors.primary, fontFamily: "SpaceGrotesk-Bold" }}>
                  Continue
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  lightHaptic();
                  setStep(2);
                }}
                style={({ pressed }) => ({
                  paddingVertical: 12,
                  alignItems: "center",
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                })}
              >
                <Text className="text-sm text-muted">Skip for now</Text>
              </Pressable>
            </View>
          </View>
        )}

        {step === 2 && (
          <View className="flex-1 gap-6">
            <Text className="text-2xl font-extrabold text-foreground" style={{ fontFamily: "SpaceGrotesk-Bold" }}>
              Choose your look & class
            </Text>
            <Text className="text-sm text-muted leading-5">
              Your class is your identity — you can change all of this anytime in Settings.
            </Text>

            <View className="rounded-2xl p-4 gap-2 bg-surface" style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
              <Text className="text-xs font-bold uppercase tracking-widest text-muted mb-1" style={{ letterSpacing: 1.5 }}>
                Avatar
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {AVATARS.map((a) => {
                  const selected = avatar === a;
                  return (
                    <Pressable
                      key={a}
                      onPress={() => {
                        setAvatar(a);
                        lightHaptic();
                      }}
                      style={({ pressed }) => ({
                        width: 52,
                        height: 52,
                        borderRadius: 14,
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: selected ? colors.primary + "33" : colors.surface2,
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
            </View>

            <View className="rounded-2xl p-4 gap-2 bg-surface" style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
              <Text className="text-xs font-bold uppercase tracking-widest text-muted mb-1" style={{ letterSpacing: 1.5 }}>
                Class
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {CLASSES.map((c) => {
                  const selected = cls === c;
                  return (
                    <Pressable
                      key={c}
                      onPress={() => {
                        setCls(c);
                        lightHaptic();
                      }}
                      style={({ pressed }) => ({
                        paddingHorizontal: 14,
                        paddingVertical: 9,
                        borderRadius: 14,
                        backgroundColor: selected ? colors.magenta + "33" : colors.surface2,
                        borderWidth: 1,
                        borderColor: selected ? colors.magenta : colors.border,
                        transform: [{ scale: pressed ? 0.96 : 1 }],
                      })}
                    >
                      <Text className="text-sm font-semibold" style={{ color: selected ? colors.magenta : colors.foreground }}>
                        {c}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Pressable
              onPress={finish}
              style={({ pressed }) => ({
                backgroundColor: colors.gold,
                paddingVertical: 16,
                borderRadius: 16,
                alignItems: "center",
                shadowColor: colors.gold,
                shadowOpacity: 0.4,
                shadowRadius: 12,
                elevation: 6,
                transform: [{ scale: pressed ? 0.97 : 1 }],
              })}
            >
              <Text className="text-base font-bold" style={{ color: "#0B0E12", fontFamily: "SpaceGrotesk-Bold" }}>
                Begin Your Legend
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
