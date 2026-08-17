import AsyncStorage from "@react-native-async-storage/async-storage";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

/**
 * Local-only identity screen.
 *
 * Privacy-first by design: nothing here connects to any server. The profile
 * name + avatar choice are saved to device storage only and label the local
 * save file. Existing saves are never uploaded or transferred anywhere.
 */

const IDENTITY_KEY = "lifeos-identity-v1";
const AVATARS = ["rathnavel", "warrior", "mage", "rogue", "paladin", "ranger"];

export interface LocalIdentity {
  name: string;
  avatar: string;
  createdAt: number;
}

export async function getLocalIdentity(): Promise<LocalIdentity | null> {
  try {
    const raw = await AsyncStorage.getItem(IDENTITY_KEY);
    return raw ? (JSON.parse(raw) as LocalIdentity) : null;
  } catch {
    return null;
  }
}

export async function setLocalIdentity(identity: LocalIdentity) {
  await AsyncStorage.setItem(IDENTITY_KEY, JSON.stringify(identity));
}

export async function clearLocalIdentity() {
  await AsyncStorage.removeItem(IDENTITY_KEY).catch(() => {});
}

export default function LoginScreen() {
  const colors = useColors();
  const router = useRouter();
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [exists, setExists] = useState(false);
  const [busy, setBusy] = useState(false);

  const enter = useCallback(async () => {
    if (busy) return;
    const trimmed = name.trim();
    if (!trimmed && !exists) return;
    setBusy(true);
    try {
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      if (trimmed) {
        await setLocalIdentity({ name: trimmed, avatar, createdAt: Date.now() });
      }
      if (router.canGoBack()) router.back();
      else router.replace("/(tabs)");
    } catch {
      setBusy(false);
    }
  }, [busy, name, avatar, exists, router]);

  return (
    <ScreenContainer
      edges={["top", "bottom", "left", "right"]}
      containerClassName="bg-background"
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", paddingHorizontal: 32 }}>
          {/* Wordmark */}
          <View className="items-center mb-8">
            <Image
              source={require("@/assets/images/icon.png")}
              style={{ width: 84, height: 84, borderRadius: 20 }}
            />
            <Text
              className="mt-4"
              style={{
                fontFamily: "SpaceGrotesk-Bold",
                fontSize: 36,
                color: colors.foreground,
                letterSpacing: 4,
              }}
            >
              LIFEOS
            </Text>
            <Text
              className="mt-1"
              style={{
                fontFamily: "BarlowCondensed-SemiBold",
                fontSize: 15,
                color: colors.primary,
                letterSpacing: 6,
                textTransform: "uppercase",
              }}
            >
              Your life as a game
            </Text>
          </View>

          {/* Local-only badge */}
          <View
            className="items-center mb-6 flex-row justify-center"
            style={{ gap: 8 }}
          >
            <IconSymbol name="chevron.left.forwardslash.chevron.right" size={14} color={colors.primary} />
            <Text style={{ fontSize: 11, letterSpacing: 2, color: colors.primary }}>
              100% LOCAL — YOUR DATA NEVER LEAVES THIS DEVICE
            </Text>
          </View>

          <Text
            style={{
              fontFamily: "BarlowCondensed-SemiBold",
              fontSize: 24,
              lineHeight: 30,
              color: colors.foreground,
              textAlign: "center",
              textTransform: "uppercase",
            }}
          >
            Name your character
          </Text>
          <Text className="mb-6 mt-1" style={{ fontSize: 13, lineHeight: 19, color: colors.muted, textAlign: "center" }}>
            This identity labels your save file on this phone. No account, no
            email, no cloud — nothing is sent anywhere.
          </Text>

          {/* Name input */}
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g. Rathnavel"
            placeholderTextColor={colors.muted}
            returnKeyType="done"
            onSubmitEditing={enter}
            style={[
              styles.input,
              { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.surface },
            ]}
          />

          {/* Avatar pick */}
          <Text
            style={{
              fontFamily: "BarlowCondensed-SemiBold",
              fontSize: 16,
              color: colors.muted,
              letterSpacing: 3,
              marginTop: 20,
              marginBottom: 10,
            }}
          >
            CHOOSE YOUR LOOK
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {AVATARS.map((a) => {
              const active = a === avatar;
              return (
                <Pressable
                  key={a}
                  onPress={() => setAvatar(a)}
                  style={({ pressed }) => [
                    styles.avatarChip,
                    {
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active ? "rgba(46,196,168,0.12)" : colors.surface,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <Image
                    source={require("@/assets/images/icon.png")}
                    style={{ width: 26, height: 26, borderRadius: 8 }}
                  />
                  <Text style={{ fontSize: 12, color: colors.foreground }}>
                    {a === "rathnavel" ? "YOU" : a.toUpperCase()}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* CTA */}
          <Pressable
            onPress={enter}
            disabled={busy || (!name.trim() && !exists)}
            style={({ pressed }) => [
              styles.cta,
              {
                backgroundColor: colors.primary,
                opacity: busy || (!name.trim() && !exists) ? 0.45 : 1,
                transform: [{ scale: pressed ? 0.97 : 1 }],
              },
            ]}
          >
            <Text style={styles.ctaLabel}>BEGIN QUEST</Text>
          </Pressable>

          <Text
            className="mt-5"
            style={{ fontSize: 10, lineHeight: 15, color: colors.muted, textAlign: "center" }}
          >
            Progress is saved to this device only. The AI Life Director needs
            an internet connection to think, but your save, stats, and life
            data stay on your phone.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontFamily: "SpaceGrotesk-Medium",
  },
  avatarChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  cta: {
    marginTop: 24,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
  },
  ctaLabel: {
    fontFamily: "BarlowCondensed-SemiBold",
    fontSize: 17,
    letterSpacing: 3,
    color: "#061016",
  },
});
