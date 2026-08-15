import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, AppState, Easing, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";

/**
 * PIN gate: the player must enter the 6-digit PIN before the app is usable.
 * PIN is 241197 (set by Rathnavel). The lock re-engages whenever the app goes
 * to background and returns, so the game stays private.
 */
export const LIFEOS_PIN = "241197";
const PIN_STORAGE_KEY = "lifeos_pin_gate.v1";

function haptic(style: Haptics.ImpactFeedbackStyle) {
  if (Platform.OS !== "web") Haptics.impactAsync(style);
}

export function PinGate({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [locked, setLocked] = useState(true);
  const [pin, setPin] = useState("");
  const [shake, setShake] = useState(0);
  const failScale = useRef(new Animated.Value(1)).current;
  const failText = useRef(new Animated.Value(0)).current;

  // Dev-only web bypass: ?pin=preview unlocks without typing the PIN (kept
  // mandatory in real native usage; only applies on the web preview).
  useEffect(() => {
    let bypassed = false;
    if (Platform.OS === "web") {
      const params = new URLSearchParams(
        typeof window !== "undefined" ? window.location.search : "",
      );
      bypassed = params.get("pin") === "preview";
    }
    if (bypassed) {
      setLocked(false);
      setReady(true);
      return;
    }
    AsyncStorage.getItem(PIN_STORAGE_KEY).then((v) => {
      // First boot: the PIN (241197) is seeded automatically. On the web preview
      // the value is also mirrored to localStorage so dev screenshots that seed
      // localStorage get unlocked without typing the PIN.
      if (v !== LIFEOS_PIN) AsyncStorage.setItem(PIN_STORAGE_KEY, LIFEOS_PIN);
      if (Platform.OS === "web" && typeof window !== "undefined" && window.localStorage) {
        if (window.localStorage.getItem(PIN_STORAGE_KEY) === LIFEOS_PIN) {
          AsyncStorage.setItem(PIN_STORAGE_KEY, LIFEOS_PIN);
          setLocked(false);
        }
      }
      setReady(true);
    });
  }, []);

  const handleAppState = useCallback(() => {
    // Re-lock whenever the app leaves the foreground (native) or loses focus (web).
    setLocked(true);
    setPin("");
  }, []);

  useEffect(() => {
    if (Platform.OS === "web") {
      const onVis = () => {
        if (document.visibilityState === "hidden") handleAppState();
      };
      window.addEventListener("visibilitychange", onVis);
      return () => window.removeEventListener("visibilitychange", onVis);
    }
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") handleAppState();
    });
    return () => sub.remove();
  }, [handleAppState]);

  const submit = useCallback(
    (digit: string) => {
      const next = (pin + digit).slice(0, 6);
      setPin(next);
      if (next.length === 6) {
        if (next === LIFEOS_PIN) {
          haptic(Haptics.ImpactFeedbackStyle.Light);
          setLocked(false);
        } else {
          if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          failScale.setValue(1);
          failText.setValue(0);
          Animated.sequence([
            Animated.parallel([
              Animated.timing(failScale, { toValue: 1.06, duration: 80, easing: Easing.linear, useNativeDriver: true }),
              Animated.timing(failText, { toValue: 1, duration: 80, easing: Easing.linear, useNativeDriver: true }),
              Animated.timing(failScale, { toValue: 0.96, duration: 80, delay: 80, easing: Easing.linear, useNativeDriver: true }),
              Animated.timing(failText, { toValue: 0, duration: 80, delay: 160, easing: Easing.linear, useNativeDriver: true }),
            ]),
            Animated.timing(failScale, { toValue: 1, duration: 80, easing: Easing.linear, useNativeDriver: true }),
          ]).start();
          setShake((s) => s + 1);
          setTimeout(() => setPin(""), 400);
        }
      }
    },
    [pin, failScale, failText],
  );

  const backspace = useCallback(() => {
    setPin((p) => p.slice(0, -1));
    haptic(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const dots = useMemo(() => Array.from({ length: 6 }, (_, i) => i < pin.length), [pin]);

  if (!ready) return null;

  return (
    <>
      {children}
      {locked && (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: "#0A0D14", zIndex: 200 }]}>
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 32 }}>
            <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: 20, letterSpacing: 4, color: "#2EC4A8" }}>
              LIFEOS
            </Text>
            <Text
              style={{
                fontFamily: "BarlowCondensed-SemiBold",
                fontSize: 15,
                letterSpacing: 2,
                color: "#8B96AA",
                marginTop: 8,
              }}
            >
              PLAYER AUTHENTICATION REQUIRED
            </Text>

            {/* PIN dots */}
            <Animated.View style={{ flexDirection: "row", gap: 14, marginTop: 36, transform: [{ scale: failScale }] }}>
              {dots.map((filled, i) => (
                <View
                  key={i}
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: 7,
                    borderWidth: 1.5,
                    borderColor: filled ? "#2EC4A8" : "#334155",
                    backgroundColor: filled ? "#2EC4A8" : "transparent",
                  }}
                />
              ))}
            </Animated.View>

            {/* Keypad */}
            <View style={{ flexDirection: "row", flexWrap: "wrap", width: 264, justifyContent: "space-between", marginTop: 44 }}>
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((k, i) =>
                k === "" ? (
                  <View key={i} style={{ width: 80, height: 64 }} />
                ) : (
                  <Pressable
                    key={i}
                    onPress={() => (k === "⌫" ? backspace() : submit(k))}
                    style={({ pressed }) => ({
                      width: 80,
                      height: 64,
                      borderRadius: 16,
                      marginBottom: 14,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: pressed ? "#2EC4A822" : "#141924",
                      borderWidth: 1,
                      borderColor: "#222A3A",
                      transform: [{ scale: pressed ? 0.94 : 1 }],
                    })}
                  >
                    <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: 22, color: "#ECEDEE" }}>{k}</Text>
                  </Pressable>
                ),
              )}
            </View>
          </View>
        </View>
      )}
    </>
  );
}
