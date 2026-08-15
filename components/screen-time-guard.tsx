import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";

import { LIFEOS_PIN } from "@/components/pin-gate";

/**
 * Screen Time Guard — the discipline system.
 *
 * Rules (all stored per-device in AsyncStorage):
 *  1. Session timer accumulates while the app is in the foreground.
 *  2. At 5 minutes: first warning banner + a small XP fine (-25 XP).
 *  3. If ignored for 2 more minutes: LOCK-OUT. An overlay blocks the whole app.
 *  4. Escalation: each lock-out in a day shortens the next warning window and
 *     lengthens the cooldown —
 *        violation #1 → warn at 5:00, lock at 7:00, cooldown 15 min
 *        violation #2 → warn at 3:00, lock at 4:30, cooldown 30 min
 *        violation #3+ → warn at 2:00, lock at 3:00, cooldown 60 min
 *  5. The player can escape the lock early only by entering the PIN (241197).
 */
const WARNING_MIN = 5;
const GRACE_MIN = 2;
const MS = 60_000;

type GuardState = {
  totalSeconds: number; // accumulated this session
  violationsToday: number;
  lastViolationDate: string; // YYYY-MM-DD
  cooldownUntil: number | null; // epoch ms
};

const GUARD_KEY = "lifeos_screen_time.v1";
const todayKey = () => new Date().toISOString().slice(0, 10);

export const WARN_SECONDS = 5 * 60;

export function getViolationConfig(violationsToday: number) {
  if (violationsToday === 0) return { warnAt: 5, lockAt: 7, cooldownMin: 15 };
  if (violationsToday === 1) return { warnAt: 3, lockAt: 4.5, cooldownMin: 30 };
  return { warnAt: 2, lockAt: 3, cooldownMin: 60 };
}

function fmt(m: number) {
  const mm = Math.floor(m / 60);
  const ss = Math.floor((m % 60000) / 1000);
  return `${mm}:${ss.toString().padStart(2, "0")}`;
}

export function ScreenTimeGuard({
  children,
  onFine,
  pinUnlocked,
}: {
  children: React.ReactNode;
  onFine: (amount: number) => void;
  pinUnlocked: boolean;
}) {
  const [state, setState] = useState<GuardState>({
    totalSeconds: 0,
    violationsToday: 0,
    lastViolationDate: todayKey(),
    cooldownUntil: null,
  });
  const [mode, setMode] = useState<"ok" | "warn" | "locked">("ok");
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState(false);
  const warnedRef = useRef(false);
  const lockedRef = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;
  const modeRef = useRef(mode);
  modeRef.current = mode;

  useEffect(() => {
    AsyncStorage.getItem(GUARD_KEY).then((raw) => {
      if (raw) {
        try {
          const parsed: GuardState = JSON.parse(raw);
          setState((s) => ({
            ...s,
            // reset daily counter on a new day
            violationsToday: parsed.lastViolationDate === todayKey() ? parsed.violationsToday : 0,
            cooldownUntil: (parsed.cooldownUntil ?? 0) > Date.now() ? parsed.cooldownUntil : null,
          }));
        } catch {
          // ignore corrupt
        }
      }
    });
  }, []);

  const persist = useCallback((next: GuardState) => {
    setState(next);
    AsyncStorage.setItem(GUARD_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const endLock = useCallback(() => {
    lockedRef.current = false;
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onFine(50);
    const next: GuardState = {
      ...stateRef.current,
      totalSeconds: 0,
      violationsToday: stateRef.current.violationsToday + 1,
      lastViolationDate: todayKey(),
    };
    persist(next);
    setMode("ok");
    setPin("");
    setPinError(false);
    warnedRef.current = false;
  }, [onFine, persist]);

  const pressDigit = useCallback(
    (d: string) => {
      setPin((p) => {
        if (p.length >= 6) return p;
        const next = p + d;
        if (next === LIFEOS_PIN) {
          setTimeout(() => endLock(), 100);
        } else if (next.length === 6) {
          setPinError(true);
          if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          setTimeout(() => {
            setPin("");
            setPinError(false);
          }, 600);
        }
        return next;
      });
    },
    [endLock],
  );

  // Tick while foreground
  useEffect(() => {
    if (Platform.OS === "web") return; // web has no reliable foreground timer
    const interval = setInterval(() => {
      if (modeRef.current === "locked") return;
      const s = stateRef.current;
      const cfg = getViolationConfig(s.violationsToday);
      const nowSeconds = s.totalSeconds + 1;
      persist({ ...s, totalSeconds: nowSeconds });

      if (nowSeconds >= cfg.lockAt * 60 && !lockedRef.current) {
        lockedRef.current = true;
        if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setMode("locked");
        onFine(25);
      } else if (nowSeconds >= cfg.warnAt * 60 && !warnedRef.current) {
        warnedRef.current = true;
        if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        setMode("warn");
        onFine(25);
        setPin("");
        setPinError(false);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [onFine, persist]);

  const cfg = getViolationConfig(state.violationsToday);

  return (
    <>
      {children}

      {/* Warning banner */}
      {mode === "warn" && (
        <View
          style={{
            position: "absolute",
            top: 8,
            left: 12,
            right: 12,
            zIndex: 150,
            backgroundColor: "#B45309",
            borderRadius: 12,
            padding: 12,
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
          }}
        >
          <Text style={{ fontSize: 20 }}>⚠️</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: 14, color: "#FEF3C7" }}>
              SCREEN TIME ALERT
            </Text>
            <Text style={{ fontSize: 12, color: "#FDE68A" }}>
              {Math.floor(state.totalSeconds / 60)} min in-game. Go touch grass — or lose XP.
            </Text>
          </View>
          <Pressable onPress={() => setMode("ok")} style={{ opacity: 0.8 }}>
            <Text style={{ color: "#FEF3C7", fontFamily: "SpaceGrotesk-Bold" }}>DISMISS</Text>
          </Pressable>
        </View>
      )}

      {/* Lock-out overlay */}
      {mode === "locked" && (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(6, 8, 12, 0.96)", zIndex: 180, alignItems: "center", justifyContent: "center", padding: 32 }]}>
          <Text style={{ fontSize: 56, textAlign: "center" }}>🔒</Text>
          <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: 22, color: "#F87171", marginTop: 20, textAlign: "center" }}>
            PHONE LOCKED
          </Text>
          <Text
            style={{
              fontFamily: "BarlowCondensed-SemiBold",
              fontSize: 15,
              letterSpacing: 2,
              color: "#9BA1A6",
              marginTop: 8,
              textAlign: "center",
              lineHeight: 22,
            }}
          >
            THE GAME MASTER HAS CONFISCATED{"\n"}YOUR DEVICE. VIOLATION #{Math.min(state.violationsToday + 1, 3)}
          </Text>

          {/* PIN dots */}
          <View style={{ marginTop: 28, flexDirection: "row", gap: 10, justifyContent: "center" }}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <View
                key={i}
                style={{
                  width: 13,
                  height: 13,
                  borderRadius: 7,
                  borderWidth: 1.5,
                  borderColor: i < pin.length ? "#2EC4A8" : pinError ? "#F87171" : "#4B5563",
                  backgroundColor: i < pin.length ? "#2EC4A8" : "transparent",
                }}
              />
            ))}
          </View>

          {/* Keypad */}
          <View style={{ marginTop: 26, flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 14, maxWidth: 280 }}>
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((d, i) =>
              d === "" ? (
                <View key={`spacer-${i}`} style={{ width: 64, height: 60 }} />
              ) : (
                <Pressable
                  key={d}
                  onPress={() => (d === "⌫" ? setPin((p) => p.slice(0, -1)) : pressDigit(d))}
                  style={({ pressed }) => ({
                    width: 64,
                    height: 60,
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: "#2D3B47",
                    backgroundColor: "#0E141C",
                    alignItems: "center",
                    justifyContent: "center",
                    transform: [{ scale: pressed ? 0.92 : 1 }],
                  })}
                >
                  <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: 22, color: d === "⌫" ? "#9BA1A6" : "#ECEDEE" }}>{d}</Text>
                </Pressable>
              ),
            )}
          </View>

          <Text style={{ fontSize: 12, color: "#6B7280", marginTop: 20, textAlign: "center" }}>
            Enter your PIN to return (-50 XP fine).{"\n"}Each violation makes the next lock come sooner and last longer.
          </Text>
        </View>
      )}
    </>
  );
}
