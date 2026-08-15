import * as Haptics from "expo-haptics";
import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, Platform, Pressable, Text, View } from "react-native";

import { useColors } from "@/hooks/use-colors";
import { cn } from "@/lib/utils";
import { levelFromXp, xpToNextLevel, type StatDef } from "@/lib/game/types";

export type XpGainEvent = {
  xp: number;
  leveledUp: boolean;
  levelAfter: number;
};

export function lightHaptic() {
  if (Platform.OS !== "web") {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }
}

export function successHaptic() {
  if (Platform.OS !== "web") {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }
}

export function mediumHaptic() {
  if (Platform.OS !== "web") {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  }
}

/** Animated XP progress bar with mint glow (reference: full-bleed mint CTAs). */
export function XpBar({ xp }: { xp: number }) {
  const colors = useColors();
  const { current, next, progress } = xpToNextLevel(xp);
  const anim = useRef(new Animated.Value(0)).current;
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    anim.setValue(display);
    Animated.timing(anim, {
      toValue: progress,
      duration: 600,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    }).start();
    anim.addListener(({ value }) => setDisplay(value));
    return () => {
      anim.removeAllListeners();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress]);

  return (
    <View className="gap-1">
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontSize: 12, color: colors.muted, flex: 1, paddingRight: 8 }}>
          {Math.round(current).toLocaleString()} / {next.toLocaleString()} XP
        </Text>
        <Text style={{ fontSize: 12, fontWeight: "700", color: colors.primary, flexShrink: 0 }}>
          LVL {levelFromXp(xp)} → {levelFromXp(xp) + 1}
        </Text>
      </View>
      <View className="h-4 rounded-full overflow-hidden bg-surface2" style={{ borderWidth: 1, borderColor: colors.border }}>
        <View
          className="h-4 rounded-full"
          style={{
            width: `${Math.max(2, display * 100)}%`,
            backgroundColor: colors.primary,
            shadowColor: colors.primary,
            shadowOpacity: 0.6,
            shadowRadius: 8,
            elevation: 4,
          }}
        />
      </View>
    </View>
  );
}

/** Small stat bar used in grids. */
export function StatBar({ stat, xp }: { stat: StatDef; xp: number }) {
  const colors = useColors();
  const inLevel = xp % 100;
  return (
    <View className="gap-1">
      <View className="flex-row items-center justify-between">
        <Text className="text-sm font-semibold text-foreground">
          {stat.emoji} {stat.label}
        </Text>
        <Text className="text-xs font-semibold" style={{ color: stat.color }}>
          Lv {Math.floor(xp / 100) + 1}
        </Text>
      </View>
      <View className="h-2 rounded-full overflow-hidden bg-surface2" style={{ borderWidth: 1, borderColor: colors.border }}>
        <View
          className="h-2 rounded-full"
          style={{ width: `${Math.min(100, (inLevel / 100) * 100)}%`, backgroundColor: stat.color }}
        />
      </View>
    </View>
  );
}

/** Streak flame pill. */
export function StreakPill({ streak }: { streak: number }) {
  const colors = useColors();
  return (
    <View
      className="flex-row items-center gap-1.5 px-4 py-2 rounded-full bg-surface2"
      style={{ borderWidth: 1, borderColor: colors.border }}
    >
      <Text style={{ fontSize: 14 }}>🔥</Text>
      <Text className="text-sm font-bold" style={{ color: colors.gold }}>
        {streak} day streak
      </Text>
    </View>
  );
}

/** Mint XP gain toast. */
export function XpToast({
  xp,
  leveledUp,
  levelAfter,
  visible,
  onComplete,
}: {
  xp: number;
  leveledUp: boolean;
  levelAfter: number;
  visible: boolean;
  onComplete?: () => void;
}) {
  const colors = useColors();
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    if (visible) {
      opacity.setValue(0);
      translateY.setValue(20);
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 250, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(translateY, { toValue: 0, duration: 250, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      ]).start(() => {
        setTimeout(() => {
          Animated.parallel([
            Animated.timing(opacity, { toValue: 0, duration: 400, easing: Easing.in(Easing.quad), useNativeDriver: true }),
            Animated.timing(translateY, { toValue: -10, duration: 400, easing: Easing.in(Easing.quad), useNativeDriver: true }),
          ]).start(() => onComplete?.());
        }, 1400);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  if (!visible) return null;

  return (
    <Animated.View
      className="absolute top-16 left-6 right-6 z-50 items-center"
      style={{ opacity, transform: [{ translateY }] }}
      pointerEvents="none"
    >
      <View
        className="px-5 py-3.5 rounded-2xl items-center"
        style={{
          backgroundColor: leveledUp ? colors.magenta : colors.surface,
          borderWidth: 1,
          borderColor: leveledUp ? colors.magenta : colors.primary,
          shadowColor: leveledUp ? colors.magenta : colors.primary,
          shadowOpacity: 0.35,
          shadowRadius: 14,
          elevation: 8,
        }}
      >
        <Text className="text-base font-bold" style={{ color: leveledUp ? "#fff" : colors.primary }}>
          {leveledUp ? `🎉 LEVEL UP — LEVEL ${levelAfter}!` : `+${xp} XP`}
        </Text>
        {leveledUp && <Text className="text-xs text-foreground mt-0.5">Your legend grows stronger</Text>}
      </View>
    </Animated.View>
  );
}

/** Clean section header with a mint accent rule (reference: 2px-stroke accents, negative space). */
export function HudHeader({ title, right }: { title: string; right?: React.ReactNode }) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 24, marginBottom: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View style={{ width: 4, height: 18, borderRadius: 2, backgroundColor: colors.primary }} />
        <Text
          style={{
            fontFamily: "BarlowCondensed-SemiBold",
            fontSize: 20,
            letterSpacing: 2,
            
            textTransform: "uppercase", color: "#FFFFFF",
          }}
        >
          {title}
        </Text>
      </View>
      {right}
    </View>
  );
}

/** Elevated card with consistent Ink & Mint styling: deep-teal surface, 24px radius, thin teal border. */
export function HudCard({
  children,
  className,
  style,
}: {
  children: React.ReactNode;
  className?: string;
  style?: object;
}) {
  const colors = useColors();
  return (
    <View
      // bg-surface is a Tailwind class driven by CSS variables, so it stays correct even when the
      // JS palette is frozen by a static web render; inline colors.surface backs up native apps.
      className={cn("bg-surface rounded-3xl p-4", className)}
      style={[
        {
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 24,
          padding: 18,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** Full-bleed mint CTA button matching the reference's "Continue" style. */
export function MintButton({
  title,
  onPress,
  disabled,
  dark = true,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  /** Text color inside the mint button (default dark ink). */
  dark?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => ({
        height: 52,
        borderRadius: 26,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: disabled ? colors.surface2 : colors.primary,
        opacity: disabled ? 0.5 : 1,
        transform: [{ scale: pressed ? 0.97 : 1 }],
        shadowColor: colors.primary,
        shadowOpacity: 0.35,
        shadowRadius: 10,
        elevation: 6,
      })}
    >
      <Text style={{ fontSize: 16, fontWeight: "700", color: dark ? "#061016" : colors.foreground, fontFamily: "SpaceGrotesk-Medium" }}>
        {title}
      </Text>
    </Pressable>
  );
}

/** Small numeric display using the display font. */
export function HudNumber({ value, color, size = 34 }: { value: string; color: string; size?: number }) {
  return (
    <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: size, lineHeight: size * 1.1, color, fontWeight: "700" as const }}>
      {value}
    </Text>
  );
}
