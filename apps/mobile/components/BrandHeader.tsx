import type { ReactNode } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";

type BrandHeaderProps = {
  rightAction?: ReactNode;
};

/**
 * Top brand bar displaying the Trip Tales mark, lowercase wordmark,
 * and an optional right-side action slot.
 */
export function BrandHeader({ rightAction }: BrandHeaderProps) {
  return (
    <View style={s.header}>
      <View style={s.brandRow}>
        <Image
          source={require("../assets/logo-mark.png")}
          style={s.logo}
          resizeMode="contain"
          accessibilityLabel="Trip Tales logo"
        />
        <Text style={s.wordmark}>trip tales</Text>
      </View>
      {rightAction ? <View style={s.rightSlot}>{rightAction}</View> : null}
    </View>
  );
}

const s = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
    minHeight: 54,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  logo: {
    width: 32,
    height: 32,
  },
  wordmark: {
    color: theme.colors.forest,
    fontSize: 21,
    fontWeight: "800",
    letterSpacing: -0.6,
    includeFontPadding: false,
  },
  rightSlot: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
});
