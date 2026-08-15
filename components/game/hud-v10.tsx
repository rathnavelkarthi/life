// V10 design-system components: cinematic HUD primitives matching the reference mockups.
// Style language: glass panels, neon mint borders, uppercase condensed section labels,
// restrained motion, dark Ink & Mint world.

import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, Platform, Pressable, Text, View } from "react-native";

import { useColors } from "@/hooks/use-colors";
import { cn } from "@/lib/utils";
import { levelFromXp, xpToNextLevel } from "@/lib/game/types";

// ── shared primitives ────────────────────────────────────────────────

/** Glassy elevated panel. */
export function GlassCard({
  children,
  className,
  style,
  onPress,
  glow,
}: {
  children: React.ReactNode;
  className?: string;
  style?: object;
  onPress?: () => void;
  glow?: string; // accent color for a subtle neon glow
}) {
  const colors = useColors();
  const inner = (
    <View
      className={cn("bg-surface rounded-3xl p-4", className)}
      style={[
        {
          borderWidth: 1,
          borderColor: glow ?? colors.border,
          borderRadius: 24,
          padding: 18,
          backgroundColor: colors.surface,
          shadowColor: glow ?? "#000",
          shadowOpacity: glow ? 0.28 : 0.25,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
          elevation: 6,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
  if (!onPress) return inner;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.98 : 1 }], opacity: pressed ? 0.85 : 1 })}
    >
      {inner}
    </Pressable>
  );
}

/** Small uppercase section label with a mint tick, like the mockup's "TODAY'S SCORE". */
export function SectionLabel({ text, right }: { text: string; right?: React.ReactNode }) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View style={{ width: 3, height: 16, borderRadius: 1.5, backgroundColor: colors.primary }} />
        <Text
          style={{
            fontFamily: "BarlowCondensed-SemiBold",
            fontSize: 18,
            letterSpacing: 2.5,
            textTransform: "uppercase",
            color: colors.foreground,
            lineHeight: 20,
          }}
        >
          {text}
        </Text>
      </View>
      {right}
    </View>
  );
}

/** Segmented control (Today/Upcoming/Completed style tabs). */
export function SegmentTabs({
  tabs,
  value,
  onChange,
}: {
  tabs: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  const colors = useColors();
  return (
    <View
      className="flex-row rounded-full p-1 bg-surface2"
      style={{ borderWidth: 1, borderColor: colors.border, gap: 4 }}
    >
      {tabs.map((t) => {
        const active = t === value;
        return (
          <Pressable
            key={t}
            onPress={() => onChange(t)}
            style={({ pressed }) => ({
              flex: 1,
              height: 36,
              borderRadius: 18,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: active ? colors.primary : "transparent",
              transform: [{ scale: pressed ? 0.97 : 1 }],
            })}
          >
            <Text
              style={{
                fontFamily: active ? "SpaceGrotesk-Bold" : "SpaceGrotesk-Medium",
                fontSize: 12,
                letterSpacing: 0.5,
                textTransform: "uppercase",
                color: active ? "#061016" : colors.muted,
              }}
            >
              {t}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// ── Today's Score ring ───────────────────────────────────────────────

/** Animated circular momentum gauge (Today's Score 82/100 from the mockup). */
export function ScoreRing({ score, max = 100, size = 128 }: { score: number; max?: number; size?: number }) {
  const colors = useColors();
  const progress = Math.min(1, Math.max(0, score / max));
  const stroke = 9;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const anim = useRef(new Animated.Value(0)).current;
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    anim.setValue(0);
    Animated.timing(anim, { toValue: progress, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    const sub = anim.addListener(({ value }) => setDisplay(value));
    return () => {
      anim.removeListener(sub);
      anim.removeAllListeners();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress]);

  const mood = score >= 80 ? "You're having a strong day!" : score >= 50 ? "Solid pace. Keep pushing." : "Rough start. One mission fixes it.";

  return (
    <View style={{ alignItems: "center" }}>
      <View style={{ width: size, height: size }}>
        {/* track */}
        <View
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: size / 2,
            borderWidth: stroke,
            borderColor: colors.surface2,
          }}
        />
        {/* fill */}
        <Animated.View
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: size / 2,
            borderWidth: stroke,
            borderColor: colors.primary,
            borderLeftColor: "transparent",
            borderBottomColor: "transparent",
            transform: [{ rotate: `${-90 + 180 * display}deg` }],
            opacity: display > 0.01 ? 1 : 0,
          }}
        />
        {/* center */}
        <View style={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" }}>
          <Text
            style={{
              fontFamily: "SpaceGrotesk-Bold",
              fontSize: 38,
              lineHeight: 44,
              color: "#FFFFFF",
              fontWeight: "700",
            }}
          >
            {Math.round(display * max)}
          </Text>
          <Text style={{ fontFamily: "SpaceGrotesk-Medium", fontSize: 13, color: colors.muted, marginTop: -2 }}>/ {max}</Text>
        </View>
      </View>
      <Text style={{ fontFamily: "SpaceGrotesk-Medium", fontSize: 14, color: colors.primary, marginTop: 10, textAlign: "center", lineHeight: 20 }}>
        {mood}
      </Text>
    </View>
  );
}

/** Compact mini stat tile (Work 88% / Health 62% …). */
export function MiniTile({
  label,
  value,
  color,
  onPress,
}: {
  label: string;
  value: number; // 0-100
  color: string;
  onPress?: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => ({
        flex: 1,
        borderRadius: 18,
        padding: 10,
        backgroundColor: colors.surface2,
        borderWidth: 1,
        borderColor: colors.border,
        opacity: pressed ? 0.75 : 1,
        transform: [{ scale: pressed ? 0.97 : 1 }],
      })}
    >
      <Text numberOfLines={1} style={{ fontFamily: "BarlowCondensed-SemiBold", fontSize: 13, letterSpacing: 1, textTransform: "uppercase", color: colors.muted }}>
        {label}
      </Text>
      <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: 20, lineHeight: 26, color, marginTop: 2 }}>{Math.round(value)}%</Text>
      <View style={{ height: 3, borderRadius: 1.5, backgroundColor: colors.surface, marginTop: 8 }}>
        <View style={{ height: 3, width: `${value}%`, borderRadius: 1.5, backgroundColor: color }} />
      </View>
    </Pressable>
  );
}

// ── Mission card ─────────────────────────────────────────────────────

const MISSION_COLORS: Record<string, string> = {
  builder: "#22D3EE",
  wealth: "#4ADE80",
  knowledge: "#A78BFA",
  creativity: "#FB7185",
  health: "#2DD4BF",
  social: "#FBBF24",
};

/** Mission card per mockup: stat tag pill, XP, duration, priority chip. */
export function MissionCard({
  title,
  xp,
  stat,
  durationMin,
  priority,
  onPress,
  done,
  note,
}: {
  title: string;
  xp: number;
  stat: string;
  durationMin?: number;
  priority?: "low" | "medium" | "high";
  onPress?: () => void;
  done?: boolean;
  note?: string;
}) {
  const colors = useColors();
  const statColor = MISSION_COLORS[stat] ?? colors.primary;
  const statLabel = stat.charAt(0).toUpperCase() + stat.slice(1);
  const isHigh = priority === "high";

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => ({
        borderRadius: 22,
        padding: 16,
        marginBottom: 12,
        backgroundColor: isHigh ? "rgba(250,204,21,0.07)" : colors.surface,
        borderWidth: 1,
        borderColor: isHigh ? "#FACC15" : colors.border,
        opacity: pressed ? 0.8 : done ? 0.55 : 1,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: statColor + "22",
            borderWidth: 1,
            borderColor: statColor + "66",
          }}
        >
          <Text style={{ fontSize: 17 }}>{stat === "wealth" ? "💰" : stat === "health" ? "❤️" : stat === "creativity" ? "🎨" : stat === "knowledge" ? "🧠" : stat === "social" ? "🤝" : "</>"}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: statColor + "22", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 }}>
              <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: 10, letterSpacing: 1, color: statColor, textTransform: "uppercase" }}>
                {statLabel}
              </Text>
            </View>
            {isHigh && (
              <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#FACC1522", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 }}>
                <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: 10, letterSpacing: 1, color: "#FACC15", textTransform: "uppercase" }}>
                  High Priority
                </Text>
              </View>
            )}
          </View>
          <Text
            style={{
              fontFamily: "SpaceGrotesk-Bold",
              fontSize: 16,
              lineHeight: 22,
              color: colors.foreground,
              marginTop: 8,
              textDecorationLine: done ? "line-through" : "none",
            }}
          >
            {title}
          </Text>
          {note ? (
            <Text style={{ fontFamily: "SpaceGrotesk-Regular", fontSize: 13, color: colors.muted, marginTop: 4, lineHeight: 18 }}>{note}</Text>
          ) : null}
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 10 }}>
            <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: 14, color: colors.primary }}>+{xp} XP</Text>
            {durationMin ? (
              <Text style={{ fontFamily: "SpaceGrotesk-Medium", fontSize: 12, color: colors.muted }}>⏱ {durationMin} min</Text>
            ) : null}
          </View>
        </View>
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: 17,
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 1.5,
            borderColor: done ? colors.success : colors.border,
            backgroundColor: done ? colors.success + "33" : "transparent",
          }}
        >
          <Text style={{ fontSize: 15, color: done ? colors.success : colors.muted }}>{done ? "✓" : "›"}</Text>
        </View>
      </View>
    </Pressable>
  );
}

// ── Life feed signal card ────────────────────────────────────────────

/** Signal card per mockup: timestamp, brand icon, title, subtitle, XP. */
export function SignalCard({
  title,
  subtitle,
  xp,
  timeLabel,
  icon,
  accent,
  onPress,
}: {
  title: string;
  subtitle: string;
  xp?: number;
  timeLabel: string; // e.g. "2 MIN AGO"
  icon: string;
  accent: string;
  onPress?: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        padding: 14,
        borderRadius: 20,
        marginBottom: 10,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        opacity: pressed ? 0.8 : 1,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: accent + "22",
          borderWidth: 1,
          borderColor: accent + "55",
        }}
      >
        <Text style={{ fontSize: 18 }}>{icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text style={{ fontFamily: "BarlowCondensed-SemiBold", fontSize: 15, letterSpacing: 1, textTransform: "uppercase", color: accent }}>
            {title}
          </Text>
          <Text style={{ fontFamily: "SpaceGrotesk-Regular", fontSize: 11, color: colors.muted }}>{timeLabel}</Text>
        </View>
        <Text style={{ fontFamily: "SpaceGrotesk-Regular", fontSize: 13, color: colors.muted, marginTop: 3, lineHeight: 18 }}>{subtitle}</Text>
      </View>
      {xp ? (
        <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: 13, color: colors.primary, flexShrink: 0 }}>+{xp} XP</Text>
      ) : null}
    </Pressable>
  );
}

// ── Quest (goal) card ────────────────────────────────────────────────

/** Epic quest card per mockup: ₹ progress, percent, estimated completion, next milestone. */
export function QuestCard({
  title,
  icon,
  progressLabel,
  totalLabel,
  percent,
  estimated,
  milestoneLabel,
  milestoneProgress,
  milestonePercent,
  statusText,
  statusColor,
  onPress,
}: {
  title: string;
  icon: string;
  progressLabel: string; // e.g. "₹2,40,000"
  totalLabel: string; // e.g. "₹10,00,000"
  percent: number;
  estimated?: string; // e.g. "Oct 2026"
  milestoneLabel?: string; // e.g. "Next Milestone ₹3L Revenue"
  milestoneProgress?: string; // e.g. "₹2,40,000 / ₹3,00,000"
  milestonePercent?: number;
  statusText?: string; // e.g. "In Progress"
  statusColor?: string;
  onPress?: () => void;
}) {
  const colors = useColors();
  return (
    <GlassCard className="mb-3" glow="rgba(45,212,191,0.35)" onPress={onPress}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <Text style={{ fontSize: 24 }}>{icon}</Text>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: "BarlowCondensed-SemiBold", fontSize: 20, letterSpacing: 1.5, textTransform: "uppercase", color: "#FFFFFF", lineHeight: 23 }}>
            {title}
          </Text>
          {estimated ? (
            <Text style={{ fontFamily: "SpaceGrotesk-Regular", fontSize: 12, color: colors.muted, marginTop: 2 }}>Estimated completion: {estimated}</Text>
          ) : null}
          {statusText ? (
            <Text style={{ fontFamily: "SpaceGrotesk-Medium", fontSize: 12, color: statusColor ?? colors.primary, marginTop: 2 }}>{statusText}</Text>
          ) : null}
        </View>
        <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: 16, color: colors.primary }}>{percent}%</Text>
      </View>

      {/* main progress */}
      <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.surface2, marginTop: 14, overflow: "hidden" }}>
        <View style={{ height: 8, width: `${Math.min(100, percent)}%`, borderRadius: 4, backgroundColor: colors.primary }} />
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 6 }}>
        <Text style={{ fontFamily: "SpaceGrotesk-Medium", fontSize: 13, color: colors.foreground }}>{progressLabel}</Text>
        <Text style={{ fontFamily: "SpaceGrotesk-Medium", fontSize: 13, color: colors.muted }}>of {totalLabel}</Text>
      </View>

      {/* next milestone */}
      {milestoneLabel ? (
        <View style={{ marginTop: 14, padding: 12, borderRadius: 16, backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border }}>
          <Text style={{ fontFamily: "BarlowCondensed-SemiBold", fontSize: 14, letterSpacing: 1.5, textTransform: "uppercase", color: colors.foreground }}>
            {milestoneLabel}
          </Text>
          {milestoneProgress ? (
            <Text style={{ fontFamily: "SpaceGrotesk-Medium", fontSize: 12, color: colors.muted, marginTop: 4 }}>{milestoneProgress}</Text>
          ) : null}
          {milestonePercent !== undefined ? (
            <View style={{ height: 5, borderRadius: 2.5, backgroundColor: colors.surface, marginTop: 8, overflow: "hidden" }}>
              <View style={{ height: 5, width: `${Math.min(100, milestonePercent)}%`, borderRadius: 2.5, backgroundColor: colors.gold }} />
            </View>
          ) : null}
        </View>
      ) : null}
    </GlassCard>
  );
}

// ── Ritual (habit) row ───────────────────────────────────────────────

/** Ritual row per mockup: emoji icon, title, XP, check affordance. */
export function RitualRow({
  title,
  xp,
  checked,
  accent,
  onToggle,
}: {
  title: string;
  xp: number;
  checked: boolean;
  accent: string;
  onToggle: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onToggle}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        padding: 13,
        borderRadius: 18,
        marginBottom: 8,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: checked ? accent + "77" : colors.border,
        opacity: pressed ? 0.8 : 1,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
      <Text style={{ fontSize: 18 }}>{checked ? "✅" : "🔵"}</Text>
      <Text
        style={{
          flex: 1,
          fontFamily: "SpaceGrotesk-Medium",
          fontSize: 14,
          lineHeight: 20,
          color: checked ? colors.muted : colors.foreground,
          textDecorationLine: checked ? "line-through" : "none",
        }}
      >
        {title}
      </Text>
      <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: 12, color: accent }}>+{xp} XP</Text>
      <View
        style={{
          width: 28,
          height: 28,
          borderRadius: 14,
          alignItems: "center",
          justifyContent: "center",
          borderWidth: 1.5,
          borderColor: checked ? colors.success : colors.border,
          backgroundColor: checked ? colors.success + "33" : "transparent",
        }}
      >
        <Text style={{ fontSize: 13, color: checked ? colors.success : colors.muted }}>{checked ? "✓" : "○"}</Text>
      </View>
    </Pressable>
  );
}

// ── Cinematic empty state ────────────────────────────────────────────

/** Premium empty state per the brief: "Your story hasn't started yet." */
export function EmptyState({
  kicker,
  title,
  subtitle,
  cta,
  onCta,
}: {
  kicker: string; // e.g. "⚔️ NO QUESTS ACCEPTED"
  title: string; // e.g. "YOUR NEXT CHAPTER IS WAITING"
  subtitle: string; // e.g. "Choose what you're becoming."
  cta?: string; // e.g. "+ XP AWAITS"
  onCta?: () => void;
}) {
  const colors = useColors();
  return (
    <View style={{ alignItems: "center", paddingVertical: 40, paddingHorizontal: 24 }}>
      <Text style={{ fontFamily: "BarlowCondensed-SemiBold", fontSize: 15, letterSpacing: 3, textTransform: "uppercase", color: colors.primary }}>
        {kicker}
      </Text>
      <Text
        style={{
          fontFamily: "SpaceGrotesk-Bold",
          fontSize: 22,
          lineHeight: 30,
          color: colors.foreground,
          textAlign: "center",
          marginTop: 14,
          textTransform: "uppercase",
          letterSpacing: 0.5,
        }}
      >
        {title}
      </Text>
      <Text style={{ fontFamily: "SpaceGrotesk-Regular", fontSize: 14, color: colors.muted, textAlign: "center", marginTop: 10, lineHeight: 21 }}>
        {subtitle}
      </Text>
      {cta ? (
        <Pressable
          onPress={onCta}
          style={({ pressed }) => ({
            marginTop: 20,
            height: 44,
            borderRadius: 22,
            paddingHorizontal: 22,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.primary,
            opacity: pressed ? 0.85 : 1,
            transform: [{ scale: pressed ? 0.97 : 1 }],
          })}
        >
          <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: 13, letterSpacing: 1.5, color: "#061016", textTransform: "uppercase" }}>{cta}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// ── Animated XP counter ──────────────────────────────────────────────

/** Numeric display that counts up when XP changes. */
export function AnimatedNumber({ value, size = 34, color }: { value: number; size?: number; color: string }) {
  const [display, setDisplay] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    const end = value;
    if (start === end) return;
    const duration = 500;
    const t0 = Date.now();
    let raf: ReturnType<typeof setTimeout>;
    const tick = () => {
      const p = Math.min(1, (Date.now() - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(start + (end - start) * eased));
      if (p < 1) raf = setTimeout(tick, 16);
      else from.current = end;
    };
    tick();
    return () => clearTimeout(raf);
  }, [value]);
  return (
    <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: size, lineHeight: size * 1.1, color, fontWeight: "700" as const }}>
      {display.toLocaleString()}
    </Text>
  );
}

// ── XP bar (v10 variant with level pill) ─────────────────────────────

export function XpBarV10({ xp, levelPrefix }: { xp: number; levelPrefix?: string }) {
  const colors = useColors();
  const level = levelFromXp(xp);
  const { current, next, progress } = xpToNextLevel(xp);
  const anim = useRef(new Animated.Value(0)).current;
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    anim.setValue(display);
    Animated.timing(anim, { toValue: progress, duration: 600, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
    const sub = anim.addListener(({ value }) => setDisplay(value));
    return () => {
      anim.removeListener(sub);
      anim.removeAllListeners();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress]);

  return (
    <View className="gap-1.5">
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: 15, color: colors.foreground, lineHeight: 20 }}>
          {levelPrefix ?? "LEVEL"} {level}
        </Text>
        <Text style={{ fontFamily: "SpaceGrotesk-Medium", fontSize: 12, color: colors.primary }}>
          {Math.round(current).toLocaleString()} / {next.toLocaleString()} XP
        </Text>
      </View>
      <View style={{ height: 10, borderRadius: 5, backgroundColor: colors.surface2, overflow: "hidden", borderWidth: 1, borderColor: colors.border }}>
        <Animated.View
          style={{
            height: 10,
            borderRadius: 5,
            width: `${Math.max(3, display * 100)}%`,
            backgroundColor: colors.primary,
            shadowColor: colors.primary,
            shadowOpacity: 0.7,
            shadowRadius: 8,
            elevation: 6,
          }}
        />
      </View>
    </View>
  );
}
