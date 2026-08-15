import React from "react";
import { Image, Text, View } from "react-native";

export const RATHNAVEL_AVATAR = "rathnavel";

/** Renders the player's avatar: the real photo when the avatar key is "rathnavel", otherwise an emoji. */
export function AvatarView({
  avatar,
  size = 52,
  fontSize,
}: {
  avatar: string;
  size?: number;
  fontSize?: number;
}) {
  if (avatar === RATHNAVEL_AVATAR) {
    return (
      <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
        <Image
          source={require("@/assets/avatar/rathnavel.jpg")}
          style={{ width: size - 4, height: size - 4, borderRadius: (size - 4) / 2 }}
        />
      </View>
    );
  }
  return (
    <Text style={{ fontSize: fontSize ?? Math.round(size * 0.5), lineHeight: size }}>{avatar}</Text>
  );
}
