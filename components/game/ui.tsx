import * as Haptics from "expo-haptics";
import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, Platform, Text, View } from "react-native";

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

/** Animated XP progress bar with glow. */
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
        <Text style={{ fontSize: 11, color: colors.muted, flex: 1, paddingRight: 8 }}>
          {Math.round(current).toLocaleString()} / {next.toLocaleString()} XP
        </Text>
        <Text style={{ fontSize: 11, fontWeight: "600", color: colors.gold, flexShrink: 0 }}>
          LVL {levelFromXp(xp)} → {levelFromXp(xp) + 1}
        </Text>
      </View>
      <View className="h-4 rounded-full overflow-hidden" style={{ backgroundColor: colors.border }}>
        <View
          className="h-4 rounded-full"
          style={{
            width: `${Math.max(2, display * 100)}%`,
            backgroundColor: colors.gold,
            shadowColor: colors.gold,
            shadowOpacity: 0.5,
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
        <Text className="text-xs" style={{ color: stat.color }}>
          Lv {Math.floor(xp / 100) + 1}
        </Text>
      </View>
      <View className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: colors.border }}>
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
      className="flex-row items-center gap-1 px-3 py-1.5 rounded-full"
      style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}
    >
      <Text style={{ fontSize: 14 }}>🔥</Text>
      <Text className="text-sm font-bold" style={{ color: colors.gold }}>
        {streak} day streak
      </Text>
    </View>
  );
}

/** Gold XP gain toast. */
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
        className="px-5 py-3 rounded-2xl items-center"
        style={{
          backgroundColor: leveledUp ? colors.magenta : colors.surface,
          borderWidth: 1,
          borderColor: leveledUp ? colors.magenta : colors.gold,
          shadowColor: "#000",
          shadowOpacity: 0.4,
          shadowRadius: 12,
          elevation: 8,
        }}
      >
        <Text className="text-base font-bold" style={{ color: colors.gold }}>
          {leveledUp ? `🎉 LEVEL UP — LEVEL ${levelAfter}!` : `+${xp} XP`}
        </Text>
        {leveledUp && <Text className="text-xs text-foreground mt-0.5">Your legend grows stronger</Text>}
      </View>
    </Animated.View>
  );
}

/** HUD-style section header with a left accent rule. */
export function HudHeader({ title, right }: { title: string; right?: React.ReactNode }) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 20, marginBottom: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View style={{ width: 3, height: 16, borderRadius: 2, backgroundColor: colors.gold }} />
        <Text
          style={{
            fontFamily: "BarlowCondensed-SemiBold",
            fontSize: 19,
            letterSpacing: 2,
            color: colors.muted,
            textTransform: "uppercase",
          }}
        >
          {title}
        </Text>
      </View>
      {right}
    </View>
  );
}

/** Elevated card with consistent RPG styling. */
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
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 20,
          padding: 16,
        },
        style,
      ]}
    >
      {children}
    </View>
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
