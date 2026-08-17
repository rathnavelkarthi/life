import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { lightHaptic, mediumHaptic } from "@/components/game/ui";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useGame } from "@/lib/game/store";

const AVATARS = ["🧑‍💻", "🦸", "🥷", "🧙", "🧝", "👩‍🚀", "🤴", "👸", "🦊", "🐉", "🧑‍🎤", "🧑‍🔬"];
const CLASSES = ["Nomad", "Builder", "Hustler", "Scholar", "Creator", "Rogue", "Paladin", "Ranger"];

/**
 * Companion archetypes — the people around the player and the push they
 * bring. Selected archetypes suggest focus themes for the mission board.
 */
export const COMPANIONS = [
  {
    id: "gym-freak",
    emoji: "💪",
    label: "The Gym Freak",
    subtitle: "Pushes you to train, sweat and move every day",
    themes: ["fitness"],
  },
  {
    id: "diet-buddy",
    emoji: "🥗",
    label: "The Diet Buddy",
    subtitle: "Keeps your food clean — no junk, no excuses",
    themes: ["fitness"],
  },
  {
    id: "grinder",
    emoji: "💻",
    label: "The Grinder",
    subtitle: "Wants you coding and shipping more every day",
    themes: ["coding", "work"],
  },
  {
    id: "life-coach",
    emoji: "🧭",
    label: "The Life Coach",
    subtitle: "Keeps your life goals and the big picture on track",
    themes: ["life", "learning"],
  },
  {
    id: "money-mentor",
    emoji: "💰",
    label: "The Money Mentor",
    subtitle: "Tracks every rupee — earning, saving, spending",
    themes: ["money"],
  },
  {
    id: "hype-crew",
    emoji: "📣",
    label: "The Hype Crew",
    subtitle: "Gets you posting, sharing and showing your work",
    themes: ["social", "creative"],
  },
  {
    id: "solo",
    emoji: "🥷",
    label: "Solo — No One",
    subtitle: "Lone wolf mode. Only you decide the grind",
    themes: ["fitness", "coding", "learning"],
  },
];

/** Focus themes the player picks for mission generation. */
export const FOCUS_THEMES = [
  { id: "coding", emoji: "⌨️", label: "Coding & Building" },
  { id: "work", emoji: "💼", label: "Work & Career" },
  { id: "money", emoji: "💰", label: "Money & Wealth" },
  { id: "learning", emoji: "📚", label: "Learning & Skills" },
  { id: "fitness", emoji: "🏋️", label: "Fitness & Health" },
  { id: "social", emoji: "🤝", label: "People & Social" },
  { id: "creative", emoji: "🎨", label: "Creative Projects" },
  { id: "life", emoji: "🧭", label: "Life Goals" },
];

export default function OnboardingScreen() {
  const colors = useColors();
  const router = useRouter();
  const game = useGame();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [cls, setCls] = useState(CLASSES[0]);
  const [companions, setCompanions] = useState<string[]>([]);
  const [themes, setThemes] = useState<string[]>([]);

  const suggestedThemes = useMemo(() => {
    const suggested = new Set<string>();
    for (const c of companions) {
      const archetype = COMPANIONS.find((a) => a.id === c);
      archetype?.themes.forEach((t) => suggested.add(t));
    }
    return suggested;
  }, [companions]);

  const toggleCompanion = (id: string) => {
    lightHaptic();
    setCompanions((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  };

  const toggleTheme = (id: string) => {
    lightHaptic();
    setThemes((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  };

  /** Default starter habits keyed by focus theme. */
  const DEFAULT_HABITS: Record<string, { title: string; stat: "builder" | "wealth" | "knowledge" | "creativity" | "social" | "health"; xp: number }> = {
    coding: { title: "Deep work 60 min", stat: "builder", xp: 25 },
    work: { title: "Top mission first", stat: "builder", xp: 15 },
    money: { title: "Log today's spending", stat: "wealth", xp: 10 },
    learning: { title: "Read 20 min", stat: "knowledge", xp: 15 },
    fitness: { title: "Move 30 min", stat: "health", xp: 20 },
    social: { title: "Reach out to someone", stat: "social", xp: 10 },
    creative: { title: "Create 30 min", stat: "creativity", xp: 15 },
    life: { title: "Evening life review", stat: "knowledge", xp: 10 },
  };

  const finish = () => {
    game.updateProfile({
      name: name.trim() || "Player",
      avatar,
      className: cls,
      companions,
      themes,
    });
    // Seed one starter habit per chosen theme (only on a fresh save).
    if (game.state.habits.length === 0 && themes.length > 0) {
      const seeded = new Set<string>();
      for (const t of themes) {
        const h = DEFAULT_HABITS[t];
        if (h && !seeded.has(h.title)) {
          game.addHabit(h);
          seeded.add(h.title);
        }
      }
    }
    mediumHaptic();
    router.replace("/");
  };

  return (
    <ScreenContainer edges={["top", "left", "right", "bottom"]}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 28, paddingBottom: 60 }}>
        {/* Progress dots */}
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 36 }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <View
              key={i}
              style={{
                flex: 1,
                height: 3,
                borderRadius: 2,
                backgroundColor: i <= step ? colors.primary : colors.border,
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
            <View className="rounded-2xl p-4 bg-surface" style={{borderWidth: 1, borderColor: colors.primary + "55" }}>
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
              <Text className="text-base font-bold" style={{ color: "#061016", fontFamily: "SpaceGrotesk-Bold" }}>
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
                <Text className="text-base font-bold" style={{ color: name.trim() ? "#061016" : colors.primary, fontFamily: "SpaceGrotesk-Bold" }}>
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

            <View className="rounded-2xl p-4 gap-2 bg-surface" style={{borderWidth: 1, borderColor: colors.border }}>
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

            <View className="rounded-2xl p-4 gap-2 bg-surface" style={{borderWidth: 1, borderColor: colors.border }}>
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
              onPress={() => {
                lightHaptic();
                setStep(3);
              }}
              style={({ pressed }) => ({
                backgroundColor: colors.primary,
                paddingVertical: 16,
                borderRadius: 16,
                alignItems: "center",
                shadowColor: colors.primary,
                shadowOpacity: 0.4,
                shadowRadius: 12,
                elevation: 6,
                transform: [{ scale: pressed ? 0.97 : 1 }],
              })}
            >
              <Text className="text-base font-bold" style={{ color: "#061016", fontFamily: "SpaceGrotesk-Bold" }}>
                Continue
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                lightHaptic();
                setStep(3);
              }}
              style={({ pressed }) => ({ paddingVertical: 12, alignItems: "center", transform: [{ scale: pressed ? 0.97 : 1 }] })}
            >
              <Text className="text-sm text-muted">Skip for now</Text>
            </Pressable>
          </View>
        )}

        {step === 3 && (
          <View className="flex-1 gap-4">
            <Text className="text-2xl font-extrabold text-foreground" style={{ fontFamily: "SpaceGrotesk-Bold" }}>
              Who's in your corner?
            </Text>
            <Text className="text-sm text-muted leading-5">
              Pick the people who shape your grind. The Gym Freak, the Diet Buddy, the Grinder… their push decides what your first missions look like.
            </Text>
            <View className="gap-3">
              {COMPANIONS.map((c) => {
                const selected = companions.includes(c.id);
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => toggleCompanion(c.id)}
                    style={({ pressed }) => ({
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 12,
                      paddingHorizontal: 16,
                      paddingVertical: 14,
                      borderRadius: 16,
                      backgroundColor: selected ? colors.primary + "22" : colors.surface,
                      borderWidth: 1.5,
                      borderColor: selected ? colors.primary : colors.border,
                      transform: [{ scale: pressed ? 0.98 : 1 }],
                    })}
                  >
                    <Text style={{ fontSize: 26, lineHeight: 32 }}>{c.emoji}</Text>
                    <View style={{ flex: 1 }}>
                      <Text className="text-sm font-bold text-foreground" style={{ fontFamily: "SpaceGrotesk-Bold" }}>
                        {c.label}
                      </Text>
                      <Text className="text-xs text-muted" style={{ lineHeight: 16 }}>
                        {c.subtitle}
                      </Text>
                    </View>
                    <IconSymbol
                      name={selected ? "checkmark.circle.fill" : "circle"}
                      size={22}
                      color={selected ? colors.primary : colors.muted}
                    />
                  </Pressable>
                );
              })}
            </View>
            <Pressable
              onPress={() => {
                lightHaptic();
                setStep(4);
              }}
              style={({ pressed }) => ({
                backgroundColor: colors.primary,
                paddingVertical: 16,
                borderRadius: 16,
                alignItems: "center",
                shadowColor: colors.primary,
                shadowOpacity: 0.4,
                shadowRadius: 12,
                elevation: 6,
                transform: [{ scale: pressed ? 0.97 : 1 }],
              })}
            >
              <Text className="text-base font-bold" style={{ color: "#061016", fontFamily: "SpaceGrotesk-Bold" }}>
                Continue
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                lightHaptic();
                setStep(2);
              }}
              style={({ pressed }) => ({ paddingVertical: 12, alignItems: "center", transform: [{ scale: pressed ? 0.97 : 1 }] })}
            >
              <Text className="text-sm text-muted">Back</Text>
            </Pressable>
          </View>
        )}

        {step === 4 && (
          <View className="flex-1 gap-4">
            <Text className="text-2xl font-extrabold text-foreground" style={{ fontFamily: "SpaceGrotesk-Bold" }}>
              What do you want to grind?
            </Text>
            <Text className="text-sm text-muted leading-5">
              Your mission board gets built from these. Pre-ticked ones match the crew you picked — tweak them however you want.
            </Text>
            <View className="flex-row flex-wrap gap-2.5">
              {FOCUS_THEMES.map((t) => {
                const selected = themes.includes(t.id);
                const suggested = suggestedThemes.has(t.id);
                return (
                  <Pressable
                    key={t.id}
                    onPress={() => toggleTheme(t.id)}
                    style={({ pressed }) => ({
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                      paddingHorizontal: 14,
                      paddingVertical: 11,
                      borderRadius: 999,
                      backgroundColor: selected ? colors.primary + "26" : colors.surface,
                      borderWidth: 1.5,
                      borderColor: selected ? colors.primary : suggested ? colors.primary + "66" : colors.border,
                      transform: [{ scale: pressed ? 0.95 : 1 }],
                    })}
                  >
                    <Text style={{ fontSize: 17, lineHeight: 22 }}>{t.emoji}</Text>
                    <Text className="text-sm font-semibold" style={{ color: selected ? colors.primary : colors.foreground }}>
                      {t.label}
                    </Text>
                    {suggested && !selected && (
                      <Text className="text-[10px] font-bold uppercase tracking-wider" style={{ color: colors.primary, letterSpacing: 0.5 }}>
                        Suggested
                      </Text>
                    )}
                  </Pressable>
                );
              })}
            </View>
            {suggestedThemes.size > 0 && (
              <Text className="text-xs text-muted leading-4">
                Suggested by the crew you picked. You can add or remove anything — your board, your rules.
              </Text>
            )}
            <Pressable
              onPress={finish}
              style={({ pressed }) => ({
                backgroundColor: colors.primary,
                paddingVertical: 16,
                borderRadius: 16,
                alignItems: "center",
                shadowColor: colors.primary,
                shadowOpacity: 0.4,
                shadowRadius: 12,
                elevation: 6,
                transform: [{ scale: pressed ? 0.97 : 1 }],
              })}
            >
              <Text className="text-base font-bold" style={{ color: "#061016", fontFamily: "SpaceGrotesk-Bold" }}>
                Begin Your Legend
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                lightHaptic();
                setStep(3);
              }}
              style={({ pressed }) => ({ paddingVertical: 12, alignItems: "center", transform: [{ scale: pressed ? 0.97 : 1 }] })}
            >
              <Text className="text-sm text-muted">Back</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
