import "@/global.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as Font from "expo-font";
import { StatusBar } from "expo-status-bar";
import React, { Component, useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, View, Text } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "react-native-reanimated";
import { Platform } from "react-native";
import "@/lib/_core/nativewind-pressable";
import { ThemeProvider } from "@/lib/theme-provider";
import {
  SafeAreaFrameContext,
  SafeAreaInsetsContext,
  SafeAreaProvider,
  initialWindowMetrics,
} from "react-native-safe-area-context";
import type { EdgeInsets, Metrics, Rect } from "react-native-safe-area-context";

import { trpc, createTRPCClient } from "@/lib/trpc";
import { GameProvider } from "@/lib/game/store";
import { initManusRuntime, subscribeSafeAreaInsets } from "@/lib/_core/manus-runtime";
import { AppSplash } from "@/components/app-splash";
import { PinGate } from "@/components/pin-gate";
import { ScreenTimeGuard } from "@/components/screen-time-guard";
import { useGame } from "@/lib/game/store";

const DEFAULT_WEB_INSETS: EdgeInsets = { top: 0, right: 0, bottom: 0, left: 0 };
const DEFAULT_WEB_FRAME: Rect = { x: 0, y: 0, width: 0, height: 0 };

export const unstable_settings = {
  anchor: "(tabs)",
};

/**
 * Global error boundary: catches any render/startup error (including JS-only
 * crashes that would otherwise force-close the app) and renders a recovery
 * screen with a Retry button instead of crashing to the OS.
 */
function StartupFallback({ error, resetError }: { error: Error; resetError: () => void }) {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 32, backgroundColor: "#0A0D14" }}>
      <Text style={{ fontSize: 40 }}>⚠️</Text>
      <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: 18, color: "#F87171", marginTop: 16, textAlign: "center" }}>
        LIFEOS HIT A SNAG
      </Text>
      <Text style={{ fontSize: 13, color: "#9BA1A6", marginTop: 8, textAlign: "center", lineHeight: 19 }}>
        The game master caught an error while loading. Your save is safe — retry to continue.
      </Text>
      <Pressable
        onPress={resetError}
        style={({ pressed }) => ({
          marginTop: 24,
          backgroundColor: "#2EC4A8",
          borderRadius: 12,
          paddingVertical: 12,
          paddingHorizontal: 28,
          transform: [{ scale: pressed ? 0.96 : 1 }],
        })}
      >
        <Text style={{ fontFamily: "SpaceGrotesk-Bold", fontSize: 15, color: "#061016" }}>RETRY</Text>
      </Pressable>
    </View>
  );
}

export function StartupErrorBoundary({ children }: { children: React.ReactNode }) {
  // A portable error boundary (RN 0.81 doesn't export a built-in ErrorBoundary
  // yet). Catches render/startup errors so the app shows a recovery screen
  // instead of force-closing to the OS.
  return <CrashBoundary>{children}</CrashBoundary>;
}

type CrashBoundaryState = { error: Error | null };

class CrashBoundary extends React.Component<{ children: React.ReactNode }, CrashBoundaryState> {
  state: CrashBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): CrashBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error) {
    // Swallow: we never want a render error to force-close the app.
    if (__DEV__) console.warn("[LifeOS] caught startup error:", error?.message);
  }

  render() {
    if (this.state.error) {
      return <StartupFallback error={this.state.error} resetError={() => this.setState({ error: null })} />;
    }
    return this.props.children;
  }
}

export default function RootLayout() {
  const initialInsets = initialWindowMetrics?.insets ?? DEFAULT_WEB_INSETS;
  const initialFrame = initialWindowMetrics?.frame ?? DEFAULT_WEB_FRAME;

  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [splash, setSplash] = useState(true);

  useEffect(() => {
    Font.loadAsync({
      "SpaceGrotesk-Bold": require("@expo-google-fonts/space-grotesk/700Bold"),
      "SpaceGrotesk-Medium": require("@expo-google-fonts/space-grotesk/500Medium"),
      "BarlowCondensed-SemiBold": require("@expo-google-fonts/barlow-condensed/600SemiBold"),
    })
      .then(() => setFontsLoaded(true))
      .catch(() => setFontsLoaded(true));
  }, []);

  const [insets, setInsets] = useState<EdgeInsets>(initialInsets);
  const [frame, setFrame] = useState<Rect>(initialFrame);

  // Initialize Manus runtime for cookie injection from parent container
  useEffect(() => {
    initManusRuntime();
  }, []);

  const handleSafeAreaUpdate = useCallback((metrics: Metrics) => {
    setInsets(metrics.insets);
    setFrame(metrics.frame);
  }, []);

  useEffect(() => {
    if (Platform.OS !== "web") return;
    const unsubscribe = subscribeSafeAreaInsets(handleSafeAreaUpdate);
    return () => unsubscribe();
  }, [handleSafeAreaUpdate]);

  // Create clients once and reuse them
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Disable automatic refetching on window focus for mobile
            refetchOnWindowFocus: false,
            // Retry failed requests once
            retry: 1,
          },
        },
      }),
  );
  const [trpcClient] = useState(() => createTRPCClient());

  // Ensure minimum 8px padding for top and bottom on mobile
  const providerInitialMetrics = useMemo(() => {
    const metrics = initialWindowMetrics ?? { insets: initialInsets, frame: initialFrame };
    return {
      ...metrics,
      insets: {
        ...metrics.insets,
        top: Math.max(metrics.insets.top, 16),
        bottom: Math.max(metrics.insets.bottom, 12),
      },
    };
  }, [initialInsets, initialFrame]);

  // The discipline overlay needs the game store (XP fines), so it lives below
  // the GameProvider alongside the stack.
  const ScreenTimeGuardWrapper = () => {
    const game = useGame();
    return (
      <ScreenTimeGuard
        onFine={(amount) => game.fineXp(amount)}
        pinUnlocked={true}
      >
        <View />
      </ScreenTimeGuard>
    );
  };

  const content = (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <trpc.Provider client={trpcClient} queryClient={queryClient}>
        <QueryClientProvider client={queryClient}>
          <GameProvider userId={null}>
            {/* Default to hiding native headers so raw route segments don't appear (e.g., "(tabs)", "products/[id]"). */}
            {/* If a screen needs the native header, explicitly enable it and set a human title via Stack.Screen options. */}
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="oauth/callback" />
              <Stack.Screen name="login" />
            </Stack>
            <StatusBar style="auto" />
            <PinGate>
              <ScreenTimeGuardWrapper />
            </PinGate>
          </GameProvider>
        </QueryClientProvider>
        <AppSplash visible={fontsLoaded && splash} onFinish={() => setSplash(false)} />
      </trpc.Provider>
    </GestureHandlerRootView>
  );

  const shouldOverrideSafeArea = Platform.OS === "web";

  if (shouldOverrideSafeArea) {
    return (
      <StartupErrorBoundary>
        <ThemeProvider>
          {!fontsLoaded && (
            <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#0A0D14" }}>
              <ActivityIndicator size="large" color="#FACC15" />
              <Text style={{ color: "#8B96AA", marginTop: 16, fontSize: 14 }}>Loading LifeOS…</Text>
            </View>
          )}
          <SafeAreaProvider initialMetrics={providerInitialMetrics}>
            <SafeAreaFrameContext.Provider value={frame}>
              <SafeAreaInsetsContext.Provider value={insets}>
                {content}
              </SafeAreaInsetsContext.Provider>
            </SafeAreaFrameContext.Provider>
          </SafeAreaProvider>
        </ThemeProvider>
      </StartupErrorBoundary>
    );
  }

  return (
    <StartupErrorBoundary>
      <ThemeProvider>
        {!fontsLoaded && (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#0A0D14" }}>
            <ActivityIndicator size="large" color="#FACC15" />
            <Text style={{ color: "#8B96AA", marginTop: 16, fontSize: 14 }}>Loading LifeOS…</Text>
          </View>
        )}
        <SafeAreaProvider initialMetrics={providerInitialMetrics}>{content}</SafeAreaProvider>
      </ThemeProvider>
    </StartupErrorBoundary>
  );
}
