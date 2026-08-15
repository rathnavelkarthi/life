import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, Platform, StyleSheet, Text, View } from "react-native";

/**
 * App splash: a short animated intro sequence played once per app launch.
 * Sequence: logo ring glow + mark pulse (0–1400ms) → "LIFEOS" word reveal (1200–2000ms)
 * → tagline fade-in (1800–2600ms) → full fade-out (2600–3200ms).
 */
const INK = "#0A0D14";
const TEAL = "#2EC4A8";
const MINT = "#4EE3C4";
const GOLD = "#FACC15";

export function AppSplash({ visible, onFinish }: { visible: boolean; onFinish: () => void }) {
  const ring = useRef(new Animated.Value(0.6)).current;
  const ringGlow = useRef(new Animated.Value(0.3)).current;
  const markScale = useRef(new Animated.Value(0.5)).current;
  const word = useRef(new Animated.Value(0)).current;
  const wordY = useRef(new Animated.Value(10)).current;
  const tagline = useRef(new Animated.Value(0)).current;
  const done = useRef(false);

  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!visible || started || done.current) return;
    setStarted(true);
    // Mark pulse + ring glow
    Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(ring, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(ringGlow, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(ring, { toValue: 0.6, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(ringGlow, { toValue: 0.3, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        ]),
      ]),
    ).start();
    Animated.sequence([
      Animated.timing(markScale, { toValue: 1, duration: 600, delay: 200, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }),
      Animated.parallel([
        Animated.timing(word, { toValue: 1, duration: 600, delay: 500, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(wordY, { toValue: 0, duration: 600, delay: 500, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      ]),
      Animated.timing(tagline, { toValue: 1, duration: 600, delay: 300, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start(() => {
      done.current = true;
      onFinish();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // On web, the JS animation never hydrates during the SSR preview pass, so skip the
  // animated overlay there (the static splash screen image already covers the launch).
  if (!visible || Platform.OS === "web") return null;

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: INK, zIndex: 100, alignItems: "center", justifyContent: "center" }]}>
      {/* Radial glow */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none" />
      <View
        style={{
          position: "absolute",
          width: 320,
          height: 320,
          borderRadius: 160,
          backgroundColor: "rgba(46, 196, 168, 0.12)",
          transform: [{ scale: ringGlow }],
        }}
      />
      {/* Ring */}
      <View
        style={{
          width: 120,
          height: 120,
          borderRadius: 60,
          borderWidth: 2,
          borderColor: MINT,
          alignItems: "center",
          justifyContent: "center",
          transform: [{ scale: ring }],
          opacity: 0.85,
        }}
      >
        {/* Hex mark */}
        <Animated.View style={{ transform: [{ scale: markScale }] }}>
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 18,
              backgroundColor: TEAL,
              alignItems: "center",
              justifyContent: "center",
              shadowColor: MINT,
              shadowOpacity: 0.6,
              shadowRadius: 18,
              elevation: 6,
            }}
          >
            <Text style={{ fontSize: 26, fontWeight: "900", color: "#061016", fontFamily: "SpaceGrotesk-Bold" }}>L</Text>
          </View>
        </Animated.View>
      </View>

      {/* Wordmark */}
      <Animated.View style={{ opacity: word, transform: [{ translateY: wordY }], marginTop: 36 }}>
        <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: 44, fontWeight: "800", color: "#ECEDEE", letterSpacing: 6 }}>
          LIFE<Text style={{ color: MINT }}>OS</Text>
        </Text>
      </Animated.View>

      {/* Tagline */}
      <Animated.View style={{ opacity: tagline, marginTop: 12 }}>
        <Text style={{ fontFamily: "BarlowCondensed-SemiBold", fontSize: 15, letterSpacing: 3, color: GOLD }}>
          TURN YOUR REAL LIFE INTO A GAME
        </Text>
      </Animated.View>

    </View>
  );
}
