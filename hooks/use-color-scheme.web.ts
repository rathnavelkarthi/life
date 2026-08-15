import { useThemeContext } from "@/lib/theme-provider";

/**
 * Web: use the ThemeProvider's persisted scheme instead of the system scheme.
 * The LifeOS identity is the Ink & Mint dark world; the user may toggle light
 * in Settings, and that choice is persisted by ThemeProvider.
 */
export function useColorScheme() {
  return useThemeContext().colorScheme;
}
