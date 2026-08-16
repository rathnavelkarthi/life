// Fallback for using MaterialIcons on Android and web.

import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { SymbolWeight, SymbolViewProps } from "expo-symbols";
import { ComponentProps } from "react";
import { OpaqueColorValue, type StyleProp, type TextStyle } from "react-native";

type IconMapping = Partial<Record<SymbolViewProps["name"], ComponentProps<typeof MaterialIcons>["name"]>>;
type IconSymbolName = keyof typeof MAPPING;

/**
 * Add your SF Symbols to Material Icons mappings here.
 * - see Material Icons in the [Icons Directory](https://icons.expo.fyi).
 * - see SF Symbols in the [SF Symbols](https://developer.apple.com/sf-symbols/) app.
 */
const MAPPING = {
  "house.fill": "home",
  "paperplane.fill": "send",
  "chevron.left.forwardslash.chevron.right": "code",
  "chevron.right": "chevron-right",
  "person.crop.circle.fill": "account-circle",
  "flag.checkered": "flag",
  "clock.fill": "history",
  "brain.head.profile": "psychology",
  "chart.bar.fill": "bar-chart",
  "xmark": "close",
  "plus": "add",
  "checkmark": "check",
  "checkmark.circle.fill": "check-circle",
  "trash": "delete",
  "sparkles": "auto-awesome",
  "flame.fill": "local-fire-department",
  "bolt.fill": "bolt",
  "globe.fill": "public",
  "chevron.left": "chevron-left",
  "chevron.down": "keyboard-arrow-down",
  "square.and.pencil": "edit",
  "gamecontroller.fill": "sports-esports",
  "trophy.fill": "emoji-events",
  "lock.fill": "lock",
  "checkmark.seal.fill": "verified",
  "arrow.clockwise": "refresh",
  "message.fill": "chat",
  "calendar": "calendar-today",
  "star.fill": "star",
  "flag.fill": "flag",
  "target": "track-changes",
  "book.fill": "menu-book",
  "person.crop.circle": "account-circle",
  "moon.fill": "dark-mode",
  "sun.max.fill": "light-mode",
  "exclamationmark.triangle.fill": "warning",
  "envelope.fill": "email",
  "camera.fill": "photo-camera",
} as IconMapping;

/**
 * An icon component that uses native SF Symbols on iOS, and Material Icons on Android and web.
 * This ensures a consistent look across platforms, and optimal resource usage.
 * Icon `name`s are based on SF Symbols and require manual mapping to Material Icons.
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  const mapped = MAPPING[name] ?? "help-outline";
  return <MaterialIcons color={color} size={size} name={mapped} style={style} />;
}
